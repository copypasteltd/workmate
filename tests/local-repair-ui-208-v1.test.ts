import {test} from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {LocalRepairCard} from "../renderer/src/local-repair-card.tsx";
import {localRepairView,repairCanSubmit,repairPayload,repairScopeMatches,scopedRepairPending} from "../renderer/src/local-repair-card.ts";
const id="10000000-0000-4000-8000-000000000001",task="20000000-0000-4000-8000-000000000002",session="30000000-0000-4000-8000-000000000003";
const now=Date.parse("2026-12-01T10:00:00Z"),failure={ref:"a".repeat(64),tool:"browser.click",kind:"browser",code:"BROWSER_INPUT_INVALID"};
const metadata=(extra:Record<string,unknown>={})=>({protocol:"desktop-repair-continuation-v1",id,task_id:task,state:"waiting",phase:"repair_pending",revision:1,deadline_at:"2099-12-01T10:05:00Z",remaining_budget_micros:"3210000",count:1,failures:[failure],...extra});
const availability={busy:false,revoked:false,permission:true,uncertain:false,receiptPending:false,taskId:task,pending:false};
const props=(value:unknown)=>({metadata:value,scopeKey:"owner/session",sessionId:session,t:(_zh:string,en:string)=>en,...availability,onCorrect:async()=>{},onStop:async()=>{},onReview:()=>{}});
const html=(value:unknown)=>renderToStaticMarkup(React.createElement(LocalRepairCard,props(value)));

