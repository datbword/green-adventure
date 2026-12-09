import { useState } from "react";

import { GAP_REPORT_CATEGORIES, type GapReportCategory } from "~/utils/gap-report";
import { submitGapReport } from "~/routes/api/-gap-reports";

const CATEGORY_LABELS: Record<GapReportCategory, string> = {
  "missing-option": "Missing option",
  "wrong-code": "Wrong code",
  "brand-missing": "Brand missing",
  other: "Other",
};

const CATEGORY_HINTS: Record<GapReportCategory, string> = {
  "missing-option": "An option this series should offer isn't in the list",
  "wrong-code": "A code or its name doesn't match the manufacturer",
  "brand-missing": "A brand or series that isn't in the app at all",
  other: "Anything else that looks wrong",
};

export interface GapReportProps {
  /** "build" or "find" — recorded with the report */
  source: "build" | "find";
  brandId?: string | null;
  brandName?: string | null;
  series?: string | null;
  seriesName?: string | null;
  partNumber?: string | null;
  /** Compact renders a single small button (Find result rows) */
  compact?: boolean;
}

/**
 * "Report a problem" — one tap from any series or search result files a
 * timestamped gap report so the owner's findings become a work list instead of
 * a memory. Saves through a server function to data/gap-reports.json.
 */
export function GapReport({
  source,
  brandId = null,
  brandName = null,
  series = null,
  seriesName = null,
  partNumber = null,
  compact = false,
}: GapReportProps) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<GapReportCategory | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const reset = () => {
    setCategory(null);
    setNote("");
    setError("");
    setSaving(false);
  };

  const close = () => {
    setOpen(false);
    reset();
  };

  const submit = async () => {
    if (!category) {
      setError("Pick what kind of problem this is.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await submitGapReport({
        data: {
          category,
          note: note.trim(),
          source,
          brandId,
          brandName,
          series,
          seriesName,
          partNumber,
        },
      });
      if (!result?.ok) {
        setError(result?.error || "Could not save that report. Try again.");
        setSaving(false);
        return;
      }
      close();
      setToast("✅ Report saved — thank you");
      setTimeout(() => setToast(""), 3000);
    } catch {
      setError("Could not save that report. Try again.");
      setSaving(false);
    }
  };

  const target = [brandName, seriesName || series].filter(Boolean).join(" — ");

  return (
    <div className={compact ? "inline-flex" : "mt-2"}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={target ? `Report a problem with ${target}` : "Report a problem"}
        title="Report a problem"
        className={compact ? "shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium" : "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"}
        style={{
          backgroundColor: "var(--bg-tertiary)",
          color: "var(--text-secondary)",
          border: "1px solid var(--border-color)",
          cursor: "pointer",
          minHeight: compact ? "30px" : "36px",
        }}>
        ⚑ Report{compact ? "" : " a problem"}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report a problem"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            backgroundColor: "rgba(0,0,0,0.45)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            padding: "0",
          }}>
          <div
            className="w-full rounded-t-2xl p-4 sm:mb-8 sm:max-w-md sm:rounded-2xl"
            style={{
              backgroundColor: "var(--bg-primary)",
              border: "1px solid var(--border-color)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}>
            <div className="mb-1 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                  Report a problem
                </h2>
                {target && (
                  <p className="mt-0.5 truncate text-xs" style={{ color: "var(--text-muted)" }}>
                    {target}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="rounded-lg px-2 py-1 text-sm"
                style={{
                  backgroundColor: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                  border: "none",
                  cursor: "pointer",
                  minHeight: "36px",
                  minWidth: "36px",
                }}>
                ✕
              </button>
            </div>

            <p className="mb-3 mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
              One tap files it on the work list — no account, nothing to fill in.
            </p>

            <div className="space-y-2">
              {GAP_REPORT_CATEGORIES.map((c) => {
                const selected = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCategory(c);
                      setError("");
                    }}
                    aria-pressed={selected}
                    className="w-full rounded-lg px-3 py-2.5 text-left"
                    style={{
                      backgroundColor: selected ? "color-mix(in srgb, var(--accent) 14%, transparent)" : "var(--bg-secondary)",
                      border: selected ? "1.5px solid var(--accent)" : "1px solid var(--border-color)",
                      cursor: "pointer",
                      minHeight: "48px",
                    }}>
                    <span className="block text-sm font-semibold" style={{ color: selected ? "var(--accent)" : "var(--text-primary)" }}>
                      {CATEGORY_LABELS[c]}
                    </span>
                    <span className="mt-0.5 block text-xs" style={{ color: "var(--text-muted)" }}>
                      {CATEGORY_HINTS[c]}
                    </span>
                  </button>
                );
              })}
            </div>

            <label className="mt-3 block text-xs font-medium" style={{ color: "var(--text-secondary)" }} htmlFor="gap-report-note">
              Note (optional)
            </label>
            <textarea
              id="gap-report-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="What should it say instead? e.g. finish 626 is missing"
              className="mt-1 w-full rounded-lg px-3 py-2 text-sm"
              style={{
                backgroundColor: "var(--bg-secondary)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-color)",
                resize: "vertical",
              }}
            />

            {error && (
              <p className="mt-2 text-xs font-medium" style={{ color: "#d32f2f" }}>
                {error}
              </p>
            )}

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={close}
                className="flex-1 rounded-lg px-4 py-2.5 text-sm font-medium"
                style={{
                  backgroundColor: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                  border: "none",
                  cursor: "pointer",
                  minHeight: "44px",
                }}>
                Cancel
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={saving}
                className="flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "#fff",
                  border: "none",
                  cursor: saving ? "default" : "pointer",
                  opacity: saving ? 0.7 : 1,
                  minHeight: "44px",
                }}>
                {saving ? "Saving…" : "Send report"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          style={{
            position: "fixed",
            bottom: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 1001,
            backgroundColor: "var(--success)",
            color: "#fff",
            padding: "12px 24px",
            borderRadius: "10px",
            fontSize: "14px",
            fontWeight: 500,
            boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
            maxWidth: "90vw",
            textAlign: "center",
          }}>
          {toast}
        </div>
      )}
    </div>
  );
}
