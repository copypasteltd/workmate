import { test } from "node:test";
import assert from "node:assert/strict";
import { usageReportTimeZone, usageReportTimeZoneMatches } from "../src/usage-report-timezone";

test("report and detail require the exact frozen Hong Kong zone, not a locale or guessed offset", () => {
  assert.equal(usageReportTimeZone, "Asia/Hong_Kong");
  assert.ok(usageReportTimeZoneMatches({ timezone: "Asia/Hong_Kong" }));
  for (const timezone of [undefined, null, "", "en-HK", "UTC", "+08:00", "Asia/Shanghai", "Asia/Hong_Kong ", 8, {}, ["Asia/Hong_Kong"]])
    assert.equal(usageReportTimeZoneMatches({ timezone }), false, JSON.stringify(timezone));
  assert.equal(usageReportTimeZoneMatches(null), false); assert.equal(usageReportTimeZoneMatches(undefined), false);
});
test("a detail cannot override its parent report's zone or accept a non-Hong-Kong parent", () => {
  const parent = { timezone: "Asia/Hong_Kong" }, detail = { timezone: parent.timezone };
  assert.ok(usageReportTimeZoneMatches(detail, parent.timezone));
  for (const timezone of ["UTC", "en-HK", "", "Asia/Shanghai"])
    assert.equal(usageReportTimeZoneMatches({ timezone }, parent.timezone), false);
  assert.equal(usageReportTimeZoneMatches({ timezone: "UTC" }, "UTC"), false);
  assert.equal(usageReportTimeZoneMatches(detail, "UTC"), false);
});
test("timezone validation reads but never edits snapshot data or monetary strings", () => {
  const report = Object.freeze({ timezone: "Asia/Hong_Kong", amount_micros: "-9007199254740993", watermark: "frozen" });
  assert.ok(usageReportTimeZoneMatches(report));
  assert.deepEqual(report, { timezone: "Asia/Hong_Kong", amount_micros: "-9007199254740993", watermark: "frozen" });
});