test("208 exact safe projection trims correction, sends no budget, role, permission or grant",()=>{
 const view=localRepairView(metadata(),now);assert.equal(view.availability,"ready");
 assert.deepEqual(repairPayload(session,view,availability,"  correct just this ref  "),{id:session,checkpointId:id,expectedRevision:1,correction:"correct just this ref"});
 const source=metadata({grant:{secret:"PRIVATE"},output:"SECRET_OUTPUT",parameters:{password:"PRIVATE"}});assert.doesNotMatch(html(source),/PRIVATE|SECRET_OUTPUT|grant/);
 assert.deepEqual(Object.keys(repairPayload(session,view,availability,"ok")!).sort(),["checkpointId","correction","expectedRevision","id"]);
});
test("208 finite JSON scalar and array domains do not coerce valid fields",()=>{
 const fields={protocol:"desktop-repair-continuation-v1",id,task_id:task,state:"waiting",phase:"repair_pending",revision:1,deadline_at:"2099-12-01T10:05:00Z",remaining_budget_micros:"3210000",count:1,failures:[failure]};
 for(const [field,valid] of Object.entries(fields))for(const bad of [null,0,true,false,[],[valid],[[valid]],{}, {value:valid}]){
  if(field==="revision"&&bad===1||field==="count"&&bad===1)continue;
  assert.equal(localRepairView(metadata({[field]:bad}),now).availability,"unknown",field+JSON.stringify(bad));
 }
 for(const field of ["ref","tool","kind","code"])for(const bad of [null,1,true,[],[failure[field as keyof typeof failure]],{},"<script>SECRET</script>"]){
  const value=metadata({failures:[{...failure,[field]:bad}]});assert.equal(localRepairView(value,now).availability,"unknown",field);assert.doesNotMatch(html(value),/SECRET|<script>/);
 }
 assert.equal(localRepairView(undefined,now).availability,"absent");assert.equal(localRepairView(null,now).availability,"unknown");
});
test("208 overflow, duplicate refs, revisions, impossible dates and time injection remain unknown",()=>{
 for(const extra of [{remaining_budget_micros:"10000000001"},{remaining_budget_micros:"9007199254740993"},{remaining_budget_micros:"01"},{remaining_budget_micros:"-1"},{remaining_budget_micros:1},{revision:2},{revision:Number.MAX_SAFE_INTEGER+1},{count:2},{failures:Array.from({length:1025},()=>failure),count:1025},{failures:[failure,failure],count:2}])assert.equal(localRepairView(metadata(extra),now).availability,"unknown");
 for(const bad of ["2099-02-30T00:00:00Z","2099-12-01","2099-12-01T10:05:00","2099-12-01T10:05:00Z<script>","Infinity",0,[],{}])assert.equal(localRepairView(metadata({deadline_at:bad}),now).availability,"unknown");
 for(const badNow of [NaN,Infinity,-1,1.5])assert.equal(localRepairView(metadata(),badNow).availability,"unknown");
 const expired=localRepairView(metadata({deadline_at:"2026-12-01T10:00:00Z"}),now);assert.equal(expired.expired,true);assert.equal(repairCanSubmit(expired,availability,"ok"),false);
});
test("208 only current server waiting, original task and current unrevoked permission can submit",()=>{
 const view=localRepairView(metadata(),now);for(const field of ["busy","revoked","uncertain","receiptPending","pending","needsReview"])assert.equal(repairCanSubmit(view,{...availability,[field]:true},"ok"),false,field);
 assert.equal(repairCanSubmit(view,{...availability,permission:false},"ok"),false);assert.equal(repairCanSubmit(view,{...availability,taskId:session},"ok"),false);
 for(const correction of [null,[],["ok"],{},1,"", "  ","x".repeat(8001)])assert.equal(repairPayload(session,view,availability,correction),null);
 assert.ok(repairPayload(session,view,availability,"x".repeat(8000)));
 for(const [state,revision] of [["preparing",2],["turn_admitted",3],["closed",4]] as const)assert.equal(repairCanSubmit(localRepairView(metadata({state,revision}),now),availability,"ok"),false);
 assert.equal(repairCanSubmit(localRepairView(metadata({phase:"repair_suspending"}),now),availability,"ok"),false);
 assert.equal(repairCanSubmit(localRepairView(metadata({remaining_budget_micros:"0"}),now),availability,"ok"),false);
});
test("208 synchronous owner and session switches hide pending before async effects",async()=>{
 const value=metadata();assert.equal(scopedRepairPending(value,"owner-a","owner-a",session,session),value);
 for(const [current,loaded,selected,actual] of [["owner-b","owner-a",session,session],["owner-a","owner-a",id,session],["","owner-a",session,session]]){
  assert.equal(repairScopeMatches(current,loaded,selected,actual),false);assert.equal(scopedRepairPending(value,current,loaded,selected,actual),undefined);
  assert.doesNotMatch(html(scopedRepairPending(value,current,loaded,selected,actual)),new RegExp(task));
 }
 let current="owner-a",resolve!:()=>void;const old=new Promise<void>(r=>{resolve=r;});let flashed=false;
 const pending=old.then(()=>{if(repairScopeMatches(current,"owner-a",session,session))flashed=true;});current="owner-b";resolve();await pending;assert.equal(flashed,false);
});
test("208 SSR exposes named input, original-task submit and end; never a budget control",()=>{
 const markup=html(metadata());assert.match(markup,/aria-labelledby=/);assert.match(markup,/aria-label="Correction for the original task"/);assert.ok(markup.includes("Submit correction (original task)"));assert.match(markup,/End this task/);assert.ok(markup.includes("Remaining within original hold (not a new budget)"));assert.match(markup,/a{64}/);
 assert.doesNotMatch(markup,/<input|type="number"|<pre|innerHTML|hidden-grant/);
 for(const bad of [{},null,metadata({state:["waiting"]})]){const out=html(bad);assert.match(out,/Unknown; review required/);assert.doesNotMatch(out,/No pending/);assert.match(out,/<textarea[^>]*disabled/);}
 const closed=html(metadata({state:"closed",revision:4}));assert.doesNotMatch(closed,/<textarea|Submit correction|End this task/);
 const zh=renderToStaticMarkup(React.createElement(LocalRepairCard,{...props(metadata()),t:(zh:string)=>zh}));assert.match(zh,/提交修正（原任務）/);assert.match(zh,/原任務修正內容/);
});
test("208 main preserves trusted sender and exact keys; renderer blocks ordinary send while repair exists",()=>{
 const main=readFileSync(new URL("../src/main.ts",import.meta.url),"utf8"),renderer=readFileSync(new URL("../renderer/src/local-agent.tsx",import.meta.url),"utf8");
 assert.ok(main.includes('keys["correct"] = ["id", "checkpointId", "expectedRevision", "correction"]'));assert.ok(main.includes("event.senderFrame !== event.sender.mainFrame"));assert.ok(main.includes("Object.keys(payload).length !== allowed.length"));assert.ok(main.includes("localAgent.correct(payload.id, { checkpointId: payload.checkpointId, expectedRevision: payload.expectedRevision, correction: payload.correction })"));
 assert.ok(renderer.includes("if (!session || repairBlocked || !prompt.trim()"));assert.ok(renderer.includes('type="number" disabled={repairBlocked}'));assert.ok(renderer.includes("navigationScope===nativeMetadataScope"));assert.ok(renderer.includes("activeOwner.current===navigationScope"));
});
