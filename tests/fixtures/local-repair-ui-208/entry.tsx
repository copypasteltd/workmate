import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {LocalRepairCard} from "../../../renderer/src/local-repair-card.tsx";
import "../../../renderer/src/local-repair-card.css";
import "./fixture.css";
const task="20000000-0000-4000-8000-000000000002",session="30000000-0000-4000-8000-000000000003";
function Fixture(){
 const [scenario,setScenario]=useState("waiting"),[owner,setOwner]=useState(0),[english,setEnglish]=useState(false),[result,setResult]=useState("");
 const t=(zh:string,en:string)=>english?en:zh;
 const metadata=scenario==="unknown"?{protocol:99}:{protocol:"desktop-repair-continuation-v1",id:"10000000-0000-4000-8000-000000000001",task_id:task,state:scenario==="preparing"?"preparing":scenario==="closed"?"closed":"waiting",phase:scenario==="preparing"?"repair_starting":"repair_pending",revision:scenario==="preparing"?2:scenario==="closed"?4:1,deadline_at:scenario==="expired"?"2020-01-01T00:00:00Z":"2099-12-01T10:05:00Z",remaining_budget_micros:"3210000",count:1,failures:[{ref:"a".repeat(64),tool:"browser.click",kind:"browser",code:"BROWSER_INPUT_INVALID"}]};
 return <main><header><span>COPYPASTE · SYNTHETIC UI FIXTURE</span><h1>{t("原任務修正","Original-task correction")}</h1><p>{t("僅本機合成資料。不連接公司服務、真實帳戶或執行任何本機操作。","Local synthetic data only. No company service, real login or native operation.")}</p></header><nav aria-label="Fixture controls"><label>Scenario <select value={scenario} onChange={e=>{setScenario(e.target.value);setResult("");}}>{["waiting","preparing","expired","unknown","reconcile","revoked","closed"].map(v=><option key={v}>{v}</option>)}</select></label><button onClick={()=>{setOwner(n=>n+1);setResult("");}}>Switch owner/session</button><button onClick={()=>setEnglish(v=>!v)}>{english?"繁體中文":"English"}</button></nav>
 <LocalRepairCard metadata={metadata} scopeKey={"synthetic-owner/"+owner+"/"+scenario} sessionId={session} t={t} busy={scenario==="preparing"} revoked={scenario==="revoked"} permission={true} uncertain={false} receiptPending={false} taskId={task} pending={false} needsReview={scenario==="reconcile"} onCorrect={async payload=>{if(Object.keys(payload).sort().join(",")!=="checkpointId,correction,expectedRevision,id")throw Error("Fixture shape violation");await new Promise<void>(resolve=>setTimeout(resolve,700));}} onStop={async()=>{setScenario("closed");}} onReview={()=>setResult(t("合成原任務核對入口；未開新任務。","Synthetic original-task review; no new task created."))}/><p role="status">{result}</p></main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
