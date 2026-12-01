import {test} from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {NativeOutcomePanel} from "../renderer/src/native-outcome-panel.js";
import {nativeOutcomeView,nativeOutcomePage,scopedNativeOutcomes,nativeOutcomeGuidance} from "../renderer/src/native-outcome-view.js";
const t=(_zh:string,en:string)=>en;
const item=(n=0,extra:Record<string,unknown>={})=>({ref:n.toString(16).padStart(64,"0"),binding:{taskId:"original-task",turnId:"original-turn",sessionId:"hidden-session",grantId:"hidden-grant"},kind:"browser",tool:"browser.click",state:"failed",effect:"not_performed",code:"BROWSER_INPUT_INVALID",repairable:true,partial:false,...extra});
const metadata=(pending:unknown[]=[],extra:Record<string,unknown>={})=>({protocol:1,state:pending.length?"failed":"completed",pending,coverage:[],storageFault:false,...extra});
const html=(value:unknown)=>renderToStaticMarkup(React.createElement(NativeOutcomePanel,{metadata:value,scopeKey:"owner/session",t}));

test("207 actual controller shape uses protocol and nested binding, not guessed flat metadata",()=>{
 const row=nativeOutcomeView(metadata([item()])).rows[0];
 assert.equal(row.taskId,"original-task");assert.equal(row.turnId,"original-turn");assert.equal(row.ref,"0".repeat(64));
 assert.equal(nativeOutcomeView({version:1,pending:[]}).availability,"unsupported");
});
test("207 hostile and oversized fields fail closed without reflecting raw contents",()=>{
 for(const field of ["ref","tool","kind","code"]){const v=metadata([item(1,{[field]:"<script>SECRET</script>"+"x".repeat(10000)})]);
  const row=nativeOutcomeView(v).rows[0];assert.equal(row.invalid,true);assert.equal(row.repairable,false);assert.equal(row.state,"unknown");assert.doesNotMatch(html(v),/SECRET|<script>/);
 }
 const v=metadata([item(1,{binding:{taskId:"x".repeat(201),turnId:"C:\private\path"},arguments:"SHELL_SECRET",output:"BILLING_SECRET"})]);
 assert.equal(nativeOutcomeView(v).rows[0].taskId,null);assert.doesNotMatch(html(v),/private|SHELL_SECRET|BILLING_SECRET|hidden-grant/);
});
test("207 absent, wrong protocol, missing envelope and row metadata never become successful",()=>{
 for(const v of [undefined,null,{protocol:99},metadata([], {storageFault:undefined}),metadata([], {pending:null})]){
  assert.notEqual(nativeOutcomeView(v).availability,"ready");assert.match(html(v),/cannot be determined/);
 }
 const result=nativeOutcomeView(metadata([{}]));assert.equal(result.rows.length,1);assert.equal(result.invalidCount,1);assert.equal(result.state,"unknown");
 assert.equal(nativeOutcomeView(metadata(Array.from({length:1025},()=>item()))).availability,"invalid");
});
test("207 envelope state must be an actual enum string, never a coercible value",()=>{
 for(const state of [["failed"],["completed"],["unknown"],[],{}, {state:"completed"},null,0,1,true,false]){
  const value=metadata([],{state}),view=nativeOutcomeView(value);
  assert.equal(view.availability,"invalid");assert.equal(view.state,"unknown");assert.deepEqual(view.rows,[]);
  const markup=html(value);assert.doesNotMatch(markup,/No pending items reported/);assert.match(markup,/cannot be determined/);
 }
 for(const state of ["completed","failed","unknown"]){
  const view=nativeOutcomeView(metadata([],{state}));assert.equal(view.availability,"ready");assert.equal(view.state,state);
 }
});
test("207 JSON scalar, array and object field domains never coerce row metadata",()=>{
 const fields={ref:"a".repeat(64),state:"failed",effect:"not_performed",kind:"browser",tool:"browser.click",code:"BROWSER_INPUT_INVALID",repairOf:"b".repeat(64)};
 for(const [field,valid] of Object.entries(fields)){
  for(const bad of [null,0,1,true,false,[],[valid],[[valid]],{}, {value:valid},"INVALID VALUE"]){
   const view=nativeOutcomeView(metadata([item(1,{[field]:bad})])),row=view.rows[0];
   assert.equal(row.invalid,true,field);assert.equal(row.state,"unknown",field);assert.equal(row.effect,"unknown",field);assert.equal(row.repairable,false,field);assert.equal(view.state,"unknown",field);
   if(field!=="state"&&field!=="effect")assert.equal(row[field as "ref"|"kind"|"tool"|"code"|"repairOf"],null,field);
  }
 }
 for(const field of ["repairable","partial"]){
  for(const bad of [null,0,1,"false","true",[],[false],[true],{}, {value:false}]){
   const row=nativeOutcomeView(metadata([item(1,{[field]:bad})])).rows[0];assert.equal(row.invalid,true,field);assert.equal(row.state,"unknown",field);assert.equal(row.repairable,false,field);
  }
 }
});
test("207 malformed task, turn, coverage and envelope fields stay unknown without coercion",()=>{
 for(const field of ["taskId","turnId"]){
  for(const bad of [null,0,1,true,false,[],["original-task"],{}, {value:"original-task"},"C:privatepath","../private"]){
   const binding={taskId:"original-task",turnId:"original-turn",[field]:bad};
   const view=nativeOutcomeView(metadata([item(1,{binding})]));assert.equal(view.rows[0][field as "taskId"|"turnId"],null);assert.equal(view.rows[0].invalid,true);assert.equal(view.state,"unknown");
   const coverage=nativeOutcomeView(metadata([],{coverage:[{taskId:"original-task",turnId:"original-turn",code:"LOCAL_OUTCOME_PENDING",[field]:bad}]}));
   assert.equal(coverage.state,"unknown");assert.equal(coverage.coverage[0][field as "taskId"|"turnId"],null);
   assert.equal(coverage.coverage[0].invalid,bad!==null); // null is an explicit unattributed coverage field, never a repaired identity.
  }
 }
 for(const bad of [null,0,1,true,false,[],["LOCAL_OUTCOME_PENDING"],{},"bad code"]){
  const view=nativeOutcomeView(metadata([],{coverage:[{taskId:null,turnId:null,code:bad}]}));assert.equal(view.state,"unknown");assert.equal(view.coverage[0].invalid,true);assert.equal(view.coverage[0].code,null);
 }
 for(const bad of [null,0,1,"false",[],[false],{}, {value:false}])assert.equal(nativeOutcomeView(metadata([],{storageFault:bad})).availability,"invalid");
 for(const bad of [null,"1",true,[1],{}, {value:1}])assert.notEqual(nativeOutcomeView(metadata([],{protocol:bad})).availability,"ready");
});
test("207 1000 items keep every original position and duplicate through fixed-size pagination",()=>{
 const input=Array.from({length:1000},(_,n)=>item(n));input[511]=item(7);
 const view=nativeOutcomeView(metadata(input)),all:typeof view.rows=[];
 assert.equal(view.rows.length,1000);assert.equal(view.duplicateCount,1);
 for(let p=0;p<100;p++){const page=nativeOutcomePage(view.rows,p);assert.equal(page.items.length,10);assert.equal(page.total,1000);all.push(...page.items);}
 assert.deepEqual(all,view.rows);assert.equal(all[511].ref,all[7].ref);assert.equal(all[511].index,511);
 assert.equal(nativeOutcomePage(view.rows,9999).page,99);assert.equal(nativeOutcomePage(view.rows,-1).page,0);assert.equal(nativeOutcomePage(view.rows,NaN).page,0);
 const markup=html(metadata(input));assert.equal((markup.match(/data-native-outcome-row/g)||[]).length,10);assert.doesNotMatch(markup,/<details[^>]* open/);assert.match(markup,/>1000</);
});
test("207 synchronous owner/scope/session switch and reset discard old metadata",()=>{
 const value=metadata([item()]);assert.equal(scopedNativeOutcomes(value,"owner-a","owner-a","s1","s1"),value);
 for(const args of [["owner-b","owner-a","s1","s1"],["owner-a","owner-a","s2","s1"],["","owner-a","s1","s1"],["owner-a","","s1","s1"]]){
  const next=scopedNativeOutcomes(value,...args as [string,string,string,string]);assert.equal(next,undefined);assert.doesNotMatch(html(next),/original-task/);
 }
});
test("207 unknown and inconsistent repairability never invite replay or new-budget correction",()=>{
 const unknown=nativeOutcomeView(metadata([item(1,{state:"unknown",effect:"unknown",repairable:true})])).rows[0];
 assert.equal(unknown.repairable,false);assert.match(nativeOutcomeGuidance(unknown,t),/not be replayed automatically/);
 const known=nativeOutcomeView(metadata([item()])).rows[0];assert.match(nativeOutcomeGuidance(known,t),/original task/);assert.match(nativeOutcomeGuidance(known,t),/never a new budget/);assert.match(nativeOutcomeGuidance(known,t),/not available/);
 const buttons=[...html(metadata([item(),item(2,{state:"unknown",effect:"unknown",repairable:false})])).matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(m=>m[1]);
 assert.ok(buttons.every(b=>/Copy ref|Previous page|Next page/.test(b)));assert.ok(!buttons.some(b=>/Retry|Clear|Authorize/i.test(b)));
});
test("207 storage and coverage gaps remain explicit, empty is not durable or production proof",()=>{
 const markup=html(metadata([],{storageFault:true,coverage:[{taskId:null,turnId:null,code:"LOCAL_OUTCOME_LEGACY_HISTORY_UNOBSERVED"}]}));
 assert.match(markup,/role="alert"/);assert.match(markup,/storage fault/);assert.match(markup,/Observation coverage gaps/);assert.match(markup,/not establish full durable coverage or production validation/);
 assert.equal(nativeOutcomeView(metadata([],{coverage:[{code:"BAD",taskId:"task",turnId:null}]})).state,"unknown");
});
test("207 SSR has labelled review region, exact full ref, keyboard-native disclosure and translated copy",()=>{
 const markup=html(metadata([item()]));assert.match(markup,/aria-labelledby=/);assert.match(markup,/<summary>/);assert.match(markup,/Copy exact ref 0{64}/);assert.match(markup,/tabindex="-1"/);assert.doesNotMatch(markup,/<pre|innerHTML|hidden-grant|hidden-session/);
 const zh=renderToStaticMarkup(React.createElement(NativeOutcomePanel,{metadata:metadata([item()]),scopeKey:"zh",t:(zh:string)=>zh}));assert.match(zh,/此會話的未解操作/);assert.match(zh,/原任務/);assert.match(zh,/複製 ref/);
});
