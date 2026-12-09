"""Persistence layer supporting SQLite (zero-config default) and Firebase Firestore."""

import json
import logging
import time
from datetime import UTC, datetime
from typing import Protocol

import aiosqlite
from fastapi import HTTPException, status
from firebase_admin import firestore

from app.config import get_settings
from app.schemas import AnalysisReport, AnalysisSummaryItem, OverviewStats, RiskSeverity
from app.services.auth import init_firebase_if_configured

logger = logging.getLogger(__name__)

RISK_ORDER: dict[RiskSeverity, int] = {
    "critical": 4,
    "high": 3,
    "medium": 2,
    "low": 1,
    "unknown": 0,
}


def _highest_risk(report: AnalysisReport) -> RiskSeverity:
    if not report.risks:
        return "unknown"
    return max(report.risks, key=lambda r: RISK_ORDER.get(r.severity, 0)).severity


def _to_summary(report: AnalysisReport) -> AnalysisSummaryItem:
    verified_count = sum(
        1 for c in report.claims if c.status in {"supported", "partially_supported"}
    )
    return AnalysisSummaryItem(
        analysis_id=report.analysis_id,
        title=report.title,
        input_type=report.input_type,
        status=report.status,
        category=report.category,
        summary=report.summary,
        is_saved=report.is_saved,
        claims_count=len(report.claims),
        verified_claims_count=verified_count,
        highest_risk=_highest_risk(report),
        created_at=report.created_at,
    )


class StorageBackend(Protocol):
    """Abstract async storage contract."""

    mode_name: str

    async def init(self) -> None: ...
    async def save_analysis(self, report: AnalysisReport) -> None: ...
    async def get_analysis(self, analysis_id: str, user_id: str) -> AnalysisReport: ...
    async def list_analyses(
        self,
        user_id: str,
        search: str = "",
        category: str = "",
        saved_only: bool = False,
        sort_order: str = "desc",
    ) -> list[AnalysisSummaryItem]: ...
    async def delete_analysis(self, analysis_id: str, user_id: str) -> None: ...
    async def toggle_save_report(
        self, analysis_id: str, user_id: str, saved: bool
    ) -> AnalysisReport: ...
    async def update_checklist_item(
        self, analysis_id: str, action_id: str, user_id: str, completed: bool
    ) -> AnalysisReport: ...
    async def update_form_fields(
        self, analysis_id: str, user_id: str, fields: list[dict]
    ) -> AnalysisReport: ...
    async def get_overview(self, user_id: str) -> OverviewStats: ...


