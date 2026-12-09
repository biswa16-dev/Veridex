import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mic,
  SearchCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import { CHAOS_PRESETS } from "../data/presets";
import { veridexApi } from "../lib/api";
import {
  formatDuration,
  normalizeRecordingToWav,
  pickSupportedAudioMime,
} from "../lib/audio";
import type { AnalysisReport, InputType } from "../types/veridex";

interface NewAnalysisViewProps {
  initialInputType?: InputType;
  onAnalysisComplete: (report: AnalysisReport) => void;
}

const PIPELINE_STEPS = [
  "Validating input & security rules",
  "Extracting content payload",
  "Gemini understanding & entity extraction",
  "Evaluating claims against available evidence",
  "Running risk & safety guardrails",
  "Generating checklist & structured form",
];

const BAR_COUNT = 28;
const IDLE_BARS = Array.from({ length: BAR_COUNT }, (_, i) => 12 + ((i * 7) % 16));

export function NewAnalysisView({
  initialInputType = "text",
  onAnalysisComplete,
}: NewAnalysisViewProps) {
  const [inputType, setInputType] = useState<InputType>(initialInputType);
  const [textContent, setTextContent] = useState("");
  const [urlContent, setUrlContent] = useState("");
  const [contextHint, setContextHint] = useState("");
  const [useGrounding, setUseGrounding] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  // Live Voice recording + Frequency Visualizer state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedDurationLabel, setRecordedDurationLabel] = useState<string | null>(null);
  const [freqBars, setFreqBars] = useState<number[]>(IDLE_BARS);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const recordingStartRef = useRef<number>(0);

  const [submitting, setSubmitting] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const cleanupAudioPipeline = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setFreqBars(IDLE_BARS);
  };

  useEffect(() => {
    setInputType(initialInputType);
  }, [initialInputType]);

  useEffect(() => {
    if (!submitting) {
      setActiveStageIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev < PIPELINE_STEPS.length - 1 ? prev + 1 : prev));
    }, 1100);
    return () => window.clearInterval(timer);
  }, [submitting]);

  useEffect(() => {
    return () => cleanupAudioPipeline();
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
    };
  }, [recordedAudioUrl]);

  const handleFileChange = (
    file: File | null,
    expected: "image" | "voice",
    durationLabel?: string
  ) => {
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size <= 0) {
      setError("Captured audio was empty. Please speak clearly for at least 1 second.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("File exceeds the 8 MB upload limit.");
      return;
    }
    if (expected === "image" && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      return;
    }
    if (expected === "voice" && !file.type.startsWith("audio/")) {
      setError("Please upload a valid audio file (WAV, WEBM, MP3, OGG, or M4A).");
      return;
    }
    setSelectedFile(file);
    if (expected === "image") {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(URL.createObjectURL(file));
    } else {
      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(URL.createObjectURL(file));
      setRecordedDurationLabel(durationLabel || null);
    }
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Microphone recording is not supported in this browser. Upload an audio file instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recordingStartRef.current = Date.now();
      setRecordingSeconds(0);
      setRecordedDurationLabel(null);
      recTimerRef.current = window.setInterval(() => {
        setRecordingSeconds(Math.floor((Date.now() - recordingStartRef.current) / 1000));
      }, 250);

      // Start Web Audio AnalyserNode for real-time voice frequency visualization
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateWaveform = () => {
          analyser.getByteFrequencyData(dataArray);
          const bars = Array.from({ length: BAR_COUNT }, (_, idx) => {
            const binIdx = Math.floor((idx / BAR_COUNT) * dataArray.length);
            const val = dataArray[binIdx] || 0;
            return Math.max(10, Math.min(100, Math.round((val / 255) * 100)));
          });
          setFreqBars(bars);
          rafRef.current = requestAnimationFrame(updateWaveform);
        };
        rafRef.current = requestAnimationFrame(updateWaveform);
      }

      recorder.onstop = async () => {
        const elapsedSecs = Math.max(
          1,
          Math.round((Date.now() - recordingStartRef.current) / 1000)
        );
        cleanupAudioPipeline();
        const rawBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || "audio/webm",
        });
        if (rawBlob.size <= 0) {
          setError("No audio data was captured. Check your microphone input and try again.");
          return;
        }
        const wavFile = await normalizeRecordingToWav(rawBlob);
        handleFileChange(wavFile, "voice", formatDuration(elapsedSecs));
      };

      recorderRef.current = recorder;
      recorder.start(200);
      setIsRecording(true);
    } catch {
      cleanupAudioPipeline();
      setError("Microphone permission was denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && isRecording) {
      if (recorderRef.current.state === "recording") {
        recorderRef.current.requestData();
        recorderRef.current.stop();
      }
      setIsRecording(false);
    }
  };

  const handleClear = () => {
    if (isRecording) stopRecording();
    setTextContent("");
    setUrlContent("");
    setContextHint("");
    setNotes("");
    setSelectedFile(null);
    setRecordedDurationLabel(null);
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
    setImagePreviewUrl(null);
    setRecordedAudioUrl(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (inputType === "text") {
      const trimmed = textContent.trim();
      if (trimmed.length < 10) {
        setError("Please enter at least 10 characters of text to analyze.");
        return;
      }
      setSubmitting(true);
      try {
        const report = await veridexApi.analyzeTextOrUrl({
          input_type: "text",
          content: trimmed,
          use_grounding: useGrounding,
          context_hint: contextHint.trim() || undefined,
        });
        onAnalysisComplete(report);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Analysis could not be completed. Please try again."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (inputType === "url") {
      const trimmedUrl = urlContent.trim();
      if (!/^https?:\/\/.+/i.test(trimmedUrl)) {
        setError("Please enter a valid public http:// or https:// URL.");
        return;
      }
      setSubmitting(true);
      try {
        const report = await veridexApi.analyzeTextOrUrl({
          input_type: "url",
          content: trimmedUrl,
          use_grounding: useGrounding,
          context_hint: contextHint.trim() || undefined,
        });
        onAnalysisComplete(report);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch and analyze URL.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!selectedFile) {
      setError(`Please select or record a ${inputType} input before submitting.`);
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("input_type", inputType);
      fd.append("file", selectedFile);
      fd.append("notes", notes.trim());
      fd.append("use_grounding", String(useGrounding));
      const report = await veridexApi.analyzeMultimodal(fd);
      onAnalysisComplete(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Multimodal analysis failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: Array<{ id: InputType; label: string; icon: typeof FileText }> = [
    { id: "text", label: "Text", icon: FileText },
    { id: "voice", label: "Voice", icon: Mic },
    { id: "image", label: "Image", icon: ImageIcon },
    { id: "url", label: "URL", icon: Globe },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
          New Intelligence Pipeline
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          What would you like to understand?
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Submit unstructured information below. Veridex extracts facts, checks claims against
          available evidence, and builds a verified action plan.
        </p>
      </div>

      {/* Input Mode Tabs */}
      <div
        role="tablist"
        aria-label="Input method"
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:grid-cols-4"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = inputType === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setInputType(tab.id);
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-[#0F172A] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-[#60B1FF]" : ""}`} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        {inputType === "text" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="chaos-text-input" className="text-sm font-semibold text-[#0F172A]">
                Unstructured Text / Incident / Report
              </label>
              <div className="flex flex-wrap gap-2">
                {CHAOS_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setTextContent(preset.content);
                      setContextHint(preset.hint);
                      setError(null);
                    }}
                    className="rounded-xl border border-[#0084FF]/25 bg-[#0084FF]/8 px-2.5 py-1 text-xs font-semibold text-[#0084FF] transition hover:bg-[#0084FF]/15"
                  >
                    Example: {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="chaos-text-input"
              rows={7}
              maxLength={25000}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Paste messy notes, emergency updates, medical history, conflicting messages, or incident reports here..."
              className="w-full rounded-2xl border border-black/10 bg-white/90 p-4 text-sm leading-relaxed text-[#0F172A] placeholder-[#64748B]"
            />

            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Untrusted-input isolation active</span>
              <span className="font-mono">{textContent.length} / 25,000 chars</span>
            </div>
          </div>
        )}

        {inputType === "voice" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-black/10 bg-gradient-to-b from-[#F8FAFC] to-[#F0F7FF]/70 p-6 text-center">
              <div className="flex items-center justify-center gap-2">
                {isRecording && (
                  <span className="inline-flex items-center gap-2 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 font-mono text-xs font-semibold text-rose-700">
                    <span className="h-2 w-2 animate-ping rounded-full bg-rose-500" />
                    LISTENING · {formatDuration(recordingSeconds)}
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm font-semibold text-[#0F172A]">
                Record a live voice note or upload an audio file
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Gemini transcribes and analyzes your spoken input, verifies claims, and builds an
                actionable plan.
              </p>

              {/* Modern Real-Time Voice Frequency Visualizer */}
              <div
                aria-hidden="true"
                className="mx-auto mt-5 flex h-20 max-w-md items-center justify-center gap-1.5 rounded-2xl border border-black/10 bg-white/85 px-4 py-3 shadow-[inset_0_2px_6px_rgba(0,132,255,0.06)]"
              >
                {freqBars.map((pct, idx) => (
                  <span
                    key={idx}
                    style={{
                      height: `${isRecording ? pct : 14}%`,
                    }}
                    className={`w-1.5 rounded-full transition-[height,opacity] duration-75 ${
                      isRecording
                        ? "bg-gradient-to-t from-[#0084FF] via-[#319AFF] to-[#60B1FF] opacity-100"
                        : "bg-[#CBD5E1] opacity-65"
                    }`}
                  />
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="liquid-cta inline-flex items-center gap-2 rounded-[14px] px-5 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.02]"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>{recordedAudioUrl ? "Record Again" : "Start Recording"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-[14px] bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition hover:bg-rose-700"
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                    <span>Stop Recording ({formatDuration(recordingSeconds)})</span>
                  </button>
                )}

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-[14px] border border-black/10 bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:border-[#0084FF]/40">
                  <Upload className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />
                  <span>Upload Audio</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="sr-only"
                    onChange={(e) => handleFileChange(e.target.files?.[0] || null, "voice")}
                  />
                </label>
              </div>

              {recordedAudioUrl && !isRecording && (
                <div className="mt-5 space-y-2 rounded-2xl border border-emerald-200 bg-white/95 p-4">
                  <audio
                    controls
                    preload="auto"
                    src={recordedAudioUrl}
                    className="mx-auto w-full max-w-md"
                  />
                  <p className="font-mono text-xs font-medium text-emerald-700">
                    Ready: {selectedFile?.name}
                    {recordedDurationLabel ? ` · ${recordedDurationLabel}` : ""} (
                    {selectedFile ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB` : ""})
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="voice-notes" className="text-xs font-medium text-[#475569]">
                Optional Context / Notes
              </label>
              <input
                id="voice-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add location or context if not spoken in the recording..."
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white/90 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B]"
              />
            </div>
          </div>
        )}

        {inputType === "image" && (
          <div className="space-y-4">
            <label
              htmlFor="image-upload-input"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-black/20 bg-[#F8FAFC] p-8 text-center transition hover:border-[#0084FF]"
            >
              <Upload className="h-8 w-8 text-[#0084FF]" aria-hidden="true" />
              <span className="mt-3 text-sm font-semibold text-[#0F172A]">
                Click to upload photo, prescription, or scanned report
              </span>
              <span className="mt-1 text-xs text-[#64748B]">JPG, PNG, or WEBP up to 8 MB</span>
              <input
                id="image-upload-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null, "image")}
              />
            </label>

            {imagePreviewUrl && (
              <div className="rounded-2xl border border-black/10 bg-white p-3">
                <img
                  src={imagePreviewUrl}
                  alt="Uploaded preview for Gemini analysis"
                  className="mx-auto max-h-64 rounded-lg object-contain"
                />
                <p className="mt-2 text-center font-mono text-xs text-emerald-700">
                  Selected: {selectedFile?.name}
                </p>
              </div>
            )}

            <div>
              <label htmlFor="image-notes" className="text-xs font-medium text-[#475569]">
                Optional Question or Context
              </label>
              <input
                id="image-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Check medication instructions or identify hazards in this photo..."
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white/90 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B]"
              />
            </div>
          </div>
        )}

        {inputType === "url" && (
          <div className="space-y-3">
            <label htmlFor="url-input" className="text-sm font-semibold text-[#0F172A]">
              Public Article or Advisory URL
            </label>
            <input
              id="url-input"
              type="url"
              value={urlContent}
              onChange={(e) => setUrlContent(e.target.value)}
              placeholder="https://example.org/public-advisory"
              className="w-full rounded-xl border border-black/10 bg-white/90 px-4 py-3 text-sm text-[#0F172A] placeholder-[#64748B]"
            />
            <p className="text-xs text-[#475569]">
              Fetched safely via backend SSRF guardrails. If the page blocks automated reading,
              Veridex reports the exact error instead of pretending it read the page.
            </p>
          </div>
        )}

        {/* Verification & Context Controls */}
        <div className="grid gap-4 border-t border-black/10 pt-4 sm:grid-cols-2">
          <div>
            <label htmlFor="context-hint-input" className="text-xs font-medium text-[#475569]">
              Domain / Scenario Hint (Optional)
            </label>
            <input
              id="context-hint-input"
              type="text"
              value={contextHint}
              onChange={(e) => setContextHint(e.target.value)}
              placeholder="e.g., Emergency response, medical triage, civic report"
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-white/90 px-3.5 py-2 text-sm text-[#0F172A] placeholder-[#64748B]"
            />
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-black/10 bg-white/85 px-4 py-2.5">
              <span className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <SearchCheck className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />
                <span>Enable Google Search Evidence Grounding</span>
              </span>
              <input
                type="checkbox"
                checked={useGrounding}
                onChange={(e) => setUseGrounding(e.target.checked)}
                className="h-4 w-4 accent-[#0084FF]"
              />
            </label>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-sm text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Live 11-Stage Pipeline Indicator */}
        {submitting && (
          <div
            aria-live="polite"
            className="rounded-2xl border border-[#0084FF]/30 bg-[#F0F7FF] p-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <Loader2 className="h-4 w-4 animate-spin text-[#0084FF]" aria-hidden="true" />
              <span>Running Veridex Understanding &amp; Verification Pipeline...</span>
            </div>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {PIPELINE_STEPS.map((stepLabel, idx) => (
                <li
                  key={stepLabel}
                  className={`flex items-center gap-2 text-xs ${
                    idx <= activeStageIdx ? "font-medium text-[#0084FF]" : "text-[#64748B]"
                  }`}
                >
                  {idx < activeStageIdx ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : idx === activeStageIdx ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />
                  )}
                  <span>{stepLabel}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={handleClear}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-[14px] border border-black/10 bg-white px-4 py-2.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clear</span>
          </button>

          <button
            type="submit"
            disabled={submitting || isRecording}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E293B] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing &amp; Verifying...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Analyze &amp; Verify</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
