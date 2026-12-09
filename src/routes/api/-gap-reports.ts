import { createServerFn } from "@tanstack/react-start";
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

import {
  GAP_REPORT_CATEGORIES,
  type GapReportEntry,
  type GapReportInput,
  type GapReportResult,
} from "~/utils/gap-report";

/**
 * Gap reports — the owner's "this is wrong / this is missing" work list.
 *
 * Every report is appended to /home/team/shared/data/gap-reports.json as one
 * timestamped entry. The file is an array of entries; nothing already in it is
 * ever dropped or rewritten (read → append one → atomic rename over the file).
 * Writes are serialised in-process so two taps in quick succession can't
 * clobber each other.
 */

const GAP_REPORTS_FILE = "/home/team/shared/data/gap-reports.json";

// Serialise read-modify-write so concurrent taps append instead of overwrite.
let writeChain: Promise<unknown> = Promise.resolve();

async function readReports(): Promise<GapReportEntry[]> {
  try {
    const raw = await readFile(GAP_REPORTS_FILE, "utf8");
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as GapReportEntry[];
    if (parsed && Array.isArray(parsed.reports)) return parsed.reports as GapReportEntry[];
    // Unrecognised shape: refuse to write over it rather than destroy the owner's notes.
    throw new Error("gap-reports.json is not an array of reports");
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") return [];
    throw err;
  }
}

async function appendReport(input: GapReportInput): Promise<GapReportEntry> {
  await mkdir(dirname(GAP_REPORTS_FILE), { recursive: true });
  const existing = await readReports();

  const entry: GapReportEntry = {
    id: `gap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    category: input.category,
    note: String(input.note ?? "").slice(0, 2000),
    source: input.source ?? null,
    brandId: input.brandId ?? null,
    brandName: input.brandName ?? null,
    series: input.series ?? null,
    seriesName: input.seriesName ?? null,
    partNumber: input.partNumber ?? null,
  };

  const next = [...existing, entry];
  const tmp = `${GAP_REPORTS_FILE}.tmp-${process.pid}-${Date.now()}`;
  await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  await rename(tmp, GAP_REPORTS_FILE);
  return entry;
}

export const submitGapReport = createServerFn({ method: "POST" })
  .inputValidator((input: GapReportInput) => input)
  .handler(async ({ data }): Promise<GapReportResult> => {
    if (!data || !GAP_REPORT_CATEGORIES.includes(data.category)) {
      return { ok: false, error: "Pick what kind of problem this is." };
    }
    const run = writeChain.then(() => appendReport(data));
    writeChain = run.catch(() => undefined);
    try {
      const entry = await run;
      const all = await readReports();
      return { ok: true, id: entry.id, count: all.length };
    } catch (err) {
      console.error("[gap-report] append failed:", err);
      return { ok: false, error: "Could not save that report. Try again." };
    }
  });
