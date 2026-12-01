/** Display-only projection verified against the controller safe view. Keep this DTO browser-only:
 * even type-only imports from the controller recursively pull Node implementations into tsc. */
export interface LocalRepairMetadata {
 protocol:"desktop-repair-continuation-v1";id:string;task_id:string;
 state:"waiting"|"preparing"|"turn_admitted"|"closed";revision:number;
 deadline_at:string;remaining_budget_micros:string;
 phase:"repair_suspending"|"repair_pending"|"repair_starting";count:number;
 failures:{ref:string;tool:string;kind:"browser"|"program"|"company"|"command"|"file";code:string}[];
}
export type RepairText = (zh:string,en:string)=>string;
export interface RepairView {availability:"absent"|"unknown"|"ready";checkpoint:LocalRepairMetadata|null;expired:boolean}
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i,ref=/^[a-f0-9]{64}$/;
const atom=/^[A-Za-z0-9_.:-]{1,200}$/,code=/^[A-Z][A-Z0-9_]{1,100}$/;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const scalar=(v:unknown,re:RegExp):v is string=>typeof v==="string"&&re.test(v);
function deadline(value:unknown):number|null{
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value))return null;
 const n=Date.parse(value);if(!Number.isSafeInteger(n)||n<0)return null;
 // Date.parse normalizes impossible dates (for example February 30); reject those too.
 if(new Date(n).toISOString().slice(0,19)!==value.slice(0,19))return null;
 return n;
}
export function localRepairView(value:unknown,now:number=Date.now()):RepairView{
 const unknown:RepairView={availability:"unknown",checkpoint:null,expired:false};
 if(value===undefined)return {availability:"absent",checkpoint:null,expired:false};
 if(!record(value)||value.protocol!=="desktop-repair-continuation-v1"||!scalar(value.id,uuid)||!scalar(value.task_id,uuid)
  ||typeof value.state!=="string"||!["waiting","preparing","turn_admitted","closed"].includes(value.state)
  ||!Number.isSafeInteger(value.revision)||(value.state==="closed"?Number(value.revision)<1||Number(value.revision)>4:value.revision!==({waiting:1,preparing:2,turn_admitted:3} as Record<string,number>)[value.state])
  ||!scalar(value.remaining_budget_micros,/^(0|[1-9]\d{0,10})$/)||Number(value.remaining_budget_micros)>10_000_000_000
  ||typeof value.phase!=="string"||!["repair_suspending","repair_pending","repair_starting"].includes(value.phase)
  ||!Array.isArray(value.failures)||!value.failures.length||value.failures.length>1024||!Number.isSafeInteger(value.count)||value.count!==value.failures.length||!Number.isSafeInteger(now)||now<0)return unknown;
 const ends=deadline(value.deadline_at);if(ends===null)return unknown;
 const seen=new Set<string>(),failures:LocalRepairMetadata["failures"]=[];
 for(const row of value.failures){
  if(!record(row)||!scalar(row.ref,ref)||seen.has(row.ref)||!scalar(row.tool,atom)||!scalar(row.code,code)
   ||typeof row.kind!=="string"||!["command","file","browser","program","company"].includes(row.kind))return unknown;
  seen.add(row.ref);failures.push({ref:row.ref,tool:row.tool,kind:row.kind as LocalRepairMetadata["failures"][number]["kind"],code:row.code});
 }
 return {availability:"ready",checkpoint:{protocol:"desktop-repair-continuation-v1",id:value.id,task_id:value.task_id,state:value.state as LocalRepairMetadata["state"],revision:value.revision as number,deadline_at:value.deadline_at as string,remaining_budget_micros:value.remaining_budget_micros,phase:value.phase as LocalRepairMetadata["phase"],count:value.count as number,failures},expired:ends<=now};
}
export function repairScopeMatches(current:string,loaded:string,selected:string,session:string){return !!current&&!!selected&&current===loaded&&selected===session;}
export function scopedRepairPending(value:unknown,current:string,loaded:string,selected:string,session:string){return repairScopeMatches(current,loaded,selected,session)?value:undefined;}
export interface RepairAvailability {busy:boolean;revoked:boolean;permission:boolean;uncertain:boolean;receiptPending:boolean;taskId:string;pending:boolean;needsReview?:boolean}
export function repairCanSubmit(view:RepairView,availability:RepairAvailability,correction:unknown){
 return view.availability==="ready"&&view.checkpoint?.state==="waiting"&&view.checkpoint.phase==="repair_pending"&&!view.expired&&Number(view.checkpoint.remaining_budget_micros)>0
  &&view.checkpoint.task_id===availability.taskId&&!availability.busy&&!availability.revoked&&availability.permission&&!availability.uncertain&&!availability.receiptPending&&!availability.pending&&!availability.needsReview
  &&typeof correction==="string"&&correction.trim().length>=1&&correction.trim().length<=8000;
}
export function repairPayload(sessionId:string,view:RepairView,availability:RepairAvailability,correction:unknown){
 if(!scalar(sessionId,uuid)||!repairCanSubmit(view,availability,correction))return null;
 return {id:sessionId,checkpointId:view.checkpoint!.id,expectedRevision:view.checkpoint!.revision,correction:(correction as string).trim()};
}
export function repairMoney(micros:string){return "HK$"+(Number(micros)/1_000_000).toFixed(6);}
