/** Usage-report periods and posting-day groups are explicitly Hong Kong business time. */
export const usageReportTimeZone = "Asia/Hong_Kong";

/** A missing or mismatched snapshot zone must not silently become host-local time. */
export function usageReportTimeZoneMatches(report: { timezone?: unknown } | null | undefined, expected = usageReportTimeZone): boolean {
  return expected === usageReportTimeZone && report?.timezone === expected;
}
