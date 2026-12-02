import { createElement } from "react";

/** Without an explicit zone, preserve existing callers' host-local display. */
export function DateText({ value, timeZone, locale = "en-HK" }: { value: any; timeZone?: string; locale?: string }) {
  return createElement("span", { className: "number", ...(timeZone ? { title: timeZone } : {}) }, value
    ? new Date(value).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short", ...(timeZone ? { timeZone } : {}) })
    : "—");
}
