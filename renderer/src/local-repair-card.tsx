import React,{useEffect,useId,useRef,useState} from "react";
import {localRepairView,repairCanSubmit,repairMoney,repairPayload,type RepairText,type RepairAvailability} from "./local-repair-card.ts";

export interface LocalRepairCardProps extends RepairAvailability {
 metadata:unknown;scopeKey:string;sessionId:string;t:RepairText;
 onCorrect:(payload:{id:string;checkpointId:string;expectedRevision:number;correction:string})=>Promise<void>;
 onStop:()=>Promise<void>;onReview:()=>void;
}
/** New explicit action entrance; the existing NativeOutcomePanel remains strictly read-only. */
export function LocalRepairCard(props:LocalRepairCardProps){
 const view=localRepairView(props.metadata);
 return <RepairCard key={props.scopeKey+":"+props.sessionId+":"+(view.checkpoint?.id??"unknown")} {...props}/>;
}
function RepairCard(props:LocalRepairCardProps){
 const {metadata,t,scopeKey,sessionId}=props,uid=useId(),[correction,setCorrection]=useState("");
 const [clock,setClock]=useState(()=>Date.now()),[submitting,setSubmitting]=useState(false),[stopping,setStopping]=useState(false),[message,setMessage]=useState("");
 const live=useRef(true),lock=useRef(false),notice=useRef<HTMLParagraphElement>(null);
 useEffect(()=>{live.current=true;const timer=setInterval(()=>setClock(Date.now()),1000);return()=>{live.current=false;clearInterval(timer);};},[]);
 const view=localRepairView(metadata,clock),cp=view.checkpoint,available={...props,pending:props.pending||submitting||stopping};
 const eligible=repairCanSubmit(view,available,"valid"),canSubmit=repairCanSubmit(view,available,correction);
 const trimmed=correction.trim().length;
 async function submit(){
  // Re-check time at the click boundary; a stale timer or focused button confers no authority.
  const payload=repairPayload(sessionId,localRepairView(metadata,Date.now()),available,correction);
  if(!payload||lock.current||!live.current)return;lock.current=true;setSubmitting(true);setMessage("");
  try{await props.onCorrect(payload);if(live.current){setCorrection("");setMessage(t("已提交修正；核對原任務狀態後才能再操作。","Correction submitted. Review the original task state before further action."));}}
  catch{if(live.current){setMessage(t("修正結果尚未確認。請核對原任務，勿重複提交。","The correction result is not confirmed. Review the original task; do not submit again."));notice.current?.focus();}}
  // Never unlock this checkpoint after an ambiguous reply. A fresh checkpoint remount is required.
 }
 async function stop(){
  if(stopping||!live.current)return;setStopping(true);setMessage("");
  try{await props.onStop();if(live.current){setCorrection("");setMessage(t("已請求結束原任務，請核對工作與費用記錄。","End requested for the original task. Review task and billing records."));}}
  catch{if(live.current){setStopping(false);setMessage(t("未能確認結束。請核對原任務記錄。","Could not confirm the task ended. Review the original task record."));}}
 }
 if(view.availability==="absent")return null;
 const state=view.availability!=="ready"?t("狀態未知，需核對","Unknown; review required"):cp?.state==="closed"?t("原任務修正已結束 · 僅供核對","Correction ended · review only"):view.expired?t("修正期限已過","Correction expired"):cp?.state==="waiting"?t("等待你的修正","Waiting for your correction"):t("正在準備原任務","Preparing original task");
 return <section className="local-repair-card" aria-labelledby={uid+"-title"} data-local-repair-card data-scope={scopeKey}>
  <div className="local-repair-heading"><div><span className="eyebrow">{t("原任務 · 明確修正","ORIGINAL TASK · EXPLICIT CORRECTION")}</span><h3 id={uid+"-title"}>{t("只修正已確認的失敗","Correct confirmed failures only")}</h3></div><span className="local-repair-state" role="status">{state}</span></div>
  <p className="local-repair-context" id={uid+"-context"}>{t("沿用原任務及原先保留額度，不開新預算、不新增權限。只會在你提交後開始一次修正，不會自動重試。","Keeps the original task and its existing hold: no new budget or permission. One correction starts only when you submit; nothing retries automatically.")}</p>
  {cp?<><dl><div><dt>{t("原任務","Original task")}</dt><dd><code dir="ltr">{cp.task_id}</code></dd></div><div><dt>{t("原保留額度內剩餘（非新預算）","Remaining within original hold (not a new budget)")}</dt><dd>{repairMoney(cp.remaining_budget_micros)}</dd></div><div><dt>{t("修正截止（UTC）","Correction deadline (UTC)")}</dt><dd><time dateTime={cp.deadline_at}>{cp.deadline_at}</time></dd></div><div><dt>{t("已確認失敗","Confirmed failures")}</dt><dd>{cp.failures.length}</dd></div></dl>
   <details open={cp.failures.length<=3}><summary>{t("核對精確失敗 ref","Review exact failure refs")} · {cp.failures.length}</summary><ul className="local-repair-failures">{cp.failures.map(row=><li key={row.ref}><code dir="ltr">{row.ref}</code><span><code>{row.tool}</code> · {row.kind} · <code>{row.code}</code></span></li>)}</ul></details></>:<p className="local-repair-warning" role="status">{t("修正中繼資料缺失或無效，無法判定可續接。只能核對或結束，不會當作沒有待處理項。","Correction metadata is missing or invalid. Continuation cannot be determined. Review or end only; this is not treated as no pending work.")}</p>}
  {cp?.state==="closed"&&<div className="local-repair-actions"><p role="status">{t("此修正回執已結束，不會再啟動、重做或新增預算。可核對原任務及費用記錄。","This correction receipt is terminal. It cannot start again, replay work or add a budget. Review the original task and billing records.")}</p><button type="button" className="button" onClick={props.onReview}>{t("核對原任務","Review original task")}</button></div>}
  {!eligible&&cp?.state!=="closed"&&<p className="local-repair-warning" role="status">{t("目前不可提交：請核對截止時間、原任務狀態、現有權限及待同步記錄。未知結果不會重做。","Submission is unavailable. Review the deadline, original task, current permission and pending records. Unknown outcomes will not be replayed.")}</p>}
  {cp?.state!=="closed"&&<form onSubmit={e=>{e.preventDefault();void submit();}} aria-describedby={uid+"-context"}>
   <label className="local-repair-field" htmlFor={uid+"-correction"}>{t("原任務修正內容","Correction for the original task")}<textarea id={uid+"-correction"} name="correction" aria-label={t("原任務修正內容","Correction for the original task")} aria-describedby={uid+"-hint"} value={correction} onChange={e=>setCorrection(e.target.value)} maxLength={8000} disabled={!eligible} autoComplete="off"/></label>
   <small id={uid+"-hint"}>{t("請填寫 1–8000 字的修正，僅針對上列精確 ref；不要輸入密碼或憑證。","Enter 1–8000 characters addressing the exact refs above. Do not include passwords or credentials.")} {trimmed}/8000</small>
   <div className="local-repair-actions"><button type="button" className="button" onClick={props.onReview}>{t("核對原任務","Review original task")}</button><button type="button" className="button" disabled={stopping} onClick={()=>void stop()}>{stopping?t("正在結束…","Ending…"):t("結束本任務","End this task")}</button><button type="submit" className="button primary" disabled={!canSubmit} aria-busy={submitting}>{submitting?t("正在提交修正…","Submitting correction…"):t("提交修正（原任務）","Submit correction (original task)")}</button></div>
  </form>}
  <p className="local-repair-feedback" role="status" aria-live="polite" ref={notice} tabIndex={-1}>{message}</p>
 </section>;
}
