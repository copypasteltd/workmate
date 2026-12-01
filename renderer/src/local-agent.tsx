import {navigationIdentity,WorkBackLink} from "./work-navigation";
import {workId,updateNavigation} from "./work-navigation-state";
import {TaskWorkbench} from "./task-workbench";
import {NativeOutcomePanel} from "./native-outcome-panel";
import {scopedNativeOutcomes,type NativeOutcomeMetadata} from "./native-outcome-view";
import "./native-outcome-panel.css";
import {LocalRepairCard} from "./local-repair-card.tsx";
import {repairScopeMatches,scopedRepairPending,type LocalRepairMetadata} from "./local-repair-card.ts";
import "./local-repair-card.css";
import {NativeExecutionView} from "./native-execution";
import {WorkRoleGuide} from "./work-role-guide";
import type {LocalFileReference} from "../../src/local-file-types";
import { ProjectConfigurationSummary } from "./project-configuration";
import { DeliveryQuality } from "./delivery-quality";
import { GeneratedVideos } from "./generated-videos";
import { AudioProductions } from "./audio-production";
import { VideoBriefFields, videoGenerationBrief } from "./video-brief";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ArrowUp, Download, FolderOpen, Monitor, Plus, ShieldCheck, Square, Terminal, X, Paperclip, ClipboardPaste, Files } from "lucide-react";
import { download } from "./api";
import { Link, useSearchParams,useLocation,useNavigate } from "react-router-dom";
import { useWorkspace } from "./context";
import { ErrorNotice, Money, useData, useI18n } from "./ui";
import "./local-agent.css";
import type { LocalPendingInput, LocalInputAnswers } from "../../src/local-input";
import { LocalVideoJobs, type LocalVideoJob } from "./local-video";
import { LocalFolderSchedules } from "./local-schedules";
import { LocalPrograms } from "./local-programs";
import { TaskLocalHandoffs } from "./task-local-handoffs";

