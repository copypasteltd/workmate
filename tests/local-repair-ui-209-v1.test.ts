import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { LocalRepairCard } from "../renderer/src/local-repair-card.tsx";
import { localRepairView, repairCanSubmit, repairPayload } from "../renderer/src/local-repair-card.ts";

const id = "10000000-0000-4000-8000-000000000001", task = "20000000-0000-4000-8000-000000000002", session = "30000000-0000-4000-8000-000000000003";
const now = Date.parse("2026-12-01T10:00:00Z"), failure = { ref: "a".repeat(64), tool: "browser.click", kind: "browser", code: "BROWSER_INPUT_INVALID" };
const metadata = (extra: Record<string, unknown> = {}) => ({ protocol: "desktop-repair-continuation-v1", id, task_id: task, state: "closed", revision: 1,
  phase: "repair_pending", deadline_at: "2099-12-01T10:05:00Z", remaining_budget_micros: "90000", count: 1, failures: [failure], ...extra });
const availability = { busy: false, revoked: false, permission: true, uncertain: false, receiptPending: false, taskId: task, pending: false };
function html(value: unknown) {
  return renderToStaticMarkup(React.createElement(LocalRepairCard, { metadata: value, scopeKey: "owner/session", sessionId: session,
    t: (_zh: string, en: string) => en, ...availability, onCorrect: async () => {}, onStop: async () => {}, onReview: () => {} }));
}

for (let revision = 1; revision <= 4; revision++) test("209 closed@" + revision + " with stale repair_pending phase is terminal, review-only SSR", () => {
  const value = metadata({ revision }), view = localRepairView(value, now);
  assert.equal(view.availability, "ready"); assert.equal(view.checkpoint!.state, "closed"); assert.equal(view.checkpoint!.revision, revision);
  assert.equal(repairCanSubmit(view, availability, "valid correction"), false); assert.equal(repairPayload(session, view, availability, "valid correction"), null);
  const markup = html(value); assert.match(markup, /Correction ended.*review only/); assert.match(markup, /Review original task/);
  assert.doesNotMatch(markup, /<textarea|<form|type="submit"|Submit correction|End this task|Waiting for your correction|Unknown; review required/);
  assert.match(markup, /aria-labelledby=/); assert.match(markup, new RegExp(task)); assert.match(markup, /a{64}/);
});

test("209 closed precedence survives expired deadline and any safe controller phase", () => {
  for (const phase of ["repair_suspending", "repair_pending", "repair_starting"]) for (let revision = 1; revision <= 4; revision++) {
    const value = metadata({ revision, phase, deadline_at: "2026-12-01T09:59:00Z" });
    assert.equal(localRepairView(value, now).expired, true); const markup = html(value);
    assert.match(markup, /Correction ended.*review only/); assert.match(markup, /Review original task/);
    assert.doesNotMatch(markup, /Correction expired|<textarea|type="submit"|End this task/);
    assert.equal(repairPayload(session, localRepairView(value, now), availability, "ok"), null);
  }
});

test("209 complete small revision/state domain keeps nonterminal pairs strict", () => {
  const allowed = new Set(["waiting:1", "preparing:2", "turn_admitted:3", "closed:1", "closed:2", "closed:3", "closed:4"]);
  for (const state of ["waiting", "preparing", "turn_admitted", "closed", "suspending", "unknown", "toString", "__proto__"])
    for (let revision = -2; revision <= 6; revision++) {
      const value = metadata({ state, revision }), view = localRepairView(value, now), valid = allowed.has(state + ":" + revision);
      assert.equal(view.availability, valid ? "ready" : "unknown", state + ":" + revision);
      assert.equal(repairCanSubmit(view, availability, "ok"), state === "waiting" && revision === 1);
      assert.equal(repairPayload(session, view, availability, "ok") !== null, state === "waiting" && revision === 1);
    }
});

test("209 malformed closed metadata stays unknown with disabled input and submit", () => {
  const base = metadata();
  for (const revision of [undefined, null, false, true, "1", "4", 0, 5, -1, 1.5, NaN, Infinity, -Infinity, [], [1], {}, { value: 1 }]) {
    const value = metadata({ revision }), view = localRepairView(value, now); assert.equal(view.availability, "unknown");
    assert.equal(repairCanSubmit(view, availability, "ok"), false); assert.equal(repairPayload(session, view, availability, "ok"), null);
    const markup = html(value); assert.match(markup, /Unknown; review required/); assert.match(markup, /<textarea[^>]*disabled/);
    assert.match(markup, /<button[^>]*type="submit"[^>]*disabled/); assert.doesNotMatch(markup, /Correction ended/);
  }
  for (const field of Object.keys(base)) for (const bad of [null, 0, true, false, [], [base[field as keyof typeof base]], {}, { value: base[field as keyof typeof base] }]) {
    const value = metadata({ [field]: bad }); assert.equal(localRepairView(value, now).availability, "unknown", field + JSON.stringify(bad));
    assert.equal(repairPayload(session, localRepairView(value, now), availability, "ok"), null);
  }
  for (const value of [null, true, false, 0, "closed", [], [base], {}, { value: base }]) assert.equal(localRepairView(value, now).availability, "unknown");
});

test("209 terminal safe projection neither imports Node/controller nor displays unexpected server data", () => {
  const source = readFileSync(new URL("../renderer/src/local-repair-card.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /^import\s.*(?:node:|local-repair-continuation|backend|local-agent)/m);
  const value = metadata({ revision: 2, continuation_key: "PRIVATE_CONTINUATION", credential: { token: "PRIVATE_TOKEN" },
    grant: { id: "PRIVATE_GRANT" }, output: "PRIVATE_OUTPUT" });
  const view = localRepairView(value, now); assert.equal(view.availability, "ready");
  assert.doesNotMatch(JSON.stringify(view), /PRIVATE_/); assert.doesNotMatch(html(value), /PRIVATE_/);
  assert.equal(repairPayload(session, view, availability, "ok"), null);
});
