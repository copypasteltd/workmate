import React, {useId,useMemo,useRef,useState,useEffect} from "react";
import {nativeOutcomeView,nativeOutcomePage,nativeOutcomeGuidance,type NativeOutcomeRow,type OutcomeText} from "./native-outcome-view";

export interface NativeOutcomePanelProps {metadata:unknown;scopeKey:string;t:OutcomeText}
/** Informational only: this component has no bridge, authorization or execution callback. */
export function NativeOutcomePanel({metadata,scopeKey,t}:NativeOutcomePanelProps){
  // Keying the inner view clears expansion, pages and clipboard feedback synchronously on owner/session changes.
  return <OutcomePanel key={scopeKey} metadata={metadata} scopeKey={scopeKey} t={t}/>;
}
function OutcomePanel({metadata,scopeKey,t}:NativeOutcomePanelProps){
  const view=useMemo(()=>nativeOutcomeView(metadata),[metadata]),uid=useId();
  const [requestedPage,setPage]=useState(0),[copyStatus,setCopyStatus]=useState("");
  const live=useRef(true),heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
  const page=nativeOutcomePage(view.rows,requestedPage);
  const absent=t("中繼資料缺失或無效","Metadata missing or invalid");
  async function copyRef(value:string){
    // Called only by an explicit button, never by polling, mounting or selecting text.
    setCopyStatus("");
    try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(value);if(live.current)setCopyStatus(t("已複製精確 ref。","Exact ref copied."));}
    catch{if(live.current)setCopyStatus(t("無法複製；請手動選取精確 ref。","Copy unavailable; select the exact ref manually."));}
  }
  function changePage(next:number){setPage(next);setCopyStatus("");heading.current?.focus();}
  const status=view.availability!=="ready"?t("尚無可信摘要","Summary unavailable")
    :view.state==="unknown"?t("結果待核對","Outcome needs review"):view.state==="failed"?t("有已知失敗","Known failures"):t("目前無未解項","No pending items reported");
  function rowTitle(row:NativeOutcomeRow){return row.state==="failed"?t("已知失敗","Known failure"):row.state==="pending"?t("等待結果，尚未確認","Pending, not confirmed"):t("未知結果","Unknown outcome");}
  return <section className="native-outcome-panel" aria-labelledby={uid+"-title"} data-native-outcome-panel data-scope={scopeKey}>
    <div className="native-outcome-heading"><div><span className="eyebrow">{t("本機結果核對","LOCAL OUTCOME REVIEW")}</span><h3 id={uid+"-title"}>{t("此會話的未解操作","Unresolved operations in this session")}</h3></div>
      <span className={"native-outcome-status "+(view.state==="failed"?"failed":"unknown")}>{status}</span></div>
    <p className="native-outcome-context">{t("包含本會話較早任務，不受最近活動筆數影響。僅供核對，不會授權、重做或清除任何操作。","Includes earlier tasks in this session, independently of the recent activity limit. Review only: no authorization, replay or clearing of operations.")}</p>
    {view.storageFault&&<p className="native-outcome-warning" role="alert"><strong>{t("結果記錄儲存異常。","Outcome record storage fault.")}</strong> {t("已保存範圍與操作結果無法完整確認；不會自動重做。","Saved coverage and outcomes cannot be fully confirmed. Nothing will be replayed automatically.")}</p>}
    {view.availability!=="ready"?<p className="native-outcome-warning" role="status">{view.availability==="unsupported"?t("無法辨識結果協定版本；無法判定未解項或儲存覆蓋。","The outcome protocol is unsupported; pending items and storage coverage cannot be determined."):t("尚未取得有效結果中繼資料；無法判定未解項或儲存覆蓋。","Valid outcome metadata is unavailable; pending items and storage coverage cannot be determined.")}</p>:<>
      {!!(view.invalidCount||view.duplicateCount)&&<p className="native-outcome-warning" role="status">{t("部分中繼資料無效或 ref 重複；原項仍保留，不能據此宣告完成。","Some metadata is invalid or refs are duplicated. Original items remain; completion cannot be inferred.")} {t("無效項：","Invalid: ")}{view.invalidCount} · {t("重複 ref：","Duplicate refs: ")}{view.duplicateCount}</p>}
      {!!view.coverage.length&&<details className="native-outcome-coverage"><summary>{t("觀測覆蓋有缺口","Observation coverage gaps")} · {view.coverage.length}</summary><p>{t("歷史、未能歸屬或超限的觀測不能當作已知成功；以下不是虛構的操作 ref。","Historical, unattributable or overflow observations are not known successes. The following are not invented operation refs.")}</p><ul>{view.coverage.map((c,i)=><li key={i}><code>{c.code??absent}</code><span>{t("原任務","Original task")}: {c.taskId??t("未能歸屬","Unattributed")}</span><span>{t("原回合","Original turn")}: {c.turnId??t("未能歸屬","Unattributed")}</span></li>)}</ul></details>}
      {!view.rows.length?<p className="native-outcome-empty">{t("摘要目前未列出未解操作。這不代表完整持久化覆蓋，也不代表生產驗證通過。","The summary currently lists no pending operations. This does not establish full durable coverage or production validation.")}</p>:<details className="native-outcome-items"><summary>{t("檢視未解項","Review pending items")} <strong>{view.rows.length}</strong><span>{t("每頁最多 10 項","Up to 10 per page")}</span></summary>
        <h4 ref={heading} tabIndex={-1}>{t("未解項","Pending items")} {page.start+1}–{page.end} / {page.total}</h4>
        <ol start={page.start+1} className="native-outcome-list">{page.items.map(row=><li key={row.index} data-native-outcome-row>
          <div className="native-outcome-row-heading"><strong className={row.state==="failed"?"failed":"unknown"}>{rowTitle(row)}</strong><code>{row.tool??absent}</code></div>
          <div className="native-outcome-ref"><span>{t("精確 ref","Exact ref")}</span><code dir="ltr">{row.ref??absent}</code>{row.ref&&<button type="button" className="button" aria-label={t("複製精確 ref ","Copy exact ref ")+row.ref} onClick={()=>void copyRef(row.ref!)}>{t("複製 ref","Copy ref")}</button>}</div>
          <dl><div><dt>{t("原任務","Original task")}</dt><dd>{row.taskId??absent}</dd></div><div><dt>{t("原回合","Original turn")}</dt><dd>{row.turnId??absent}</dd></div><div><dt>{t("種類","Kind")}</dt><dd>{row.kind??absent}</dd></div><div><dt>{t("結果代碼","Outcome code")}</dt><dd><code>{row.code??absent}</code></dd></div><div><dt>{t("已觀測影響","Observed effects")}</dt><dd>{row.effect==="not_performed"?t("未執行","Not performed"):row.effect==="performed"?t("已產生影響","Effects performed"):t("未知，不等於未執行","Unknown, not the same as not performed")}</dd></div><div><dt>{t("部分結果","Partial outcome")}</dt><dd>{row.partial?t("是","Yes"):t("未標記為部分結果","Not marked partial")}</dd></div></dl>
          {row.repairOf&&<p className="native-outcome-repair">{t("對應原失敗 ref：","Original failure ref: ")}<code dir="ltr">{row.repairOf}</code></p>}
          {row.duplicate&&<p className="native-outcome-warning">{t("重複 ref，保留此原項以供核對。","Duplicate ref; this original item is retained for review.")}</p>}
          {row.invalid&&<p className="native-outcome-warning">{absent}</p>}
          <p className="native-outcome-guidance">{nativeOutcomeGuidance(row,t)}</p>
        </li>)}</ol>
        <nav className="native-outcome-pagination" aria-label={t("未解項分頁","Pending item pages")}><button type="button" className="button" disabled={page.page===0} onClick={()=>changePage(page.page-1)}>{t("上一頁","Previous page")}</button><span role="status">{t("第 ","Page ")}{page.page+1} / {page.pages}</span><button type="button" className="button" disabled={page.page+1===page.pages} onClick={()=>changePage(page.page+1)}>{t("下一頁","Next page")}</button></nav>
      </details>}
    </>}
    <p className="native-outcome-copy-status" role="status" aria-live="polite">{copyStatus}</p>
  </section>;
}
