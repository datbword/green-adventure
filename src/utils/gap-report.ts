/**
 * Gap reports — shared shape between the in-app "Report a problem" control and
 * the server function that appends each report to data/gap-reports.json.
 * Kept free of node imports so the client can import it.
 */

export const GAP_REPORT_CATEGORIES = [
  "missing-option",
  "wrong-code",
  "brand-missing",
  "other",
] as const;

export type GapReportCategory = (typeof GAP_REPORT_CATEGORIES)[number];

export interface GapReportInput {
  /** missing-option | wrong-code | brand-missing | other */
  category: GapReportCategory;
  /** Optional free-text from the reporter */
  note?: string;
  /** Where the report was made: "build" or "find" */
  source?: string | null;
  brandId?: string | null;
  brandName?: string | null;
  series?: string | null;
  seriesName?: string | null;
  /** Part number as built when the report was filed (if any) */
  partNumber?: string | null;
}

export interface GapReportEntry extends GapReportInput {
  id: string;
  /** ISO timestamp, set on the server when the report is saved */
  createdAt: string;
  note: string;
  source: string | null;
}

export interface GapReportResult {
  ok: boolean;
  id?: string;
  count?: number;
  error?: string;
}
