import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DateText } from "../src/date-text.js";

type DateTextProps = Parameters<typeof DateText>[0];
const hongKong = "Asia/Hong_Kong";
const hostZones = ["UTC", hongKong, "America/Los_Angeles", "Europe/London"] as const;
const displayOptions: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

function renderDate(props: DateTextProps) {
  return renderToStaticMarkup(createElement(DateText, props));
}

function expectedMarkup(text: string, timeZone?: string) {
  return renderToStaticMarkup(createElement("span", {
    className: "number",
    ...(timeZone ? { title: timeZone } : {}),
  }, text));
}

function formatted(value: string | Date, locale: string, timeZone?: string) {
  return new Intl.DateTimeFormat(locale, {
    ...displayOptions,
    ...(timeZone ? { timeZone } : {}),
  }).format(typeof value === "string" ? new Date(value) : value);
}

// Synchronous bodies only: restore even when an assertion throws, including an absent TZ.
function inHostZone(timeZone: string, check: () => void) {
  const previous = process.env.TZ;
  try {
    process.env.TZ = timeZone;
    check();
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
}

function assertHongKongBoundary(cases: readonly (readonly [string, string])[]) {
  for (const locale of ["zh-HK", "en-HK"]) {
    const outputs: string[] = [];
    for (const [instant, hongKongWallTimeAsUtc] of cases) {
      const expected = formatted(instant, locale, hongKong);
      // Independent wall-clock fixture catches a shared wrong-day expectation.
      assert.equal(expected, formatted(hongKongWallTimeAsUtc, locale, "UTC"));
      const html = renderDate({ value: instant, timeZone: hongKong, locale });
      assert.equal(html, expectedMarkup(expected, hongKong));
      outputs.push(html);
    }
    assert.notEqual(outputs[0], outputs[1]);
  }
}

describe("DateText isolated SSR regression", { concurrency: false }, () => {
  test("explicit Hong Kong display is identical across four real host zones in summer and winter", () => {
    const samples = [
      { instant: "2024-07-01T16:00:00Z", offsets: [0, -480, 420, -60] },
      { instant: "2024-01-01T16:00:00Z", offsets: [0, -480, 480, 0] },
    ];
    for (const { instant, offsets } of samples) {
      const expected = expectedMarkup(formatted(instant, "en-HK", hongKong), hongKong);
      const outputs: string[] = [];
      hostZones.forEach((hostZone, index) => inHostZone(hostZone, () => {
        assert.equal(new Date(instant).getTimezoneOffset(), offsets[index], hostZone);
        const html = renderDate({ value: instant, timeZone: hongKong });
        assert.equal(html, expected, hostZone);
        outputs.push(html);
      }));
      assert.equal(new Set(outputs).size, 1);
    }
  });

  test("15:59:59Z and 16:00:00Z straddle Hong Kong midnight", () => {
    assertHongKongBoundary([
      ["2024-05-30T15:59:59Z", "2024-05-30T23:59:59Z"],
      ["2024-05-30T16:00:00Z", "2024-05-31T00:00:00Z"],
    ]);
  });

  test("Hong Kong midnight rolls December 31 into January 1", () => {
    assertHongKongBoundary([
      ["2024-12-31T15:59:59Z", "2024-12-31T23:59:59Z"],
      ["2024-12-31T16:00:00Z", "2025-01-01T00:00:00Z"],
    ]);
  });

  test("Hong Kong midnight enters leap day and then March 1", () => {
    assertHongKongBoundary([
      ["2024-02-28T15:59:59Z", "2024-02-28T23:59:59Z"],
      ["2024-02-28T16:00:00Z", "2024-02-29T00:00:00Z"],
    ]);
    assertHongKongBoundary([
      ["2024-02-29T15:59:59Z", "2024-02-29T23:59:59Z"],
      ["2024-02-29T16:00:00Z", "2024-03-01T00:00:00Z"],
    ]);
  });

  test("zh-HK and en-HK each match their complete Intl Hong Kong rendering", () => {
    const instant = "2024-07-01T16:05:00Z";
    inHostZone("America/Los_Angeles", () => {
      const chinese = renderDate({ value: instant, timeZone: hongKong, locale: "zh-HK" });
      const english = renderDate({ value: instant, timeZone: hongKong, locale: "en-HK" });
      assert.equal(chinese, expectedMarkup(formatted(instant, "zh-HK", hongKong), hongKong));
      assert.equal(english, expectedMarkup(formatted(instant, "en-HK", hongKong), hongKong));
      assert.notEqual(chinese, english);
      assert.equal(renderDate({ value: instant, timeZone: hongKong }), english);
    });
  });

  test("null, undefined and empty string retain the em dash with optional zone metadata", () => {
    for (const value of [null, undefined, ""]) {
      assert.equal(renderDate({ value }), '<span class="number">—</span>');
      assert.equal(renderDate({ value, timeZone: hongKong }), '<span class="number" title="Asia/Hong_Kong">—</span>');
    }
  });

  test("Date instances and ISO strings with positive and negative offsets represent the same instant", () => {
    const instant = "2024-02-29T16:00:00Z";
    const values = [new Date(instant), instant, "2024-03-01T00:00:00+08:00", "2024-02-29T08:00:00-08:00"];
    for (const locale of ["zh-HK", "en-HK"]) {
      const expected = expectedMarkup(formatted(instant, locale, hongKong), hongKong);
      for (const value of values) {
        const timestamp = typeof value === "string" ? new Date(value).getTime() : value.getTime();
        assert.equal(timestamp, new Date(instant).getTime());
        assert.equal(renderDate({ value, timeZone: hongKong, locale }), expected);
      }
    }
  });

  test("omitting timeZone preserves legacy host-local text and does not add a title", () => {
    const instant = "2024-07-01T16:05:00Z";
    const outputs: string[] = [];
    for (const hostZone of hostZones) inHostZone(hostZone, () => {
      const oldText = new Date(instant).toLocaleString("en-HK", displayOptions);
      const html = renderDate({ value: instant });
      assert.equal(html, expectedMarkup(oldText));
      assert.doesNotMatch(html, /\btitle=/);
      assert.equal(renderDate({ value: instant, timeZone: undefined }), html);
      assert.equal(html, expectedMarkup(formatted(instant, "en-HK", hostZone)));
      assert.equal(renderDate({ value: instant, locale: "zh-HK" }), expectedMarkup(
        new Date(instant).toLocaleString("zh-HK", displayOptions),
      ));
      outputs.push(html);
    });
    assert.equal(new Set(outputs).size, hostZones.length);
  });

  test("React escapes explicit-zone title content instead of creating raw HTML or attributes", () => {
    // Empty value exercises the title sink without passing an invalid zone to Intl.
    const timeZone = 'Asia/Hong_Kong" onmouseover="alert(1)" <script>&';
    const html = renderDate({ value: null, timeZone });
    assert.equal(html, '<span class="number" title="Asia/Hong_Kong&quot; onmouseover=&quot;alert(1)&quot; &lt;script&gt;&amp;">—</span>');
    assert.doesNotMatch(html, /<script|" onmouseover="/);
  });
});
