import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { projectSharedWorkflowApproval, sharedWorkflowApprovalBody } from "../renderer/src/shared-workflow-approval.js";
const scope = { ownerId: "owner", tenantId: "tenant", projectId: "project", sessionGeneration: 3 };
const binding = { protocol: "shared-workflow-approval-v1", expected_revision: 4, expected_cursor: 1, definition_hash: "a".repeat(64), workflow_version: 2 };
const run = () => ({ id: "run-a", tenant_id: "tenant", project_id: "project", private_owner: null, execution_location: "cloud", content_state: "active", state: "awaiting_approval", revision: 4, cursor: 1, workflow_version: 2, definition: { steps: [{kind:"analytics.summary"}, {kind:"approval"}, {kind:"approval"}] }, approval: {...binding} });
test("valid JSON snapshot produces only the six exact POST fields and strips all raw extras", () => {
  const raw = { ...run(), secret: "DO_NOT_COPY", approval: { ...binding, secret: "DO_NOT_COPY", decision: "cancel" } };
  const observed = projectSharedWorkflowApproval(raw, scope);
  assert.ok(observed);
  assert.deepEqual(sharedWorkflowApprovalBody(observed, raw, scope, "approve"), { decision:"approve", ...binding });
  assert.equal(JSON.stringify(observed).includes("DO_NOT_COPY"), false);
  assert.equal(Object.isFrozen(observed.binding), true);
});
test("missing/invalid approval never fabricates a payload", () => {
  for (const approval of [undefined, null, false, 0, "binding", [], {}]) {
    const raw = { ...run(), approval };
    const observed = projectSharedWorkflowApproval(raw, scope);
    assert.equal(observed, null);
    assert.equal(sharedWorkflowApprovalBody(observed, raw, scope, "approve"), null);
  }
});
test("strict numeric and protocol types reject coercions and unsafe values", () => {
  const bad = [{protocol:"v2"}, {expected_revision:"4"}, {expected_revision:0}, {expected_revision:1.5}, {expected_revision:Number.MAX_SAFE_INTEGER+1}, {expected_cursor:"1"}, {expected_cursor:-1}, {expected_cursor:9}, {expected_cursor:0.5}, {workflow_version:undefined}, {workflow_version:0}, {workflow_version:"2"}];
  for(const change of bad) assert.equal(projectSharedWorkflowApproval({...run(), approval:{...binding,...change}},scope),null,JSON.stringify(change));
});
test("hash must be exactly 64 lower-case hex characters", () => {
  for(const definition_hash of ["a".repeat(63), "a".repeat(65), "A".repeat(64), "z".repeat(64), 12, null])
    assert.equal(projectSharedWorkflowApproval({...run(),approval:{...binding,definition_hash}},scope),null);
});
test("paired run revision, cursor and frozen workflow version must match binding", () => {
  for(const change of [{revision:5},{cursor:2},{workflow_version:3},{revision:"4"},{workflow_version:undefined}])
    assert.equal(projectSharedWorkflowApproval({...run(),...change},scope),null);
  const raw={...run(),workflow_version:null,approval:{...binding,workflow_version:null}};
  assert.ok(projectSharedWorkflowApproval(raw,scope));
});
test("private, local, archived, non-awaiting and non-approval steps fail closed", () => {
  for(const change of [{private_owner:"owner"},{private_owner:undefined},{execution_location:"native"},{content_state:"archived"},{state:"running"},{definition:{steps:[{kind:"approval"},{kind:"analytics.summary"}]}}])
    assert.equal(projectSharedWorkflowApproval({...run(),...change},scope),null);
});
test("bad run IDs, tenant/project mismatches and invalid scope fail closed", () => {
  for(const change of [{id:3},{id:""},{tenant_id:"other"},{project_id:"other"}]) assert.equal(projectSharedWorkflowApproval({...run(),...change},scope),null);
  for(const change of [{ownerId:""},{tenantId:"other"},{projectId:"other"},{sessionGeneration:-1},{sessionGeneration:"3"}]) assert.equal(projectSharedWorkflowApproval(run(),{...scope,...change}),null);
});
test("an observed click cannot upgrade itself to a later approval step or newer hash", () => {
  const observed=projectSharedWorkflowApproval(run(),scope);assert.ok(observed);
  for(const change of [{revision:5,approval:{...binding,expected_revision:5}},{cursor:2,approval:{...binding,expected_cursor:2}},{approval:{...binding,definition_hash:"b".repeat(64)}},{workflow_version:3,approval:{...binding,workflow_version:3}},{id:"run-b"}])
    assert.equal(sharedWorkflowApprovalBody(observed,{...run(),...change},scope,"approve"),null);
});
test("owner, tenant, project and sign-in changes invalidate observed requests without payload", () => {
  const observed=projectSharedWorkflowApproval(run(),scope);assert.ok(observed);
  for(const change of [{ownerId:"next"},{tenantId:"next"},{projectId:"next"},{sessionGeneration:4}]) assert.equal(sharedWorkflowApprovalBody(observed,run(),{...scope,...change},"approve"),null);
  for(const decision of ["approve-all",undefined,null,{},1]) assert.equal(sharedWorkflowApprovalBody(observed,run(),scope,decision),null);
  assert.deepEqual(sharedWorkflowApprovalBody(observed,run(),scope,"cancel"),{decision:"cancel",...binding});
});
// Minimal synthetic React fixture for lead's final static/visual inspection; no server or real API.
export function SharedApprovalSyntheticFixture({raw=run(),pending=false}:{raw?:unknown;pending?:boolean}={}) {
  const observed=projectSharedWorkflowApproval(raw,scope);
  return React.createElement("section",{"aria-label":"Shared workflow step approval"},
    observed && React.createElement("small",null,"Step "+(observed.binding.expected_cursor+1)+" · Original workflow version v"+observed.binding.workflow_version+" · "+observed.binding.definition_hash.slice(0,12)),
    React.createElement("button",{type:"button",disabled:!observed||pending,"aria-busy":pending},pending?"Approving this step…":"Approve this step"),
    !observed && React.createElement("small",{role:"status"},"Refresh required"));
}
test("synthetic SSR fixture exposes per-step semantics and fail-closed disabled control", () => {
  const valid=renderToStaticMarkup(React.createElement(SharedApprovalSyntheticFixture));
  assert.match(valid,/Approve this step/);assert.match(valid,/Step 2/);assert.match(valid,/Original workflow version v2/);assert.doesNotMatch(valid,/disabled/);
  const invalid=renderToStaticMarkup(React.createElement(SharedApprovalSyntheticFixture,{raw:{...run(),approval:null}}));
  assert.match(invalid,/disabled/);assert.match(invalid,/Refresh required/);
  const pending=renderToStaticMarkup(React.createElement(SharedApprovalSyntheticFixture,{pending:true}));
  assert.match(pending,/disabled/);assert.match(pending,/aria-busy="true"/);
});
