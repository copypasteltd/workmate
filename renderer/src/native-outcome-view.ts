/** Read-only renderer projection of LocalAgentController.view (protocol, not version).
 * Only allowlisted metadata is copied. No arguments, paths, output or billing text. */
export interface NativeOutcomeMetadata {
  protocol: 1; state: "completed" | "failed" | "unknown";
  pending: {ref:string;binding:{taskId:string;turnId:string};kind:string;tool:string;
    state:string;effect:string;code:string;repairable:boolean;partial:boolean;repairOf?:string}[];
  coverage:{taskId:string|null;turnId:string|null;code:string}[]; storageFault:boolean;
}
export type OutcomeText = (zh:string,en:string)=>string;
export const nativeOutcomePageSize = 10;
// Ledger accepts [A-Za-z0-9_.:-]; display identities are deliberately narrower.
// Do not expose drive-prefixed/path-like metadata or rewrite it into a misleading ID.
const id = (v:unknown):v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,200}$/.test(v);
const tool = (v:unknown):v is string => typeof v === "string" && /^[A-Za-z0-9_.-]{1,200}$/.test(v);
const ref = (v:unknown):v is string => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const code = (v:unknown):v is string => typeof v === "string" && /^[A-Z][A-Z0-9_]{2,79}$/.test(v);
const record = (v:unknown):Record<string,unknown> => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Record<string,unknown> : {};
const kinds = new Set(["browser","program","company","command","file"]);
export interface NativeOutcomeRow {
  index:number;ref:string|null;taskId:string|null;turnId:string|null;kind:string|null;tool:string|null;
  state:"pending"|"failed"|"unknown";effect:"performed"|"not_performed"|"unknown";code:string|null;
  repairable:boolean;partial:boolean;repairOf:string|null;invalid:boolean;duplicate:boolean;
}
export interface NativeOutcomeView {
  availability:"ready"|"missing"|"unsupported"|"invalid";
  state:"completed"|"failed"|"unknown";rows:NativeOutcomeRow[];
  coverage:{taskId:string|null;turnId:string|null;code:string|null;invalid:boolean}[];
  storageFault:boolean;invalidCount:number;duplicateCount:number;
}
/** Scope comparison happens during render, not in an effect after a stale frame. */
export function scopedNativeOutcomes(value:unknown,scope:string,loadedScope:string,session:string,loadedSession:string):unknown {
  return scope && scope === loadedScope && session && session === loadedSession ? value : undefined;
}
export function nativeOutcomeView(value:unknown):NativeOutcomeView {
  const empty:NativeOutcomeView={availability:"missing",state:"unknown",rows:[],coverage:[],storageFault:false,invalidCount:0,duplicateCount:0};
  if(value === undefined || value === null)return empty;
  const v=record(value);
  if(v.protocol !== 1)return {...empty,availability:"unsupported",storageFault:v.storageFault===true};
  if(!Array.isArray(v.pending)||!Array.isArray(v.coverage)||typeof v.storageFault !== "boolean"
    || typeof v.state !== "string" || !["completed","failed","unknown"].includes(v.state))return {...empty,availability:"invalid",storageFault:v.storageFault===true};
  // Main bounds the ledger at 1024/64; reject oversized envelopes explicitly, never silently truncate them.
  if(v.pending.length>1024||v.coverage.length>64)return {...empty,availability:"invalid",storageFault:v.storageFault};
  const seen=new Set<string>();
  const rows=v.pending.map((raw,index):NativeOutcomeRow=>{
    const r=record(raw),b=record(r.binding),validRef=ref(r.ref)?r.ref:null;
    const state = r.state === "failed" || r.state === "pending" || r.state === "unknown" ? r.state : "unknown";
    const effect = r.effect === "performed" || r.effect === "not_performed" || r.effect === "unknown" ? r.effect : "unknown";
    const invalid=!validRef||!id(b.taskId)||!id(b.turnId)||typeof r.kind!=="string"||!kinds.has(r.kind)||!tool(r.tool)||!code(r.code)
      || typeof r.state!=="string"||state!==r.state||typeof r.effect!=="string"||effect!==r.effect||typeof r.repairable!=="boolean"||typeof r.partial!=="boolean"
      || r.repairOf!==undefined&&!ref(r.repairOf)
      || r.repairable===true&&(state!=="failed"||effect!=="not_performed"||r.partial!==false);
    const duplicate=!!validRef&&seen.has(validRef);if(validRef)seen.add(validRef);
    return {index,ref:validRef,taskId:id(b.taskId)?b.taskId:null,turnId:id(b.turnId)?b.turnId:null,
      kind:typeof r.kind==="string"&&kinds.has(r.kind)?r.kind:null,tool:tool(r.tool)?r.tool:null,
      state:invalid?"unknown":state,effect:invalid?"unknown":effect,code:code(r.code)?r.code:null,
      repairable:!invalid&&r.repairable===true,partial:r.partial===true,repairOf:ref(r.repairOf)?r.repairOf:null,invalid,duplicate};
  });
  const coverage=v.coverage.map(raw=>{const c=record(raw);return {
    taskId:id(c.taskId)?c.taskId:null,turnId:id(c.turnId)?c.turnId:null,code:code(c.code)?c.code:null,
    invalid:!(c.taskId===null||id(c.taskId))||!(c.turnId===null||id(c.turnId))||!code(c.code)};});
  const invalidCount=rows.filter(r=>r.invalid).length+coverage.filter(c=>c.invalid).length;
  const duplicateCount=rows.filter(r=>r.duplicate).length;
  return {availability:"ready",state:invalidCount||duplicateCount||v.storageFault||coverage.length||rows.some(r=>r.state!=="failed")?"unknown":rows.length?"failed":v.state as NativeOutcomeView["state"],
    rows,coverage,storageFault:v.storageFault,invalidCount,duplicateCount};
}
/** Fixed-size pages preserve original order and duplicates; a poll cannot strand the user beyond the last page. */
export function nativeOutcomePage<T>(items:readonly T[],requested:number) {
  const pages=Math.max(1,Math.ceil(items.length/nativeOutcomePageSize));
  const page=Math.min(pages-1,Math.max(0,Number.isFinite(requested)?Math.floor(requested):0));
  const start=page*nativeOutcomePageSize;
  return {items:items.slice(start,start+nativeOutcomePageSize),page,pages,start,end:Math.min(items.length,start+nativeOutcomePageSize),total:items.length};
}
export function nativeOutcomeGuidance(row:NativeOutcomeRow,t:OutcomeText):string {
  if(row.state!=="failed"||row.effect==="unknown"||row.invalid)
    return t("結果或影響尚未確認；不會自動重做，請核對原工作記錄。","The outcome or effects are unconfirmed. It will not be replayed automatically; review the original task record.");
  if(row.repairable)return t("僅可在原任務內，依精確 ref 修正此失敗；不得轉入新預算。本面板不提供原任務續接。","Only an exact-ref correction within the original task is eligible, never a new budget. Original-task continuation is not available in this panel.");
  return t("已知失敗不代表未產生影響；請核對原任務，本面板不會重做操作。","A known failure does not mean no effects occurred. Review the original task; this panel does not replay operations.");
}
