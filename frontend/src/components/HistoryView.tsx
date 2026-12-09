import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  ExternalLink,
  Search,
  Trash2,
} from "lucide-react";
import type { AnalysisSummaryItem } from "../types/veridex";

interface HistoryViewProps {
  items: AnalysisSummaryItem[];
  savedOnlyMode?: boolean;
  externalSearch?: string;
  loading: boolean;
  onOpenReport: (analysisId: string) => void;
  onToggleSave: (analysisId: string, nextSaved: boolean) => Promise<void>;
  onDelete: (analysisId: string) => Promise<void>;
}

export function HistoryView({
  items,
  savedOnlyMode = false,
  externalSearch = "",
  loading,
  onOpenReport,
  onToggleSave,
  onDelete,
}: HistoryViewProps) {
  const [search, setSearch] = useState(externalSearch);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  useEffect(() => {
    if (externalSearch) setSearch(externalSearch);
  }, [externalSearch]);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => (savedOnlyMode ? item.is_saved : true))
      .filter((item) => (categoryFilter ? item.category === categoryFilter : true))
      .filter(
        (item) =>
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        sortOrder === "desc"
          ? b.created_at.localeCompare(a.created_at)
          : a.created_at.localeCompare(b.created_at)
      );
  }, [items, savedOnlyMode, categoryFilter, search, sortOrder]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          {savedOnlyMode ? "Saved Reports" : "Analysis History"}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          {savedOnlyMode
            ? "Bookmarked intelligence reports persisted in your workspace."
            : "Search, filter, reopen, or manage your processed intelligence reports."}
        </p>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search analyses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, summary, or category..."
            className="w-full rounded-xl border border-black/10 bg-white/90 py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B]"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-black/10 bg-white/90 px-3 py-2 text-sm text-[#0F172A]"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
          className="inline-flex items-center rounded-xl border border-black/10 bg-white/90 px-3.5 py-2 text-sm font-medium text-[#0F172A] hover:border-[#0084FF]/40"
        >
          <span>{sortOrder === "desc" ? "Sort: Newest First" : "Sort: Oldest First"}</span>
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#475569]">Loading reports...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <p className="text-sm text-[#475569]">
            {savedOnlyMode
              ? "No saved reports yet. Open any analysis and click Save Report to bookmark it."
              : "No matching analyses found."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((item) => (
            <article
              key={item.analysis_id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-slate-300 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#0084FF]/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#0084FF]">
                    {item.input_type}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] uppercase text-[#475569]">
                    {item.category}
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                  {item.title}
                </h2>
                <p className="mt-1 line-clamp-2 text-sm text-[#475569]">{item.summary}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSave(item.analysis_id, !item.is_saved)}
                  aria-label={item.is_saved ? "Unsave report" : "Save report"}
                  className={`rounded-xl border p-2.5 transition ${
                    item.is_saved
                      ? "border-[#0084FF] bg-[#0084FF]/10 text-[#0084FF]"
                      : "border-black/10 bg-white text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.analysis_id)}
                  aria-label="Delete report"
                  className="rounded-xl border border-black/10 bg-white p-2.5 text-[#475569] hover:border-rose-300 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReport(item.analysis_id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1E293B]"
                >
                  <span>Open</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
