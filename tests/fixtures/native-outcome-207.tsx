/** Synthetic-only real component fixture. No app providers, login, bridge or business calls. */
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {NativeOutcomePanel} from "../../renderer/src/native-outcome-panel";
import "../../renderer/src/style.css";
import "../../renderer/src/native-outcome-panel.css";
const params=new URLSearchParams(location.search);
const item=(n:number)=>({ref:n.toString(16).padStart(64,"0"),binding:{taskId:n%2?"original-task-A":"earlier-task-B",turnId:"turn-"+n},kind:n%2?"browser":"program",tool:n%2?"browser.click":"program.run",state:n%2?"unknown":"failed",effect:n%2?"unknown":"not_performed",code:n%2?"LOCAL_OUTCOME_RECEIPT_MISSING":"LOCAL_PROGRAM_INPUT_INVALID",repairable:n%2===0,partial:false});
function Fixture(){
 const [kind,setKind]=useState(params.get("case")||"mixed"),[session,setSession]=useState(0),[lang,setLang]=useState(params.get("lang")||"en");
 const pending=kind==="1000"?Array.from({length:1000},(_,n)=>item(n)):kind==="empty"?[]:[item(0),item(1)];
 const metadata=kind==="missing"||session%2?undefined:{protocol:kind==="unsupported"?2:1,state:pending.length?"unknown":"completed",pending,coverage:kind==="fault"?[{taskId:null,turnId:null,code:"LOCAL_OUTCOME_LEGACY_HISTORY_UNOBSERVED"}]:[],storageFault:kind==="fault"};
 return <main style={{maxWidth:960,margin:"auto",padding:"20px 0"}}><header style={{padding:"0 20px"}}><h1>Native outcomes · synthetic fixture 207</h1><p>No business API, credentials or execution. Real production React component below.</p><label>Case <select id="fixture-case" value={kind} onChange={e=>setKind(e.target.value)}>{["mixed","1000","empty","fault","missing","unsupported"].map(v=><option key={v}>{v}</option>)}</select></label> <label>Language <select id="fixture-lang" value={lang} onChange={e=>setLang(e.target.value)}><option>en</option><option>zh</option></select></label> <button id="fixture-session" className="button" onClick={()=>setSession(v=>v+1)}>Switch session / reset metadata</button></header><NativeOutcomePanel metadata={metadata} scopeKey={"synthetic/"+session} t={(zh,en)=>lang==="zh"?zh:en}/></main>;
}
document.documentElement.dataset.theme=params.get("theme")==="dark"?"dark":"light";
createRoot(document.getElementById("fixture")!).render(<Fixture/>);
