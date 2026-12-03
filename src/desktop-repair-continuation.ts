import type { FastifyInstance, FastifyRequest } from "fastify";
import type { Database, Tx } from "./db.js";
import type { Principal } from "./auth.js";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireUser } from "./auth.js";
import { key } from "./access.js";
import { canonical, hash, Problem, seal, token, uuid } from "./lib.js";
import { desktopSessionBinding, desktopStartupProtocol } from "./desktop-startup-recovery.js";
import { taskProviderBudgetReceipt } from "./provider-budgets.js";
import { event } from "./tasks.js";
import { assertDesktopRepairScope } from "./desktop-repair-scope.js";

/** Main-process attestation, not model prose and not an OS permission grant. */
export const desktopRepairProtocol = "desktop-repair-continuation-v1" as const;
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const nativeId = z.string().regex(/^[A-Za-z0-9_.:-]{1,200}$/);
export const desktopRepairGrant = z.object({id:nativeId,revision:z.number().int().positive().safe(),mode:z.enum(["read-only","workspace-write","full-access"])}).strict();
export const desktopRepairFailure = z.object({
  ref:sha,tool:nativeId,kind:z.enum(["browser","program","company","command","file"]),
  code:z.string().regex(/^[A-Z][A-Z0-9_]{2,79}$/),state:z.literal("failed"),
  effect:z.literal("not_performed"),repairable:z.literal(true),partial:z.literal(false),
}).strict();
const failures=z.array(desktopRepairFailure).min(1).max(1024).refine(rows=>new Set(rows.map(r=>r.ref)).size===rows.length,"Duplicate failure reference");
export const desktopRepairCheckpointBody=desktopSessionBinding.extend({
  protocol:z.literal(desktopRepairProtocol),startup_fencing_token:uuid,contract_sha256:sha,
  thread_id:nativeId,turn_id:nativeId,native_status:z.literal("completed"),ledger_sha256:sha,grant:desktopRepairGrant,failures,
}).strict();
export const desktopRepairContinuationBody=desktopSessionBinding.extend({protocol:z.literal(desktopRepairProtocol),checkpoint_id:uuid,
  expected_revision:z.number().int().positive().safe(),correction:z.string().trim().min(1).max(8000),grant:desktopRepairGrant}).strict();
export const desktopRepairTurnBody=desktopSessionBinding.extend({protocol:z.literal(desktopRepairProtocol),checkpoint_id:uuid,
  expected_revision:z.number().int().positive().safe(),startup_fencing_token:uuid,contract_sha256:sha}).strict();