class SQLiteStorage:
    """Async SQLite repository enforcing strict per-user ownership."""

    mode_name = "sqlite"

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path

    async def init(self) -> None:
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                """
                CREATE TABLE IF NOT EXISTS analyses (
                    analysis_id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    input_type TEXT NOT NULL,
                    status TEXT NOT NULL,
                    category TEXT NOT NULL,
                    is_saved INTEGER NOT NULL DEFAULT 0,
                    report_json TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            await db.execute(
                "CREATE INDEX IF NOT EXISTS idx_analyses_user_created ON analyses(user_id, created_at DESC)"
            )
            await db.commit()

    async def save_analysis(self, report: AnalysisReport) -> None:
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                """
                INSERT INTO analyses (
                    analysis_id, user_id, title, input_type, status, category,
                    is_saved, report_json, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(analysis_id) DO UPDATE SET
                    title=excluded.title,
                    status=excluded.status,
                    category=excluded.category,
                    is_saved=excluded.is_saved,
                    report_json=excluded.report_json,
                    updated_at=excluded.updated_at
                """,
                (
                    report.analysis_id,
                    report.user_id,
                    report.title,
                    report.input_type,
                    report.status,
                    report.category,
                    1 if report.is_saved else 0,
                    report.model_dump_json(),
                    report.created_at,
                    report.updated_at,
                ),
            )
            await db.commit()

    async def get_analysis(self, analysis_id: str, user_id: str) -> AnalysisReport:
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT report_json, user_id FROM analyses WHERE analysis_id = ?",
                (analysis_id,),
            )
            row = await cursor.fetchone()
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found.")
        if row[1] != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
        return AnalysisReport.model_validate_json(row[0])

    async def list_analyses(
        self,
        user_id: str,
        search: str = "",
        category: str = "",
        saved_only: bool = False,
        sort_order: str = "desc",
    ) -> list[AnalysisSummaryItem]:
        order_sql = "ASC" if sort_order.lower() == "asc" else "DESC"
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                f"SELECT report_json FROM analyses WHERE user_id = ? ORDER BY created_at {order_sql}",
                (user_id,),
            )
            rows = await cursor.fetchall()

        results: list[AnalysisSummaryItem] = []
        q = search.strip().lower()
        cat = category.strip().lower()
        for (raw_json,) in rows:
            report = AnalysisReport.model_validate_json(raw_json)
            if saved_only and not report.is_saved:
                continue
            if cat and report.category.lower() != cat:
                continue
            if q and q not in report.title.lower() and q not in report.summary.lower():
                continue
            results.append(_to_summary(report))
        return results

    async def delete_analysis(self, analysis_id: str, user_id: str) -> None:
        await self.get_analysis(analysis_id, user_id)
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                "DELETE FROM analyses WHERE analysis_id = ? AND user_id = ?",
                (analysis_id, user_id),
            )
            await db.commit()

    async def toggle_save_report(
        self, analysis_id: str, user_id: str, saved: bool
    ) -> AnalysisReport:
        report = await self.get_analysis(analysis_id, user_id)
        report.is_saved = saved
        report.updated_at = datetime.now(UTC).isoformat()
        await self.save_analysis(report)
        return report

    async def update_checklist_item(
        self, analysis_id: str, action_id: str, user_id: str, completed: bool
    ) -> AnalysisReport:
        report = await self.get_analysis(analysis_id, user_id)
        updated = False
        for item in report.action_checklist:
            if item.id == action_id:
                item.completed = completed
                updated = True
                break
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Checklist item not found."
            )
        report.updated_at = datetime.now(UTC).isoformat()
        await self.save_analysis(report)
        return report

    async def update_form_fields(
        self, analysis_id: str, user_id: str, fields: list[dict]
    ) -> AnalysisReport:
        report = await self.get_analysis(analysis_id, user_id)
        from app.schemas import FormFieldItem

        report.structured_form.fields = [FormFieldItem.model_validate(f) for f in fields]
        report.updated_at = datetime.now(UTC).isoformat()
        await self.save_analysis(report)
        return report

    async def get_overview(self, user_id: str) -> OverviewStats:
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT report_json FROM analyses WHERE user_id = ? ORDER BY created_at DESC",
                (user_id,),
            )
            rows = await cursor.fetchall()

        reports = [AnalysisReport.model_validate_json(r[0]) for r in rows]
        pending_actions = sum(
            1 for rep in reports for task in rep.action_checklist if not task.completed
        )
        return OverviewStats(
            total_analyses=len(reports),
            completed_analyses=sum(1 for r in reports if r.status == "completed"),
            saved_reports=sum(1 for r in reports if r.is_saved),
            pending_actions=pending_actions,
            recent_analyses=[_to_summary(r) for r in reports[:5]],
            storage_mode=self.mode_name,
        )


class FirestoreStorage:
    """Google Cloud Firestore repository for production multi-instance Cloud Run."""

    mode_name = "firestore"

    def __init__(self) -> None:
        self._client = None

    async def init(self) -> None:
        if not init_firebase_if_configured():
            raise RuntimeError("Firestore selected but Firebase credentials are missing.")
        self._client = firestore.client()

    def _db(self):
        if self._client is None:
            self._client = firestore.client()
        return self._client

    async def save_analysis(self, report: AnalysisReport) -> None:
        db = self._db()
        data = json.loads(report.model_dump_json())
        db.collection("analyses").document(report.analysis_id).set(data)
        for claim in report.claims:
            if claim.id:
                db.collection("claims").document(claim.id).set(
                    {"analysis_id": report.analysis_id, **claim.model_dump()}
                )
        for task in report.action_checklist:
            db.collection("recommendations").document(task.id).set(
                {"analysis_id": report.analysis_id, **task.model_dump()}
            )
        if report.is_saved:
            db.collection("reports").document(report.analysis_id).set(
                {
                    "report_id": report.analysis_id,
                    "analysis_id": report.analysis_id,
                    "user_id": report.user_id,
                    "report_content": data,
                    "created_at": report.created_at,
                }
            )

    async def get_analysis(self, analysis_id: str, user_id: str) -> AnalysisReport:
        snap = self._db().collection("analyses").document(analysis_id).get()
        if not snap.exists:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found.")
        data = snap.to_dict() or {}
        if data.get("user_id") != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
        return AnalysisReport.model_validate(data)

    async def list_analyses(
        self,
        user_id: str,
        search: str = "",
        category: str = "",
        saved_only: bool = False,
        sort_order: str = "desc",
    ) -> list[AnalysisSummaryItem]:
        docs = self._db().collection("analyses").where("user_id", "==", user_id).stream()
        reports = [AnalysisReport.model_validate(d.to_dict()) for d in docs]
        reports.sort(key=lambda r: r.created_at, reverse=(sort_order.lower() != "asc"))

        q = search.strip().lower()
        cat = category.strip().lower()
        filtered: list[AnalysisSummaryItem] = []
        for rep in reports:
            if saved_only and not rep.is_saved:
                continue
            if cat and rep.category.lower() != cat:
                continue
            if q and q not in rep.title.lower() and q not in rep.summary.lower():
                continue
            filtered.append(_to_summary(rep))
        return filtered

    async def delete_analysis(self, analysis_id: str, user_id: str) -> None:
        await self.get_analysis(analysis_id, user_id)
        db = self._db()
        db.collection("analyses").document(analysis_id).delete()
        db.collection("reports").document(analysis_id).delete()

    async def toggle_save_report(
        self, analysis_id: str, user_id: str, saved: bool
    ) -> AnalysisReport:
        report = await self.get_analysis(analysis_id, user_id)
        report.is_saved = saved
        report.updated_at = datetime.now(UTC).isoformat()
        await self.save_analysis(report)
        if not saved:
            self._db().collection("reports").document(analysis_id).delete()
        return report

    async def update_checklist_item(
        self, analysis_id: str, action_id: str, user_id: str, completed: bool
    ) -> AnalysisReport:
        report = await self.get_analysis(analysis_id, user_id)
        for item in report.action_checklist:
            if item.id == action_id:
                item.completed = completed
                break
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Checklist item not found."
            )
        report.updated_at = datetime.now(UTC).isoformat()
        await self.save_analysis(report)
        return report

    async def update_form_fields(
        self, analysis_id: str, user_id: str, fields: list[dict]
    ) -> AnalysisReport:
        report = await self.get_analysis(analysis_id, user_id)
        from app.schemas import FormFieldItem

        report.structured_form.fields = [FormFieldItem.model_validate(f) for f in fields]
        report.updated_at = datetime.now(UTC).isoformat()
        await self.save_analysis(report)
        return report

    async def get_overview(self, user_id: str) -> OverviewStats:
        docs = self._db().collection("analyses").where("user_id", "==", user_id).stream()
        reports = [AnalysisReport.model_validate(d.to_dict()) for d in docs]
        reports.sort(key=lambda r: r.created_at, reverse=True)
        pending_actions = sum(
            1 for rep in reports for task in rep.action_checklist if not task.completed
        )
        return OverviewStats(
            total_analyses=len(reports),
            completed_analyses=sum(1 for r in reports if r.status == "completed"),
            saved_reports=sum(1 for r in reports if r.is_saved),
            pending_actions=pending_actions,
            recent_analyses=[_to_summary(r) for r in reports[:5]],
            storage_mode=self.mode_name,
        )


class TTLCache:
    """Simple in-memory TTL cache to avoid duplicate Gemini calls on identical inputs."""

    def __init__(self, ttl_seconds: int = 300) -> None:
        self.ttl_seconds = ttl_seconds
        self._store: dict[str, tuple[float, AnalysisReport]] = {}

    def get(self, key: str) -> AnalysisReport | None:
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, report = entry
        if time.monotonic() > expires_at:
            self._store.pop(key, None)
            return None
        return report

    def set(self, key: str, report: AnalysisReport) -> None:
        if len(self._store) > 100:
            oldest = min(self._store.items(), key=lambda item: item[1][0])[0]
            self._store.pop(oldest, None)
        self._store[key] = (time.monotonic() + self.ttl_seconds, report)


_storage_instance: StorageBackend | None = None


async def get_storage() -> StorageBackend:
    """Return initialized StorageBackend singleton."""
    global _storage_instance
    if _storage_instance is None:
        settings = get_settings()
        if settings.storage_backend.lower() == "firestore":
            try:
                fs = FirestoreStorage()
                await fs.init()
                _storage_instance = fs
                return _storage_instance
            except Exception as exc:
                logger.warning("Falling back to SQLite storage: %s", exc)
        sqlite = SQLiteStorage(settings.sqlite_db_path)
        await sqlite.init()
        _storage_instance = sqlite
    return _storage_instance