type Permission = "read-only" | "workspace-write" | "full-access";
interface LocalSession {
  id: string; workspace: string; role: string; permission: Permission | null;
  specialist?: { id: string; version: number; name: string };
  handoff?: {id:string;sourceTaskId:string;sourceTitle:string;definitionHash:string;budget:number};
  team?: {rootId:string;runId?:string;stepKey?:string;phase?:string;state?:string;error?:string};
  revoked: boolean; busy: boolean; phase: string; uncertain: boolean; receiptPending: boolean; retryable: boolean; error?: string;
  task?: { task_id: string; status: string; charged_micros: string; accrued_micros: string };
  messages: { role: "user" | "assistant"; text: string; status?: string }[];
  events: { kind: string; value: any }[];
  inputs: LocalPendingInput[]; programToolsVersion?: 1;
  nativeOutcomes?: NativeOutcomeMetadata;
  repairPending?: LocalRepairMetadata;
}
const roleNames: Record<string, [string, string]> = {
  assistant: ["工作助理", "Work assistant"],
  fullstack: ["全端工程師", "Full-stack developer"], frontend: ["前端工程師", "Frontend developer"],
  "backend-api": ["後端與 API 工程師", "Backend & API developer"], "software-qa": ["軟體測試工程師", "Software QA engineer"],
  "landing-page": ["落地頁設計師", "Landing page designer"],
  "ui-ux": ["UI / UX 設計師", "UI / UX designer"], designer: ["平面設計師", "Graphic designer"],
  "brand-visual": ["品牌視覺設計師", "Brand designer"], "ad-creative": ["廣告創意設計師", "Ad creative designer"],
  ecommerce: ["電商設計師", "E-commerce designer"], "social-content": ["社群內容設計師", "Social content designer"],
  "illustration-ip": ["插畫與角色設計師", "Illustration & character designer"],
  "typography-layout": ["字體與排版設計師", "Typography & layout designer"], presentation: ["簡報設計師", "Presentation designer"],
  "information-design": ["資訊與圖表設計師", "Information designer"], "marketing-analyst": ["營銷數據分析師", "Marketing analyst"],
  "video-motion": ["影片與動效設計師", "Video & motion designer"],
  "workflow-consultant": ["企業流程顧問", "Workflow consultant"],
};
async function native(action: string, payload: unknown) {
  const reply = await window.copyPasteBridge!.localAgent(action, payload);
  if (!reply.ok) throw new Error(reply.code ?? "LOCAL_OPERATION_FAILED");
  return reply.value;
}
function LocalInputCard({ input, sessionId, onDone, onStop }: {
  input: LocalPendingInput; sessionId: string; onDone: () => Promise<void>; onStop: () => void;
}) {
  const { t } = useI18n();
  const [choices, setChoices] = useState<Record<string, string>>({}), [texts, setTexts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false), [error, setError] = useState("");
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>("input,textarea")?.focus({ preventScroll: true }); }, []);
  const answerFor = (question: LocalPendingInput["questions"][number]) => {
    const choice = choices[question.id];
    return question.options && choice !== "other" ? question.options.find((_, index) => String(index) === choice)?.label ?? "" : texts[question.id] ?? "";
  };
  const ready = input.questions.every(question => !!answerFor(question).trim());
  const submit = async () => {
    if (!ready || submitting || input.submitting) return;
    setSubmitting(true); setError("");
    const answers: LocalInputAnswers = Object.fromEntries(input.questions.map(question => [question.id, { answers: [answerFor(question)] }]));
    try { await native("answer", { id: sessionId, requestId: input.requestId, answers }); setTexts({}); await onDone(); }
    catch (e) { setError((e as Error).message); setSubmitting(false); }
  };
  const disabled = submitting || input.submitting;
  return <form ref={form} className="local-agent-input" aria-label={t("回答工作問題", "Answer task questions")} aria-live="off" onSubmit={e => { e.preventDefault(); void submit(); }}>
    <div className="local-agent-input-heading"><span className="eyebrow">COPYPASTE</span><strong>{t("需要你的意見", "A question for you")}</strong></div>
    {input.questions.map(question => <fieldset key={question.id} disabled={disabled}>
      <legend><span>{question.header}</span>{question.question}</legend>
      {question.options?.map((option, index) => <label className="local-agent-input-option" key={option.label}>
        <input type="radio" name={input.requestId + question.id} value={index} checked={choices[question.id] === String(index)} onChange={() => setChoices(current => ({ ...current, [question.id]: String(index) }))}/>
        <span><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span>
      </label>)}
      {question.options && question.isOther && <label className="local-agent-input-option"><input type="radio" name={input.requestId + question.id} value="other" checked={choices[question.id] === "other"} onChange={() => setChoices(current => ({ ...current, [question.id]: "other" }))}/><span>{t("自行填寫", "Write your own")}</span></label>}
      {(!question.options || (question.isOther && choices[question.id] === "other")) && <label className="local-agent-input-text">{t("你的回答", "Your answer")}
        {question.isSecret ? <input type="password" autoComplete="off" aria-label={question.header + t("：你的回答", ": your answer")} maxLength={8000} value={texts[question.id] ?? ""} onChange={e => setTexts(current => ({ ...current, [question.id]: e.target.value }))}/>
          : <textarea aria-label={question.header + t("：你的回答", ": your answer")} maxLength={8000} value={texts[question.id] ?? ""} onChange={e => setTexts(current => ({ ...current, [question.id]: e.target.value }))}/>}
      </label>}
    </fieldset>)}
    {error && <p role="alert" className="local-agent-input-error">{t("未能送出：", "Could not send: ")}{error}</p>}
    <div className="local-agent-input-actions"><button type="button" className="button" onClick={onStop}><Square size={13}/>{t("停止工作", "Stop task")}</button>
      <button type="submit" className="button primary" disabled={disabled || !ready}>{disabled ? t("正在送出…", "Sending…") : t("回答並繼續", "Answer and continue")}<ArrowUp size={15}/></button></div>
  </form>;
}
export function CloudWorkspaceLink() {
  const { t } = useI18n(),w=useWorkspace(),location=useLocation(),[error,setError]=useState<Error|null>(null);
  const conversation=location.pathname.match(/^\/app\/conversations\/([a-f\d-]{36})$/i)?.[1],task=new URLSearchParams(location.search).get("task");
  const destination=conversation&&workId.test(conversation)?{kind:"work" as const,tenant:w.tenant,project:w.project,conversation,...(task&&workId.test(task)?{task}:{})}:undefined;
  return <div className="local-agent-empty"><WorkBackLink fallback="/app/conversations"/><ErrorNotice error={error}/><Monitor size={32}/><h2>{t("前往雲端工作台", "Open the cloud workspace")}</h2><p>{t("Desktop 的 Agent 在此電腦執行。雲端會話與尚未提供本機工具的創作角色，請在 Web 工作台使用。", "The Desktop Agent runs on this computer. Open the Web workspace for cloud conversations and specialists whose local tools are still being prepared.")}</p><button className="button primary" onClick={() => void window.copyPasteBridge!.openCloudWorkspace(destination).catch(setError)}>{t("在瀏覽器開啟 Web", "Open Web in browser")}</button></div>;
}
export function LocalAgentWorkspace() {
  const w = useWorkspace(), { t } = useI18n();
  const [methodQuery, setMethodQuery] = useSearchParams();
  const location=useLocation(),navigate=useNavigate(),navigationScope=navigationIdentity(w);
  const savedNavigation=location.state?.workNavigation198?.local;
  const savedLocal=savedNavigation?.scope===navigationScope?savedNavigation.value:null;
  const requestedTask=workId.test(methodQuery.get("native_task")??"")?methodQuery.get("native_task")!:"";
  const taskRequest=useRef(requestedTask);taskRequest.current=requestedTask;
  const initialLocal=useRef(savedLocal),[missingRequestedTask,setMissingRequestedTask]=useState(false);
  const requestedSession = methodQuery.get("native_project") === w.project && /^[a-f0-9-]{36}$/.test(methodQuery.get("native_session") ?? "") ? methodQuery.get("native_session")! : "";
  const requested = useRef(requestedSession|| (workId.test(savedLocal?.session??"")?savedLocal.session:""));
  useEffect(() => { if(requestedSession)requested.current = requestedSession; }, [requestedSession, w.project]);
  const methodInstallation = methodQuery.get("method_project") === w.project && /^[a-f0-9-]{36}$/.test(methodQuery.get("method_installation") ?? "") ? methodQuery.get("method_installation")! : "";
  const installedMethod = useData<any>(methodInstallation ? `/v1/solution-installations/${methodInstallation}` : null, 0, 0, w.tenant);
  const pinnedMethod = useData<any>(installedMethod.data?.solution ? `/v1/solution-versions/${installedMethod.data.solution.id}/details` : null, 0, 0, w.tenant);
  const methodRole = pinnedMethod.data?.templates?.some((v:any)=>v.role_key === methodQuery.get("method_role")) ? methodQuery.get("method_role")! : "";
  const [sessions, setSessions] = useState<LocalSession[]>([]), [roles, setRoles] = useState<string[]>([]);
  const [nativeMetadataScope,setNativeMetadataScope]=useState("");
  const [selected, setSelected] = useState(""), [role, setRole] = useState("fullstack"), [mode, setMode] = useState<Permission>("workspace-write");
  const [prompt, setPrompt] = useState(""), [budget, setBudget] = useState("5"), [workspaceError, setError] = useState("");
  const inFlight = useRef(new Set<string>()), [pendingActions, setPendingActions] = useState(new Set<string>());
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const workspaceKey = w.tenant + "/" + w.project, activeWorkspace = useRef(workspaceKey);
  activeWorkspace.current = workspaceKey;
  const activeOwner=useRef(navigationScope);activeOwner.current=navigationScope;
  const createKey = workspaceKey + ":create", selectedKey = workspaceKey + ":" + selected;
  const creating = pendingActions.has(createKey), pending = creating || pendingActions.has(selectedKey);
  const error = workspaceError || actionErrors[createKey] || actionErrors[selectedKey] || sessions.find(s => s.id === selected)?.error;
  const [videoTask, setVideoTask] = useState("");
  const refresh = useRef<() => Promise<void>>(async () => {}), end = useRef<HTMLDivElement>(null), messages = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setTimeout> | undefined, loading = false;
    setSessions([]); setSelected(""); setError(""); setActionErrors({}); setNativeMetadataScope("");
    const load = async () => {
      if (loading || !alive) return; loading = true;
      try {
        const data = await native("list", { tenant: w.tenant, project: w.project });
        if (alive && activeOwner.current===navigationScope) { setNativeMetadataScope(navigationScope); setSessions(data.sessions); setRoles(data.roles); setSelected(id => {
          const target=taskRequest.current;
          if(target){const found=data.sessions.find((s:LocalSession)=>s.task?.task_id===target);setMissingRequestedTask(!found);return found?.id??"";}
          const wanted = requested.current;
          if (wanted && data.sessions.some((s: LocalSession) => s.id === wanted)) { requested.current = ""; return wanted; }
          return data.sessions.some((s: LocalSession) => s.id === id) ? id : data.sessions.at(-1)?.id ?? "";
        }); }
      } catch (e) { if (alive) {
        const code = (e as Error).message;
        if (["LOCAL_ACCOUNT_CHANGED", "LOCAL_PROJECT_ACCESS_REQUIRED", "AUTH_REQUIRED", "AUTH_CHANGED"].includes(code)) { setSessions([]); setSelected(""); }
        setError(code);
      } }
      finally { loading = false; }
    };
    refresh.current = load;
    const off = window.copyPasteBridge!.onLocalAgentChanged(() => {
      if (!timer) timer = setTimeout(() => { timer = undefined; void load(); }, 250);
    });
    void load();
    const poll = setInterval(() => void load(), 5000);
    return () => { alive = false; off(); clearInterval(poll); if (timer) clearTimeout(timer); };
  }, [w.tenant, w.project, navigationScope]);
  // Synchronous owner fence: an old list reply can never flash a previous owner's repair card.
  const session = navigationScope===nativeMetadataScope ? sessions.find(s => s.id === selected) : undefined;
  const repairMetadata=session?scopedRepairPending(session.repairPending!==undefined?session.repairPending:(session.phase.startsWith("repair_")?{}:undefined),navigationScope,nativeMetadataScope,selected,session.id):undefined;
  const repairBlocked=repairMetadata!==undefined;
  const [references,setReferences]=useState<LocalFileReference[]>([]),[attachmentBusy,setAttachmentBusy]=useState(false);
  const currentSession=useRef(selected);currentSession.current=selected;
  const attachmentGeneration=useRef(0);
  useEffect(()=>{++attachmentGeneration.current;setReferences([]);setAttachmentBusy(false);setPrompt("");return()=>{++attachmentGeneration.current;};},[workspaceKey,selected,navigationScope]);
  async function attachLocal(action:string,paths?:string[]){
    if(!session||repairBlocked||attachmentBusy||pending||session.busy||session.revoked||session.uncertain)return;
    const scope=workspaceKey,id=session.id,revision=attachmentGeneration.current;
    setAttachmentBusy(true);setError("");
    try{const items=await native(action,{id,...(paths?{paths}:{})});
      if(activeWorkspace.current!==scope||currentSession.current!==id||revision!==attachmentGeneration.current)return;
      setReferences(old=>{const next=[...new Map([...old,...items].map(item=>[item.path,item])).values()];return next.slice(0,20);});
    }catch(error){if(revision===attachmentGeneration.current)setError((error as Error).message);}
    finally{if(revision===attachmentGeneration.current)setAttachmentBusy(false);}
  }
  const [panel, setPanel] = useState("chat");
  useEffect(()=>{const remembered=initialLocal.current;setPanel(session?.id&&remembered?.session===session.id&&["chat","results","folders","programs"].includes(remembered.panel)?remembered.panel:requestedTask&&session?"results":"chat");},[session?.id]);
  useEffect(()=>{if(!selected)return;const prior=location.state?.workNavigation198?.local;
   if(prior?.scope===navigationScope&&prior.value?.session===selected&&prior.value?.panel===panel)return;
   navigate(location.pathname+location.search,{replace:true,state:updateNavigation(location.state,navigationScope,"local",{session:selected,panel}),preventScrollReset:true});
  },[selected,panel,navigationScope]);
  const videoTaskIds = [...new Set([session?.task?.task_id, ...(session?.events ?? []).slice().reverse()
    .filter(event => event.kind === "local.company-tool.completed").map(event => event.value.generated_video?.task_id ?? event.value.audio?.task_id)]
    .filter((id): id is string => typeof id === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)))];
  const currentVideoTask = videoTaskIds.includes(videoTask) ? videoTask : videoTaskIds[0];
  useEffect(() => { setVideoTask(""); }, [session?.id, session?.task?.task_id]);
  useEffect(() => { if (session?.permission) setMode(session.permission); }, [session?.id, session?.permission]);
  useEffect(() => {
    const scroller = messages.current;
    if (!scroller) return;
    // A focused control can move out of view after a native window resize;
    // focusing the same element again does not make Chromium reveal it.
    const observer = new ResizeObserver(() => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== scroller && scroller.contains(active))
        active.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [session?.id]);
  const lastStart = session?.events.map(e => e.kind).lastIndexOf("turn/started") ?? -1;
  const stream = session?.busy ? session.events.slice(Math.max(0, lastStart)).filter(e => e.kind === "item/agentMessage/delta").map(e => e.value.delta ?? "").join("") : "";
  const lastMessage = session?.messages.at(-1);
  const finalMessageReady = lastMessage?.role === "assistant" && !!lastMessage.status;
  const startupRecovery = session?.phase === "starting" && [...session.events].reverse().find(e => e.kind === "local.runtime.startup_recovery");
  const artifacts = [...new Map((session?.events ?? []).filter(event => event.kind === "local.company-tool.completed")
    .flatMap(event => event.value.artifacts ?? []).filter(artifact => artifact?.id && artifact?.asset_version_id && Number.isSafeInteger(artifact?.version))
    .map(artifact => [artifact.asset_version_id, artifact] as const)).values()];
  const videos = [...(session?.events ?? []).reduce((found, event) => {
    const video = event.kind === "local.company-tool.completed" && event.value.video;
    if (video?.project_id && video?.render_id) found.set(video.render_id, { ...found.get(video.render_id), ...video });
    return found;
  }, new Map<string, LocalVideoJob>()).values()];
  const workflows = [...(session?.events ?? []).reduce((found, event) => {
    const flow = event.kind === "local.workflow.progress" && event.value;
    if (flow?.run_id && Number.isSafeInteger(flow.cursor) && Number.isSafeInteger(flow.steps)) found.set(flow.run_id, flow);
    return found;
  }, new Map<string, any>()).values()];
  useEffect(() => {
    if (panel !== "chat") return;
    const scroller = messages.current, card = scroller?.querySelector<HTMLElement>(".local-agent-input");
    if (session?.inputs?.length && scroller && card) {
      scroller.scrollTop += card.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      if (!card.contains(document.activeElement)) card.querySelector<HTMLElement>("input,textarea")?.focus({ preventScroll: true });
    } else end.current?.scrollIntoView({ block: "nearest" });
  }, [session?.id, session?.messages.length, session?.inputs?.[0]?.requestId, stream, panel]);
  const act = async (action: string, payload: unknown) => {
    const scope = workspaceKey, key = scope + ":" + (action === "create" ? "create" : (payload as { id: string }).id);
    if (inFlight.current.has(key)) return;
    inFlight.current.add(key); setPendingActions(new Set(inFlight.current)); setError("");
    setActionErrors(current => { const next = { ...current }; delete next[key]; return next; });
    try {
      const result = await native(action, payload);
      if (action === "create" && result?.id && activeWorkspace.current === scope) setSelected(result.id);
      return {ok:true};
    } catch (e) {
      if (activeWorkspace.current === scope) setActionErrors(current => ({ ...current, [key]: (e as Error).message }));
      return {ok:false};
    } finally {
      inFlight.current.delete(key); setPendingActions(new Set(inFlight.current)); await refresh.current();
    }
  };
  const send = (form: FormData) => {
    const amount = Number(budget), micros = Math.round(amount * 1_000_000);
    if (!session || repairBlocked || !prompt.trim() || !Number.isFinite(amount) || micros < 10000 || micros > 10000000000) return;
    try {
      const text = session.role === "video-motion" ? videoGenerationBrief(prompt.trim(), form) : prompt.trim();
      const brief=text+(references.length?"\n\nCustomer-selected local file references (read only within the current granted permissions; references do not grant additional access):\n"+JSON.stringify(references.map(item=>({path:item.path,name:item.name}))) : "");
      if(brief.length>30000)throw new Error("LOCAL_REQUEST_INVALID");
      const id=session.id,scope=workspaceKey;
      void act("send", { id, prompt: brief, budget: micros }).then(result=>{if(result?.ok&&currentSession.current===id&&activeWorkspace.current===scope){setPrompt("");setReferences([]);}});
    } catch (failure) { setError((failure as Error).message); }
  };
  return <div className="local-agent-workspace">
    <header className="local-agent-heading"><div><div className="eyebrow">COPYPASTE · ON YOUR COMPUTER</div>
      <h1>{t("你的本機工作夥伴", "Your local workmate")}</h1><p>{t("從一個目錄、一個想法開始。讓工作在你的電腦上完成。", "Start with a folder and an idea. Get the work done on your computer.")}</p></div>
      <span className="local-agent-chip"><Monitor size={16}/>{t("在此電腦執行", "Runs on this computer")}</span></header>
    <TaskLocalHandoffs sessions={sessions} onOpen={setSelected} onPrepare={async handoff=>{
      const scope=workspaceKey;
      const prepared=await native("handoff.prepare",{tenant:w.tenant,project:w.project,handoff,mode});
      if(activeWorkspace.current===scope&&prepared?.id){await refresh.current();setSelected(prepared.id);}
    }}/>
    <ErrorNotice error={installedMethod.error || pinnedMethod.error}/>
    {installedMethod.data?.solution && pinnedMethod.data && (!methodRole || !roles.includes(methodRole)) && <p role="status" className="notice">{t("此方法所選的角色尚未支援本機工作。請選擇方法內另一個已支援的專業角色，或到 Web 執行；預設雲端助手不會替代本機 Codex。", "This method's selected role is not available for local work. Choose another supported pinned specialist or run it on Web. The cloud default assistant does not replace local Codex.")}</p>}
    {methodInstallation && installedMethod.data?.solution && <section className="local-agent-method" aria-label={t("已選方法", "Selected method")}><BookOpen size={20}/><div><strong>{installedMethod.data.name} · v{installedMethod.data.solution.version}</strong><p>{t("套用方法後，請選取相同角色的本機會話，核對目錄、權限與預算後再發送。", "Apply this method, select a local session with the same role, then review its folder, permissions and budget before sending.")}</p></div><button className="button secondary" disabled={repairBlocked || !roles.includes(methodRole) || pending || (!!session && session.role !== methodRole)} onClick={()=>{
      setRole(methodRole);
      setPrompt(`Read the exact installed method using the company solution_read tool with installation_id ${methodInstallation}. Apply its pinned method only within this task's current local permissions, approved files and budget. Ask me for missing required target inputs or reporting accounts before proceeding; this instruction does not grant local access or external-write approval.\n\nMy request:\n`);
      setMethodQuery({});
    }}>{t("將方法加入本次簡報", "Add method to this brief")}</button></section>}
    {location.state?.workReturn198&&<WorkBackLink/>}
    {missingRequestedTask&&<p className="local-agent-alert" role="status">{t("此工作目前不在這台電腦的會話內，請從所有工作查看交付記錄。","This task is unavailable in the sessions on this computer. Open All tasks to review the delivery record.")}</p>}
    {error && <div role="alert" className="local-agent-alert">{error === "PROJECT_CONFIGURATION_UNAVAILABLE"
      ? t("專案共用指引的資料已不可用。請到「我的專案」檢查指引及資料授權，再繼續工作。", "Shared project guidance is unavailable. Open My projects to review the guidance and access to its sources, then continue your work.")
      : error === "LOCAL_CODEX_STREAM_DISCONNECTED"
        ? t("模型連線在完成前中斷。已保留本機檔案與工作記錄；請先核對本次結果和費用，再決定是否重新執行。", "The model connection ended before completion. Local files and the work record are preserved. Review the result and billing before starting again.")
      : error === "LOCAL_CODEX_TURN_FAILED" || error === "DESKTOP_LOCAL_EXECUTION_FAILED"
        ? t("本機 Agent 未完成這次工作。請在活動記錄查看失敗原因，核對檔案後再繼續。", "The local agent did not complete this task. Review the activity log and local files before continuing.")
      : error === "PROJECT_BUDGET_EXCEEDED"
        ? t("本次預算超過專案上限。請降低工作預算，或請專案管理員更新共用指引中的上限。", "This turn exceeds the project budget limit. Reduce the turn budget or ask a project administrator to update the limit in shared guidance.")
        : error === "LOCAL_DISPATCH_RESUME_REQUIRED"
          ? t("此工作由目錄規則建立。請到「目錄工作」核對原檔、額度和剩餘項目，再確認啟用。", "This task belongs to a folder rule. Open Folder work to review the input, limits and remaining items, then confirm activation.")
        : error === "LOCAL_STARTUP_RECOVERY_PENDING"
          ? t("重連結果尚未確認。請選擇「重試連線」取得原工作記錄，或取消此工作。", "The reconnect result is not confirmed. Choose Retry connection to retrieve the original work record, or cancel this task.")
        : ["LOCAL_STARTUP_OWNER_REVIEW_REQUIRED", "DESKTOP_STARTUP_ADMISSION_EXISTS", "DESKTOP_TURN_ALREADY_ADMITTED"].includes(error)
          ? t("此工作可能已開始執行。請核對本機檔案、工作記錄與費用，再決定下一步。", "This task may already have started. Review local files, the activity log and billing before continuing.")
        : ["DESKTOP_STARTUP_RECOVERY_UNAVAILABLE", "DESKTOP_STARTUP_EPOCH_CHANGED", "DESKTOP_STARTUP_CONTRACT_CHANGED", "LOCAL_STARTUP_ADMISSION_INVALID"].includes(error)
          ? t("無法安全恢復此工作。請核對目前授權與原工作記錄。", "This task could not be safely recovered. Review the current permission and original work record.")
        : error === "LOCAL_PERMISSION_REQUIRED" && !session?.revoked
          ? t("本機權限尚未授予或已過期。請核對並設定本機權限後再開始。", "Local permission is missing or expired. Review and set local permission before starting.")
        : ["LOCAL_SESSION_CLOSED", "LOCAL_PERMISSION_REVOKED", "LOCAL_EXECUTION_CANCELLED"].includes(error) || (error === "LOCAL_PERMISSION_REQUIRED" && session?.revoked)
          ? t("本機工作已停止。請核對目前授權及原工作費用；此工作不會自動重做。", "Local work has stopped. Review the current permission and original billing record. This work will not be replayed automatically.")
        : t("未能完成操作。請檢查工作記錄、目前授權及費用狀態，再決定下一步。", "This action could not be completed. Review the activity log, current permission and billing status before continuing.")}</div>}
    <div className="local-agent-grid"><aside className="local-agent-sessions" tabIndex={0} aria-label={t("本機工作目錄與會話", "Local workspaces and sessions")}>
      <ProjectConfigurationSummary compact />
      <label>{t("專業角色", "Specialist")}<select aria-label={t("本機角色", "Local specialist")} disabled={repairBlocked} value={role} onChange={e => setRole(e.target.value)}>
        {roles.map(key => <option key={key} value={key}>{roleNames[key] ? t(...roleNames[key]) : key}</option>)}</select></label>
      <button className="button primary" disabled={repairBlocked || creating || !roles.includes(role)} onClick={() => void act("create", { tenant: w.tenant, project: w.project, role })}><Plus size={16}/>{t("選擇目錄開始", "Choose folder to start")}</button>
      <p className="muted">{t("檔案與終端在此電腦處理；圖片、影片與專案工具使用公司服務。", "Files and terminal run on this computer; image, video and project tools use company services.")}</p>
      <nav aria-label={t("本機會話", "Local sessions")}>{sessions.map(s => <button key={s.id} title={s.workspace} aria-pressed={s.id === selected} className={s.id === selected ? "selected" : ""} onClick={() => {taskRequest.current="";setMissingRequestedTask(false);const q=new URLSearchParams(methodQuery);q.delete("native_task");q.delete("native_session");setMethodQuery(q,{replace:true});setSelected(s.id);setError("");}}>
        <FolderOpen size={16}/><span>{s.workspace.split(/[\\/]/).filter(Boolean).at(-1)}<small>{s.specialist ? s.specialist.name + " · v" + s.specialist.version : roleNames[s.role] ? t(...roleNames[s.role]) : s.role}{s.revoked ? t(" · 已撤權", " · Revoked") : ""}</small></span></button>)}</nav>
    </aside><section className="local-agent-conversation" aria-label={t("本機工作對話", "Local work conversation")}>
      {session ? <><div className="local-agent-toolbar"><div className="local-agent-folder"><FolderOpen size={17}/><span title={session.workspace}>{session.workspace}</span></div>
        <div className="local-agent-permission"><ShieldCheck size={16}/><select aria-label={t("本機權限", "Local permission")} value={mode} onChange={e => setMode(e.target.value as Permission)} disabled={repairBlocked || !!session.team || session.busy || session.revoked || pending}>
          <option value="read-only">{t("唯讀", "Read only")}</option><option value="workspace-write">{t("目錄內讀寫", "Workspace write")}</option><option value="full-access">{t("完整本機權限", "Full local access")}</option></select>
          <button className="button" disabled={repairBlocked || !!session.team || pending || session.busy || session.revoked} onClick={() => void act("permission", { id: session.id, mode })}>{t("設定授權", "Set permission")}</button>
          <button className="icon-button" aria-label={t("撤銷本機權限", "Revoke local permission")} disabled={session.revoked} onClick={() => void native("revoke", { id: session.id }).then(() => refresh.current()).catch(e => setError(e.message))}><X size={17}/></button></div></div>
        <div className="local-agent-navigation"><nav className="local-agent-tabs" aria-label={t("本機工作檢視", "Local work views")}><button aria-label={t("對話", "Conversation")} aria-pressed={panel === "chat"} onClick={() => setPanel("chat")}>{t("對話", "Conversation")}{!!session.inputs?.length && <span className="local-agent-question-count" aria-hidden="true">{session.inputs.length}</span>}</button><button aria-pressed={panel === "results"} onClick={()=>setPanel("results")}><Files size={14}/>{t("成果與檔案","Results and files")}</button><button aria-pressed={panel === "folders"} disabled={!!session.team || !!session.handoff} onClick={() => setPanel("folders")}><FolderOpen size={14}/>{t("目錄工作", "Folder work")}</button><button aria-pressed={panel === "programs"} disabled={!!session.handoff} onClick={() => setPanel("programs")}><Terminal size={14}/>{t("本機程式", "Local programs")}</button></nav>
          <div className="local-agent-safety">{session.permission ? <>{t("已授權：", "Granted: ")}{t(...({ "read-only": ["唯讀", "Read only"], "workspace-write": ["目錄內讀寫", "Workspace write"], "full-access": ["完整本機權限", "Full local access"] } as Record<Permission, [string, string]>)[session.permission])}</> : t("尚未授權", "Not granted")}
            <span className="local-agent-service">{t("模型服務經公司伺服器", "Model service via company server")}</span></div></div>
        {(panel === "chat" || panel === "results") && <NativeOutcomePanel key={navigationScope+":"+selected} scopeKey={navigationScope+":"+selected} t={t} metadata={scopedNativeOutcomes(session.nativeOutcomes,navigationScope,nativeMetadataScope,selected,session.id)}/>}
        {repairBlocked && <LocalRepairCard metadata={repairMetadata} scopeKey={navigationScope+":"+selected} sessionId={session.id} t={t} busy={session.busy} revoked={session.revoked} permission={!!session.permission} uncertain={session.uncertain} receiptPending={session.receiptPending} taskId={session.task?.task_id??""} pending={pending} needsReview={session.error==="LOCAL_REPAIR_RECONCILIATION_REQUIRED"}
          onCorrect={async payload=>{const scope=navigationScope,id=session.id;if(!repairScopeMatches(activeOwner.current,scope,currentSession.current,id))throw Error("LOCAL_ACCOUNT_CHANGED");try{await native("correct",payload);}finally{if(repairScopeMatches(activeOwner.current,scope,currentSession.current,id))await refresh.current();}}}
          onStop={async()=>{const scope=navigationScope,id=session.id;if(!repairScopeMatches(activeOwner.current,scope,currentSession.current,id))throw Error("LOCAL_ACCOUNT_CHANGED");try{await native("stop",{id});}finally{if(repairScopeMatches(activeOwner.current,scope,currentSession.current,id))await refresh.current();}}} onReview={()=>setPanel("results")}/>}
        <div className="local-agent-chat" hidden={panel !== "chat"}><div ref={messages} className="local-agent-messages" tabIndex={0} role="log" aria-label={t("本機工作記錄", "Local work history")} aria-live="polite">
          <ProjectConfigurationSummary taskId={session.task?.task_id} compact />{session.messages.length === 0 && <div className="local-agent-empty"><Terminal size={30}/><h2>{t("把想法變成檔案", "Turn an idea into files")}</h2><p>{t("先設定本機權限，再描述你想完成的工作。完整本機權限需要你在系統對話框中確認。", "Set local permission, then describe the work. Full local access requires your confirmation in a native dialog.")}</p></div>}
          {session.messages.length===0&&<details className="local-role-guide"><summary>{t("角色交付與示例","Specialist deliverables and example")}</summary><WorkRoleGuide role={session.role} disabled={repairBlocked||pending||session.busy||session.revoked} onExample={setPrompt} onExplore={()=>setError("")}/></details>}
          {session.messages.map((m, i) => <article key={i} className={`local-agent-message ${m.role}`}><small>{m.role === "user" ? t("你", "You") : "COPYPASTE"}{m.status ? " · " + m.status : ""}</small><p>{m.text || t("本次未返回文字。請檢查工作記錄。", "No text was returned. Review the activity log.")}</p></article>)}
          {session.busy && !finalMessageReady && <article className="local-agent-message assistant"><small>COPYPASTE · {startupRecovery ? t("正在重連", "Reconnecting") : session.inputs?.length ? t("等待你的回答", "Waiting for your answer") : t("執行中", "Working")}</small><p>{startupRecovery ? t("本機連線中斷，正在嘗試恢復。仍使用原工作與預算，最多恢復一次。", "The local connection was interrupted. Reconnecting with the original task and budget, at most once.") : stream || (session.inputs?.length ? t("回答以下問題後，工作便可繼續。", "Answer below to continue the work.") : t("正在處理本機工作…", "Working on your computer…"))}</p></article>}
          {session.busy && finalMessageReady && <p className="muted" role="status">{t("正在同步工作與費用記錄…", "Updating task and billing records…")}</p>}
          {videos.length > 0 && <LocalVideoJobs key={session.id} jobs={videos}/>}
          {session.role === "video-motion" && currentVideoTask && <>
            {videoTaskIds.length > 1 && <label className="local-agent-video-history">{t("影音工作記錄", "Media task history")}<select value={currentVideoTask} onChange={e => setVideoTask(e.target.value)}>
              {videoTaskIds.map((id, index) => <option key={id} value={id}>{index === 0 ? t("目前工作", "Current task") : t("較早工作", "Earlier task")} · {id.slice(0, 8)}</option>)}
            </select></label>}
            <GeneratedVideos key={w.base + currentVideoTask} base={w.base} taskId={currentVideoTask} />
            <AudioProductions key={"audio:" + w.base + currentVideoTask} base={w.base} taskId={currentVideoTask} />
          </>}
          {workflows.map(flow => <article className="local-agent-message assistant local-workflow-progress" key={flow.run_id}
            aria-label={t("本機流程進度", "Local workflow progress")}>
            <small>{t("本機流程", "Local workflow")} · v{flow.version}</small>
            <strong>{["running", "awaiting_approval"].includes(flow.state) && (!session.busy || session.revoked) ? t("本機已停止，等待核對", "Local execution stopped; review pending")
              : flow.state === "succeeded" ? t("流程已完成", "Workflow completed") : flow.state === "failed" ? t("流程未完成", "Workflow incomplete")
              : flow.state === "cancelled" ? t("流程已停止", "Workflow stopped") : !flow.authorized ? t("等待費用確認", "Awaiting fee confirmation")
              : flow.state === "awaiting_approval" ? t("等待審批", "Awaiting approval") : t("本機執行中", "Running locally")}</strong>
            <p>{t("已完成步驟", "Completed steps")} {flow.cursor} / {flow.steps} · {t("已完成步驟費用", "Completed-step usage")} <Money value={flow.charged_micros ?? "0"}/></p>
            <small>{t("顧問對話及未完成步驟的費用，請到用量記錄查看。", "See usage records for this conversation and any unfinished steps.")}</small>
            {flow.error_code && <p role="status">{flow.error_code}</p>}
          </article>)}
        {!session.handoff && session.task && ["succeeded", "failed", "cancelled"].includes(session.task.status) && <details className="local-agent-activity"><summary>{t("審閱本次交付", "Review this delivery")}</summary><DeliveryQuality key={w.base + session.task.task_id} base={w.base} taskId={session.task.task_id} nativeRevision={async (selection, instructions, budget, requestId) => {
          if (activeWorkspace.current !== workspaceKey) throw new Error(t("工作區已變更，請重新選擇成果。", "The workspace changed. Select the delivery again."));
          try { return await native("revision", { id: session.id, requestId, prompt: instructions, budget, selection }); }
          finally { await refresh.current(); }
        }}/></details>}
          {session.inputs?.map(input => <LocalInputCard key={input.requestId} input={input} sessionId={session.id} onDone={() => refresh.current()} onStop={() => void native("stop", { id: session.id }).then(() => refresh.current()).catch(e => setError(e.message))}/>)}<div ref={end}/></div>
        {artifacts.length > 0 && <div className="local-agent-artifacts" tabIndex={0} role="region" aria-label={t("專案成果", "Project artifacts")}><span>{t("專案成果", "Project artifacts")}</span>{artifacts.map(artifact => <button className="button" key={artifact.asset_version_id}
          onClick={() => void download(`${w.base}/assets/${artifact.id}/download?version=${artifact.version}`, artifact.name, w.tenant).catch(e => setError(e.message))}><Download size={14}/><span>{artifact.name} · v{artifact.version}</span></button>)}</div>}
        {session.events.length > 0 && <details className="local-agent-activity"><summary><Terminal size={14}/>{t("本機與公司工具記錄", "Local and company tool activity")}</summary><pre>{session.events.slice(-40).filter(e => !e.kind.includes("agentMessage/delta")).map(e => `${e.kind}\n${JSON.stringify(e.value, null, 2)}`).join("\n\n")}</pre></details>}
        {session.receiptPending && !session.busy && <div role="status" className="local-agent-alert">{t("本機工作已停止，已儲存的結果與費用記錄等待同步。恢復連線後可同步回執，無需重新授予本機權限。", "Local work has stopped. Saved results and billing records are awaiting synchronization. Reconnect to sync receipts without granting local access again.")}</div>}
        {session.uncertain && <div role="status" className="local-agent-alert">{t("上次本機操作的結果需要核對，系統不會重新執行。請檢查本機檔案與費用記錄。", "The last local outcome needs review and will not be replayed. Check local files and the billing record.")}</div>}
         {session.handoff && <section className="local-handoff-review" aria-label={t("核對本機準備步驟", "Review local preparation")}>
           <strong>{session.handoff.sourceTitle}</strong><p>{t("此步驟為原雲端工作準備檔案；交回前由你選擇及上傳。", "This step prepares files for the original cloud task. You choose and upload the files before returning them.")}</p>
           <p>{t("本機步驟費用上限：", "Local-step budget: ")}<Money value={session.handoff.budget}/></p>
           {!session.task && !session.retryable && <button className="button primary" disabled={pending || session.busy || !session.permission || session.revoked || session.uncertain} onClick={() => void act("handoff.start", {id:session.id,definitionHash:session.handoff!.definitionHash})}>{t("確認費用並開始本機步驟", "Confirm fees and start local step")}</button>}
           {session.busy && <button className="button" onClick={() => void act("stop",{id:session.id})}>{t("停止本機步驟", "Stop local step")}</button>}
           {session.retryable && !session.busy && <button className="button" disabled={pending} onClick={() => void act("retry",{id:session.id})}>{session.phase === "settling" ? t("同步執行結果", "Sync result") : t("重試原工作連線", "Retry original connection")}</button>}
           {session.task?.status === "succeeded" && <p role="status">{t("本機完成資訊已回報。請在上方請求中選擇「選擇交回檔案」，審閱檔案並繼續原工作。", "Local completion has been reported. Choose Files to return in the request above, review the files, then continue the original task.")}</p>}
         </section>}
        {session.team && <div className="local-agent-alert" role="status">{t("此會話按已批准的團隊分工執行。新增工作請回到團隊審閱；你可在此回答問題或停止整個團隊。", "This session follows its approved team assignment. Review new work in Teams; answer questions here or stop the whole team.")} <Link to="/app/teams">{t("返回本機團隊","Back to local teams")}</Link></div>}
        {!session.team && !session.handoff && <form className="local-agent-composer" onDragOver={e=>{if(e.dataTransfer.types.includes("Files"))e.preventDefault();}} onDrop={e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();const paths=[...e.dataTransfer.files].map(file=>window.copyPasteBridge!.localFilePath(file)).filter(Boolean);void attachLocal("attachment.references",paths);}} onSubmit={e => { e.preventDefault(); send(new FormData(e.currentTarget)); }}><textarea aria-label={t("本機工作要求", "Local task")} placeholder={t("描述你想完成的工作…", "What would you like to get done?")} maxLength={30000} value={prompt} onChange={e => setPrompt(e.target.value)} onPaste={e=>{if([...e.clipboardData.items].some(item=>item.kind==="file"&&item.type.startsWith("image/"))){e.preventDefault();void attachLocal("attachment.paste-image");}}} disabled={repairBlocked || session.revoked || session.uncertain || session.busy || pending||attachmentBusy}/>
          {!!references.length&&<ul className="local-input-references" aria-label={t("本次本機附件","Local references for this turn")}>{references.map(file=><li key={file.path}><span title={file.path}>{file.name}</span><button type="button" disabled={repairBlocked||pending||session.busy} aria-label={t("移除 ","Remove ")+file.name} onClick={()=>setReferences(old=>old.filter(item=>item.path!==file.path))}><X size={14}/></button></li>)}</ul>}
          <div className="local-input-tools"><button type="button" className="button" disabled={repairBlocked||pending||session.busy||session.revoked||session.uncertain||attachmentBusy||!session.permission} onClick={()=>void attachLocal("attachment.choose")}><Paperclip size={14}/>{t("本機附件","Local references")}</button><button type="button" className="button" disabled={repairBlocked||pending||session.busy||session.revoked||session.uncertain||attachmentBusy||!session.permission||session.permission==="read-only"} onClick={()=>void attachLocal("attachment.paste-image")}><ClipboardPaste size={14}/>{t("貼上圖片","Paste image")}</button><small>{attachmentBusy?t("正在準備附件…","Preparing references…"):t("可拖入檔案；原檔留在本機。貼圖副本存於工作目錄。","Drop files; originals remain local. Pasted images save a copy in the workspace.")}</small></div>
          {session.role === "video-motion" && <VideoBriefFields compact disabled={repairBlocked || session.revoked || session.uncertain || session.busy || pending} />}
          <div><label>{t("本次預算上限 HK$", "Turn budget HK$")}<input type="number" disabled={repairBlocked} aria-label="Turn budget HK$" min="0.01" max="10000" step="0.01" value={budget} onChange={e => setBudget(e.target.value)}/></label>
            {session.busy ? <button type="button" className="button" onClick={() => void native("stop", { id: session.id }).then(() => refresh.current()).catch(e => setError(e.message))}><Square size={14}/>{t("停止", "Stop")}</button>
              : session.retryable && !repairBlocked ? <><button type="button" className="button" disabled={pending} onClick={() => void act("retry", { id: session.id })}>{session.receiptPending ? t("同步已儲存的回執", "Sync saved receipts") : session.phase === "settling" ? t("同步執行結果", "Sync result") : t("重試連線", "Retry connection")}</button>{session.phase !== "settling" && <button type="button" className="button" disabled={pending} onClick={() => void act("stop", { id: session.id })}>{t("取消待處理工作", "Cancel pending work")}</button>}</>
                : <button className="button primary" type="submit" disabled={repairBlocked || pending || attachmentBusy||!session.permission || session.revoked || session.uncertain || !prompt.trim()}><ArrowUp size={18}/>{t("開始工作", "Start work")}</button>}</div></form>}
        {session.task && <div className="local-agent-receipt"><span>{t("公司費用記錄", "Company billing record")} · {session.task.status}</span><span>{t("已結算", "Charged")} <Money value={session.task.charged_micros}/> · {t("已觀測", "Observed")} <Money value={session.task.accrued_micros}/></span></div>}
        </div>{panel === "results"&&<div className="local-agent-results"><TaskWorkbench taskId={session.task?.task_id} native={session.task?{changes:<NativeExecutionView sessionId={session.id} taskId={session.task.task_id} events={session.events} view="changes"/>,terminal:<NativeExecutionView sessionId={session.id} taskId={session.task.task_id} events={session.events} view="terminal"/>,browser:<NativeExecutionView sessionId={session.id} taskId={session.task.task_id} events={session.events} view="browser"/>}:undefined} review={session.task?<DeliveryQuality key={w.base+session.task.task_id} base={w.base} taskId={session.task.task_id} nativeRevision={async(selection,instructions,budget,requestId)=>{if(activeWorkspace.current!==workspaceKey)throw new Error("LOCAL_ACCOUNT_CHANGED");try{return await native("revision",{id:session.id,requestId,prompt:instructions,budget,selection});}finally{await refresh.current();}}}/>:null}/></div>}{panel === "folders" && <LocalFolderSchedules key={session.id} sessionId={session.id} writable={!session.revoked && ["workspace-write", "full-access"].includes(session.permission ?? "")} pendingQuestions={session.inputs?.length ?? 0} onAnswer={() => setPanel("chat")}/>}
        {panel === "programs" && <LocalPrograms key={session.id} sessionId={session.id} fullAccess={!session.revoked && session.permission === "full-access"}/>}
      </> : <div className="local-agent-empty"><FolderOpen size={36}/><h2>{t("選擇你的工作目錄", "Choose your workspace")}</h2><p>{t("本機會話保存在此電腦，並與你的帳戶和企業專案綁定。", "Local sessions stay on this computer and belong to your account and company project.")}</p></div>}
    </section></div>
  </div>;
}