export type DesktopRepairCheckpointBody=z.infer<typeof desktopRepairCheckpointBody>;
export type DesktopRepairContinuationBody=z.infer<typeof desktopRepairContinuationBody>;
export type DesktopRepairTurnBody=z.infer<typeof desktopRepairTurnBody>;
export interface DesktopPublicRepair {
  protocol:typeof desktopRepairProtocol;id:string;state:"suspending"|"waiting"|"preparing"|"turn_admitted"|"closed";
  revision:number;task_id:string;thread_id:string;turn_id:string;ledger_sha256:string;
  failures:z.infer<typeof desktopRepairFailure>[];grant:z.infer<typeof desktopRepairGrant>;
  deadline_at:string;remaining_budget_micros:string;
  source_startup_attempt:1|2;source_startup_recovery_sha256:string|null;
  workflow_source:{run_id:string;root_task_id:string;cursor:number;run_revision:number;definition_sha256:string;input_hash:string|null;source_sha256:string}|null;
  team_source:{group_id:string;run_id:string;coordinator_task_id:string;task_id:string;step_key:string;definition_sha256:string;version:number;source_sha256:string}|null;
}
const unavailable=(code="DESKTOP_REPAIR_UNAVAILABLE")=>new Problem(409,code,"This original local task cannot continue. End or reconcile it on its owning desktop.");
const time=(v:unknown)=>v?new Date(v as string).getTime():0;
/** Safe projection: never return correction, request keys, fences or credentials. */
export function desktopPublicRepair(row:any):DesktopPublicRepair|undefined {
  if(!row)return undefined;
  return {protocol:desktopRepairProtocol,id:row.id,state:row.state,revision:row.revision,task_id:row.task_id,
    thread_id:row.thread_id,turn_id:row.turn_id,ledger_sha256:row.ledger_sha256,failures:row.failures,grant:row.grant,
    source_startup_attempt:row.source_startup_attempt,source_startup_recovery_sha256:row.source_startup_recovery_sha256,
    workflow_source:row.workflow_source ?? null,team_source:row.team_source ?? null,
    deadline_at:new Date(row.deadline_at).toISOString(),remaining_budget_micros:String(Math.max(0,Number(row.original_budget_micros)-Number(row.known_charge_micros)))};
}
export async function desktopRepairRecord(tx:Tx,taskId:string,lock=false){
  return(await tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1"+(lock?" FOR UPDATE":""),[taskId])).rows[0];
}
/** All inference/company admission AND their revalidation use this extra guard. */
export function assertDesktopRepairAuthority(d:any){
  if(d.repair_state&&d.repair_state!=="none"&&d.repair_state!=="turn_admitted")throw unavailable("DESKTOP_REPAIR_TURN_NOT_ADMITTED");
}
export function assertDesktopRepairLive(d:any,t:any,waiting=false){
  if(t.cancel_requested||t.content_state!=="active"||t.execution_location!=="desktop"||t.status!==(waiting?"needs_input":"running")
    ||time(t.lease_until)<=Date.now()||time(d.credential_expires_at)<=Date.now()||time(d.startup_deadline_at)<=Date.now())throw unavailable("DESKTOP_REPAIR_OWNER_EXPIRED");
}
/** Authoritative cumulative receipt plus independent in-flight accounting views. */
export async function desktopRepairKnownIdle(tx:Tx,t:any){
  const cost=await taskProviderBudgetReceipt(tx,t.id);
  const pending=(await tx.query("SELECT EXISTS(SELECT 1 FROM current_ai_provider_requests WHERE task_id=$1 AND (capacity_held OR state IN ('admitted','dispatched') OR (state='unknown' AND cost_state='unknown'))) OR EXISTS(SELECT 1 FROM current_audio_accounting_requests WHERE task_id=$1 AND capacity_held) OR EXISTS(SELECT 1 FROM tool_operations WHERE task_id=$1 AND state IN ('prepared','accepted','reconciling')) OR EXISTS(SELECT 1 FROM ai_video_jobs WHERE task_id=$1 AND (NOT usage_known OR state NOT IN ('completed','failed','cancelled'))) OR EXISTS(SELECT 1 FROM ai_audio_jobs WHERE task_id=$1 AND NOT usage_known) OR EXISTS(SELECT 1 FROM device_commands WHERE task_id=$1 AND state IN ('pending','claimed')) AS pending",[t.id])).rows[0].pending;
  const hold=(await tx.query("SELECT * FROM reservations WHERE task_id=$1 FOR UPDATE",[t.id])).rows[0];
  if(cost.uncertain||cost.violation||pending||!hold||hold.status!=="reserved"||hold.tenant_id!==t.tenant_id
    ||Number(hold.amount_micros)!==Number(t.budget_micros)||cost.knownChargeMicros>=Number(t.budget_micros))throw unavailable("DESKTOP_REPAIR_USAGE_UNSAFE");
  return cost;
}
function bound(d:any,b:z.infer<typeof desktopSessionBinding>){
  if(d.device_id!==b.device_id||d.local_session_id!==b.local_session_id||d.workspace_hash!==b.workspace_hash||d.runtime_sha256!==b.runtime_sha256)throw unavailable("DESKTOP_SESSION_BINDING_CHANGED");
}
export function assertDesktopRepairStandalone(t:any){
  if(t.parent_id||t.conversation_id||t.cloud_workflow_run_id||t.agent_group_run_id||t.workflow_run_id||t.schedule_id||t.cloud_schedule_id||t.agent_group_node_key
    ||Object.keys(t.input_context??{}).some(k=>/workflow|group|team|geo|solution|handoff|schedule|revision/.test(k)))throw unavailable("DESKTOP_REPAIR_SCOPE_UNSUPPORTED");
}
export async function closeDesktopRepair(tx:Tx,taskId:string){
  await tx.query("UPDATE desktop_repair_continuations SET state='closed',revision=revision+1,closed_at=clock_timestamp() WHERE task_id=$1 AND state<>'closed'",[taskId]);
  await tx.query("UPDATE desktop_executions SET repair_state='closed' WHERE task_id=$1 AND repair_state NOT IN ('none','closed')",[taskId]);
}
interface RepairHooks {
  base:string;
  own(tx:Tx,request:FastifyRequest,write?:boolean,lock?:boolean):Promise<{d:any;t:any}>;
  authorize(tx:Tx,d:any,t:any,active?:boolean):Promise<unknown>;
  receipt(tx:Tx,actor:Principal,d:any,t:any):Promise<any>;
  close(taskId:string):Promise<void>;
  capacity(tx:Tx,t:any,nonce:string):Promise<void>;
}
export function registerDesktopRepairContinuation(app:FastifyInstance,db:Database,hooks:RepairHooks){
  const params=z.object({tenant:uuid,project:uuid,execution:uuid});
  const scoped=<T>(request:FastifyRequest,f:(tx:Tx)=>Promise<T>)=>db.tx(f,params.parse(request.params).tenant,true,request.principal.id);
  async function receipt(tx:Tx,request:FastifyRequest,d:any,t:any,row:any){
    return {...await hooks.receipt(tx,request.principal,d,t),repair:{...desktopPublicRepair(row)!,continuation_key:row.continuation_key}};
  }
  app.get(hooks.base+"/:execution/repair",{preHandler:requireUser(db)},async request=>scoped(request,async tx=>{
    const {t}=await hooks.own(tx,request);return {repair:desktopPublicRepair(await desktopRepairRecord(tx,t.id))??null};
  }));
  app.post(hooks.base+"/:execution/repair-checkpoint",{preHandler:requireUser(db),bodyLimit:420_000},async request=>{
    const body=desktopRepairCheckpointBody.parse(request.body),requestKey=hash(key(request)),digest=hash(canonical(body));
    const result=await scoped(request,async tx=>{
      const {d,t}=await hooks.own(tx,request,true,true);bound(d,body);await assertDesktopRepairScope(tx,t,d);
      const prior=await desktopRepairRecord(tx,t.id,true);
      if(prior){
        if(prior.checkpoint_key_hash!==requestKey||prior.checkpoint_sha256!==digest)throw unavailable("DESKTOP_REPAIR_CHECKPOINT_CONFLICT");
        if(prior.state==="closed")throw unavailable();
        return {taskId:t.id,done:prior.state!=="suspending",repair:desktopPublicRepair(prior)};
      }
      await hooks.authorize(tx,d,t);await assertDesktopRepairScope(tx,t,d);assertDesktopRepairLive(d,t);
      if(d.repair_protocol!==desktopRepairProtocol||d.repair_state!=="none"||d.state!=="running"||d.startup_protocol!==desktopStartupProtocol
        ||![1,2].includes(d.startup_attempt)||d.startup_state!=="turn_admitted"||d.startup_contract_sha256!==body.contract_sha256
        ||t.fencing_token!==body.startup_fencing_token||d.client_report)throw unavailable("DESKTOP_REPAIR_PROOF_INVALID");
      const recoveryDigest = d.startup_attempt === 2
        ? (await tx.query("SELECT desktop_repair_recovery_digest_223($1,$2) AS digest", [t.id,t.fencing_token])).rows[0]?.digest : null;
      if (d.startup_attempt === 2 && !recoveryDigest) throw unavailable("DESKTOP_REPAIR_PROOF_INVALID");
      const workflowSource = t.desktop_workflow_run_id
        ? (await tx.query("SELECT desktop_repair_workflow_source_224($1) AS source", [t.id])).rows[0]?.source : null;
      if (t.desktop_workflow_run_id && !workflowSource) throw unavailable("DESKTOP_REPAIR_PROOF_INVALID");
      const teamSource = t.agent_group_run_id
        ? (await tx.query("SELECT desktop_repair_team_source_226($1) AS source", [t.id])).rows[0]?.source : null;
      if (t.agent_group_run_id && (!teamSource || d.startup_attempt !== 1 || workflowSource)) throw unavailable("DESKTOP_REPAIR_PROOF_INVALID");
      // Invalidate the original inference credential durably BEFORE closing calls.
      // An undisclosed token preserves the original expiry for owner heartbeats.
      const fenceSecret=token();
      await tx.query("UPDATE desktop_executions SET state='repair_suspending',repair_state='suspending',credential_cipher=$2,credential_hash=$3 WHERE task_id=$1",[t.id,seal(db.config.MASTER_KEY!,fenceSecret),hash(fenceSecret)]);
      await tx.query(`INSERT INTO desktop_repair_continuations(id,task_id,tenant_id,project_id,actor_id,native_family_id,device_id,local_session_id,workspace_hash,runtime_sha256,source_fencing_token,attempt,contract_sha256,thread_id,turn_id,ledger_sha256,"grant",failures,deadline_at,original_budget_micros,checkpoint_key_hash,checkpoint_sha256,state,revision,known_charge_micros,source_startup_attempt,source_startup_recovery_sha256,workflow_source,team_source) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,'suspending',0,0,$23,$24,$25,$26)`,
        [randomUUID(),t.id,t.tenant_id,t.project_id,t.created_by,d.native_family_id,d.device_id,d.local_session_id,d.workspace_hash,d.runtime_sha256,
         t.fencing_token,t.attempt,body.contract_sha256,body.thread_id,body.turn_id,body.ledger_sha256,body.grant,JSON.stringify(body.failures),
         new Date(Math.min(time(d.startup_deadline_at),time(d.credential_expires_at))),t.budget_micros,requestKey,digest,d.startup_attempt,recoveryDigest,workflowSource,teamSource]);
      return {taskId:t.id,done:false,repair:undefined};
    });
    if(result.done)return {repair:result.repair};
    try{
      await hooks.close(result.taskId);
      return await scoped(request,async tx=>{
        const {d,t}=await hooks.own(tx,request,true,true);bound(d,body);await assertDesktopRepairScope(tx,t,d);
        const row=await desktopRepairRecord(tx,t.id,true);
        if(!row||row.checkpoint_key_hash!==requestKey||row.checkpoint_sha256!==digest)throw unavailable();
        if(row.state!=="suspending"){if(row.state==="closed")throw unavailable();return {repair:desktopPublicRepair(row)};}
        await hooks.authorize(tx,d,t,false);assertDesktopRepairLive(d,t);
        if(d.state!=="repair_suspending"||t.fencing_token!==row.source_fencing_token)throw unavailable();
        const cost=await desktopRepairKnownIdle(tx,t);
        await tx.query("UPDATE desktop_repair_continuations SET state='waiting',revision=1,known_charge_micros=$2,ready_at=clock_timestamp() WHERE task_id=$1",[t.id,cost.knownChargeMicros]);
        await tx.query("UPDATE tasks SET status='needs_input',runtime_thread=$2,runtime_turn=$3,input_tokens=$4,output_tokens=$5,accrued_micros=$6,capacity_wait_reason=NULL,version=version+1,updated_at=now() WHERE id=$1",[t.id,row.thread_id,row.turn_id,cost.inputTokens,cost.outputTokens,cost.knownChargeMicros]);
        await tx.query("UPDATE desktop_executions SET state='repair_pending',repair_state='waiting' WHERE task_id=$1",[t.id]);
        await event(tx,t.tenant_id,t.id,"desktop.repair.waiting",{checkpoint_id:row.id,same_task_and_reservation:true});
        return {repair:desktopPublicRepair(await desktopRepairRecord(tx,t.id))};
      });
    }catch(error){
      // Never roll back into a usable original credential after an uncertain close.
      await scoped(request,async tx=>{const {d,t}=await hooks.own(tx,request,false,true);if(d.repair_state==="suspending"){
        await closeDesktopRepair(tx,t.id);await tx.query("UPDATE desktop_executions SET state='stopping' WHERE task_id=$1",[t.id]);
      }}).catch(()=>{});throw error;
    }
  });
  app.post(hooks.base+"/:execution/repair-continuation",{preHandler:requireUser(db),bodyLimit:40_000},async request=>{
    const body=desktopRepairContinuationBody.parse(request.body),requestKey=hash(key(request)),digest=hash(canonical(body));
    return scoped(request,async tx=>{
      let {d,t}=await hooks.own(tx,request,true,true);bound(d,body);await assertDesktopRepairScope(tx,t,d);
      let row=await desktopRepairRecord(tx,t.id,true);
      if(!row||row.id!==body.checkpoint_id||canonical(row.grant)!==canonical(body.grant))throw unavailable("DESKTOP_REPAIR_BINDING_CHANGED");
      await hooks.authorize(tx,d,t,false);await assertDesktopRepairScope(tx,t,d);
      if(row.continuation_key_hash){
        if(row.continuation_key_hash!==requestKey||row.continuation_sha256!==digest||!["preparing","turn_admitted"].includes(row.state))throw unavailable("DESKTOP_REPAIR_ALREADY_USED");
        assertDesktopRepairLive(d,t);return receipt(tx,request,d,t,row);
      }
      assertDesktopRepairLive(d,t,true);
      if(row.state!=="waiting"||row.revision!==body.expected_revision||d.state!=="repair_pending"||d.repair_state!=="waiting"
        ||row.source_fencing_token!==t.fencing_token||row.contract_sha256!==d.startup_contract_sha256)throw unavailable("DESKTOP_REPAIR_REVISION_CHANGED");
      const cost=await desktopRepairKnownIdle(tx,t),nextFence=randomUUID(),continuationKey=randomUUID();
      // Persist the one permit before rotating epoch; no new reserve/attempt/deadline.
      await tx.query("UPDATE desktop_repair_continuations SET state='preparing',revision=2,continuation_key_hash=$2,continuation_sha256=$3,correction=$4,continuation_key=$5,target_fencing_token=$6,known_charge_micros=$7,prepared_at=clock_timestamp() WHERE task_id=$1",[t.id,requestKey,digest,body.correction,continuationKey,nextFence,cost.knownChargeMicros]);
      await hooks.capacity(tx,t,nextFence);
      const secret=token();
      await tx.query("UPDATE desktop_executions SET state='running',repair_state='preparing',credential_cipher=$2,credential_hash=$3 WHERE task_id=$1",[t.id,seal(db.config.MASTER_KEY!,secret),hash(secret)]);
      d=(await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1",[t.id])).rows[0];
      t=(await tx.query("SELECT * FROM tasks WHERE id=$1",[t.id])).rows[0];row=await desktopRepairRecord(tx,t.id);
      await event(tx,t.tenant_id,t.id,"desktop.repair.preparing",{checkpoint_id:row.id,same_task_and_reservation:true});
      return receipt(tx,request,d,t,row);
    });
  });
  app.post(hooks.base+"/:execution/repair-turn-admission",{preHandler:requireUser(db),bodyLimit:16_000},async request=>{
    const body=desktopRepairTurnBody.parse(request.body),requestKey=hash(key(request)),digest=hash(canonical(body));
    return scoped(request,async tx=>{
      const {d,t}=await hooks.own(tx,request,true,true);bound(d,body);await assertDesktopRepairScope(tx,t,d);await hooks.authorize(tx,d,t);assertDesktopRepairLive(d,t);
      const row=await desktopRepairRecord(tx,t.id,true);
      if(!row||row.id!==body.checkpoint_id||row.contract_sha256!==body.contract_sha256||row.target_fencing_token!==body.startup_fencing_token||t.fencing_token!==body.startup_fencing_token)throw unavailable("DESKTOP_REPAIR_BINDING_CHANGED");
      if(row.state==="turn_admitted"){
        if(row.turn_key_hash!==requestKey||row.turn_sha256!==digest)throw unavailable("DESKTOP_REPAIR_TURN_ALREADY_ADMITTED");
      }else{
        if(row.state!=="preparing"||d.repair_state!=="preparing"||row.revision!==body.expected_revision)throw unavailable("DESKTOP_REPAIR_TURN_ALREADY_ADMITTED");
        await desktopRepairKnownIdle(tx,t);
        await tx.query("UPDATE desktop_repair_continuations SET state='turn_admitted',revision=3,turn_key_hash=$2,turn_sha256=$3,admitted_at=clock_timestamp() WHERE task_id=$1",[t.id,requestKey,digest]);
        await tx.query("UPDATE desktop_executions SET repair_state='turn_admitted' WHERE task_id=$1",[t.id]);
        await event(tx,t.tenant_id,t.id,"desktop.repair.turn_admitted",{checkpoint_id:row.id});
      }
      return {admitted:true,task_id:t.id,startup_fencing_token:t.fencing_token,repair:desktopPublicRepair(await desktopRepairRecord(tx,t.id))};
    });
  });
}
