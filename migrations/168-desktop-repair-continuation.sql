-- One completed native first-turn repair; never resets SQL133 authority.
ALTER TABLE desktop_executions DROP CONSTRAINT desktop_executions_state_check;
ALTER TABLE desktop_executions ADD CONSTRAINT desktop_executions_state_check
 CHECK(state IN ('prepared','running','recovering','repair_suspending','repair_pending','stopping','finished','reconciling'));
ALTER TABLE desktop_executions ADD COLUMN repair_protocol text CHECK(repair_protocol IS NULL OR repair_protocol='desktop-repair-continuation-v1'),
 ADD COLUMN repair_state text NOT NULL DEFAULT 'none' CHECK(repair_state IN ('none','suspending','waiting','preparing','turn_admitted','closed'));
DROP INDEX desktop_one_active_session;
CREATE UNIQUE INDEX desktop_one_active_session ON desktop_executions(local_session_id)
 WHERE state IN ('prepared','running','recovering','repair_suspending','repair_pending','stopping','reconciling');
CREATE TABLE desktop_repair_continuations (
 id uuid NOT NULL UNIQUE,task_id uuid PRIMARY KEY,tenant_id uuid NOT NULL,project_id uuid NOT NULL,actor_id uuid NOT NULL REFERENCES users(id),
 native_family_id uuid NOT NULL,device_id uuid NOT NULL,local_session_id uuid NOT NULL,
 workspace_hash text NOT NULL CHECK(workspace_hash~'^[a-f0-9]{64}$'),runtime_sha256 text NOT NULL CHECK(runtime_sha256~'^[a-f0-9]{64}$'),
 source_fencing_token uuid NOT NULL,target_fencing_token uuid,attempt integer NOT NULL CHECK(attempt=1),
 contract_sha256 text NOT NULL CHECK(contract_sha256~'^[a-f0-9]{64}$'),
 thread_id text NOT NULL CHECK(thread_id~'^[A-Za-z0-9_.:-]{1,200}$'),turn_id text NOT NULL CHECK(turn_id~'^[A-Za-z0-9_.:-]{1,200}$'),
 ledger_sha256 text NOT NULL CHECK(ledger_sha256~'^[a-f0-9]{64}$'),"grant" jsonb NOT NULL,failures jsonb NOT NULL,
 deadline_at timestamptz NOT NULL,original_budget_micros bigint NOT NULL CHECK(original_budget_micros>0),
 known_charge_micros bigint NOT NULL CHECK(known_charge_micros>=0 AND known_charge_micros<original_budget_micros),
 checkpoint_key_hash text NOT NULL UNIQUE CHECK(checkpoint_key_hash~'^[a-f0-9]{64}$'),
 checkpoint_sha256 text NOT NULL CHECK(checkpoint_sha256~'^[a-f0-9]{64}$'),
 continuation_key_hash text UNIQUE CHECK(continuation_key_hash~'^[a-f0-9]{64}$'),continuation_sha256 text,
 continuation_key uuid UNIQUE,correction text CHECK(length(correction) BETWEEN 1 AND 8000),
 turn_key_hash text UNIQUE CHECK(turn_key_hash~'^[a-f0-9]{64}$'),turn_sha256 text,
 state text NOT NULL CHECK(state IN ('suspending','waiting','preparing','turn_admitted','closed')),revision integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),ready_at timestamptz,prepared_at timestamptz,admitted_at timestamptz,closed_at timestamptz,
 FOREIGN KEY(tenant_id,task_id) REFERENCES tasks(tenant_id,id),FOREIGN KEY(tenant_id,project_id) REFERENCES projects(tenant_id,id),
 CHECK(jsonb_typeof("grant")='object' AND jsonb_typeof(failures)='array' AND jsonb_array_length(failures) BETWEEN 1 AND 1024),
 CHECK((continuation_key_hash IS NULL)=(continuation_key IS NULL)),CHECK((continuation_key_hash IS NULL)=(correction IS NULL)),
 CHECK((continuation_key_hash IS NULL)=(target_fencing_token IS NULL)),CHECK(target_fencing_token IS NULL OR target_fencing_token<>source_fencing_token),
 CHECK((state='closed')=(closed_at IS NOT NULL))
);
ALTER TABLE desktop_repair_continuations ENABLE ROW LEVEL SECURITY;
ALTER TABLE desktop_repair_continuations FORCE ROW LEVEL SECURITY;
CREATE POLICY desktop_repair_control ON desktop_repair_continuations TO cp_control USING(true) WITH CHECK(true);
CREATE POLICY desktop_repair_owner ON desktop_repair_continuations TO cp_app USING(
 tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid AND actor_id=nullif(current_setting('app.actor_id',true),'')::uuid
 AND EXISTS(SELECT 1 FROM tasks t WHERE t.id=task_id AND t.content_state='active' AND t.private_owner=actor_id));
REVOKE ALL ON desktop_repair_continuations FROM PUBLIC,cp_app,cp_queue;
GRANT SELECT ON desktop_repair_continuations TO cp_app;
GRANT SELECT,INSERT,UPDATE ON desktop_repair_continuations TO cp_control;
CREATE FUNCTION guard_desktop_repair_record() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions;
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Immutable repair record' USING ERRCODE='23514'; END IF;
 SELECT * INTO t FROM tasks WHERE id=NEW.task_id;
 SELECT * INTO d FROM desktop_executions WHERE task_id=NEW.task_id;
 IF TG_OP='INSERT' THEN
  IF t.id IS NULL OR t.execution_location<>'desktop' OR t.status<>'running' OR t.cancel_requested OR t.attempt<>1
   OR t.content_state<>'active' OR t.parent_id IS NOT NULL OR t.conversation_id IS NOT NULL OR t.cloud_workflow_run_id IS NOT NULL OR t.agent_group_run_id IS NOT NULL
   OR d.state<>'repair_suspending' OR d.repair_state<>'suspending' OR d.repair_protocol IS DISTINCT FROM 'desktop-repair-continuation-v1'
   OR d.startup_attempt<>1 OR d.startup_state<>'turn_admitted' OR NEW.state<>'suspending' OR NEW.revision<>0
   OR NEW.continuation_key IS NOT NULL OR NEW.turn_key_hash IS NOT NULL
   OR ROW(NEW.tenant_id,NEW.project_id,NEW.actor_id,NEW.native_family_id,NEW.device_id,NEW.local_session_id,NEW.workspace_hash,NEW.runtime_sha256,NEW.contract_sha256,NEW.source_fencing_token,NEW.original_budget_micros)
    IS DISTINCT FROM ROW(t.tenant_id,t.project_id,t.created_by,d.native_family_id,d.device_id,d.local_session_id,d.workspace_hash,d.runtime_sha256,d.startup_contract_sha256,t.fencing_token,t.budget_micros)
   OR NEW.deadline_at>least(d.startup_deadline_at,d.credential_expires_at) OR NEW.deadline_at<=clock_timestamp()
   OR t.lease_until IS NULL OR t.lease_until<=clock_timestamp()
   OR NOT EXISTS(SELECT 1 FROM reservations r WHERE r.task_id=t.id AND r.status='reserved' AND r.amount_micros=t.budget_micros) THEN
   RAISE EXCEPTION 'Invalid completed native repair boundary' USING ERRCODE='23514'; END IF;
 ELSE
  IF OLD.state='closed' AND OLD IS DISTINCT FROM NEW THEN RAISE EXCEPTION 'Closed repair is terminal' USING ERRCODE='23514'; END IF;
  IF (to_jsonb(OLD)-ARRAY['state','revision','known_charge_micros','ready_at','prepared_at','admitted_at','closed_at','continuation_key_hash','continuation_sha256','continuation_key','correction','target_fencing_token','turn_key_hash','turn_sha256'])
    IS DISTINCT FROM (to_jsonb(NEW)-ARRAY['state','revision','known_charge_micros','ready_at','prepared_at','admitted_at','closed_at','continuation_key_hash','continuation_sha256','continuation_key','correction','target_fencing_token','turn_key_hash','turn_sha256'])
   OR NEW.known_charge_micros<OLD.known_charge_micros THEN RAISE EXCEPTION 'Immutable repair identity/hold/proof' USING ERRCODE='23514'; END IF;
  IF OLD.continuation_key IS NOT NULL AND ROW(OLD.continuation_key_hash,OLD.continuation_sha256,OLD.continuation_key,OLD.correction,OLD.target_fencing_token,OLD.prepared_at)
   IS DISTINCT FROM ROW(NEW.continuation_key_hash,NEW.continuation_sha256,NEW.continuation_key,NEW.correction,NEW.target_fencing_token,NEW.prepared_at) THEN
   RAISE EXCEPTION 'One repair permit only' USING ERRCODE='23514'; END IF;
  IF OLD.turn_key_hash IS NOT NULL AND ROW(OLD.turn_key_hash,OLD.turn_sha256,OLD.admitted_at) IS DISTINCT FROM ROW(NEW.turn_key_hash,NEW.turn_sha256,NEW.admitted_at) THEN
   RAISE EXCEPTION 'One repair turn only' USING ERRCODE='23514'; END IF;
  IF NEW.state IS DISTINCT FROM OLD.state THEN
   IF NEW.revision<>OLD.revision+1 OR NOT (NEW.state='closed' OR OLD.state='suspending' AND NEW.state='waiting'
    OR OLD.state='waiting' AND NEW.state='preparing' OR OLD.state='preparing' AND NEW.state='turn_admitted') THEN
    RAISE EXCEPTION 'Repair state is monotonic' USING ERRCODE='23514'; END IF;
   IF NEW.state<>'closed' AND (t.cancel_requested OR t.content_state<>'active' OR NEW.deadline_at<=clock_timestamp() OR t.lease_until IS NULL OR t.lease_until<=clock_timestamp()
    OR NOT EXISTS(SELECT 1 FROM reservations r WHERE r.task_id=t.id AND r.status='reserved' AND r.amount_micros=NEW.original_budget_micros)) THEN
    RAISE EXCEPTION 'Repair owner/hold expired' USING ERRCODE='23514'; END IF;
   IF NEW.state='waiting' AND (d.state<>'repair_suspending' OR NEW.ready_at IS NULL)
    OR NEW.state='preparing' AND (d.state<>'repair_pending' OR t.status<>'needs_input' OR NEW.continuation_key IS NULL OR NEW.prepared_at IS NULL)
    OR NEW.state='turn_admitted' AND (d.repair_state<>'preparing' OR t.status<>'running' OR NEW.target_fencing_token<>t.fencing_token OR NEW.turn_key_hash IS NULL OR NEW.admitted_at IS NULL) THEN
    RAISE EXCEPTION 'Invalid repair admission boundary' USING ERRCODE='23514'; END IF;
  ELSIF OLD IS DISTINCT FROM NEW THEN RAISE EXCEPTION 'Repair transition required' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
ALTER FUNCTION guard_desktop_repair_record() OWNER TO cp_control;
REVOKE ALL ON FUNCTION guard_desktop_repair_record() FROM PUBLIC;
CREATE TRIGGER desktop_repair_record_guard BEFORE INSERT OR UPDATE OR DELETE ON desktop_repair_continuations FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_record();
CREATE FUNCTION guard_desktop_repair_execution() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.repair_protocol IS NOT NULL OR NEW.repair_state<>'none' THEN RAISE EXCEPTION 'No inherited repair authority' USING ERRCODE='23514'; END IF;
 ELSE
  IF NEW.repair_protocol IS DISTINCT FROM OLD.repair_protocol AND NOT (OLD.repair_protocol IS NULL AND OLD.state='prepared' AND NEW.state='running' AND OLD.startup_attempt=0 AND NEW.startup_attempt=1 AND NEW.repair_protocol='desktop-repair-continuation-v1') THEN
   RAISE EXCEPTION 'Repair is only negotiated at first startup' USING ERRCODE='23514'; END IF;
  IF NEW.repair_state IS DISTINCT FROM OLD.repair_state AND NOT (OLD.repair_state='none' AND NEW.repair_state='suspending' OR OLD.repair_state='suspending' AND NEW.repair_state='waiting' OR OLD.repair_state='waiting' AND NEW.repair_state='preparing' OR OLD.repair_state='preparing' AND NEW.repair_state='turn_admitted' OR OLD.repair_state<>'none' AND OLD.repair_state<>'closed' AND NEW.repair_state='closed') THEN
   RAISE EXCEPTION 'Repair authority is monotonic' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
ALTER FUNCTION guard_desktop_repair_execution() OWNER TO cp_control;
CREATE TRIGGER desktop_repair_execution_guard BEFORE INSERT OR UPDATE ON desktop_executions FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_execution();

-- Reuse the established capacity advisory lock, occupancy function and exact
-- platform/tenant/user limits. Unlike initial admission this never adds an attempt.
CREATE FUNCTION claim_desktop_repair_capacity(p_task uuid,p_limit integer,p_nonce uuid) RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions; r desktop_repair_continuations; p execution_capacity_policy;
 total integer; own_tenant integer; own_user integer; reason text;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task FOR UPDATE;
 SELECT * INTO d FROM desktop_executions WHERE task_id=p_task FOR UPDATE;
 SELECT * INTO r FROM desktop_repair_continuations WHERE task_id=p_task FOR UPDATE;
 IF t.id IS NULL OR t.tenant_id IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid
  OR t.created_by IS DISTINCT FROM nullif(current_setting('app.actor_id',true),'')::uuid OR t.status<>'needs_input'
  OR t.execution_location<>'desktop' OR t.cancel_requested OR t.content_state<>'active' OR t.attempt<>r.attempt
  OR d.state<>'repair_pending' OR d.repair_state<>'waiting' OR r.state<>'preparing' OR r.target_fencing_token IS DISTINCT FROM p_nonce
  OR t.fencing_token IS DISTINCT FROM r.source_fencing_token OR t.lease_until IS NULL OR t.lease_until<=clock_timestamp()
  OR r.deadline_at<=clock_timestamp() OR d.credential_expires_at<=clock_timestamp() OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100
  OR NOT EXISTS(SELECT 1 FROM reservations WHERE task_id=t.id AND status='reserved' AND amount_micros=r.original_budget_micros)
  OR NOT task_content_sources_available(t.id) THEN RAISE EXCEPTION 'Invalid original task repair capacity' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('execution-capacity:'||t.data_mode,0));
 SELECT * INTO p FROM execution_capacity_policy WHERE data_mode=t.data_mode;
 IF NOT FOUND THEN RAISE EXCEPTION 'Execution capacity unavailable' USING ERRCODE='55000'; END IF;
 SELECT count(*),count(*) FILTER(WHERE tenant_id=t.tenant_id),count(*) FILTER(WHERE tenant_id=t.tenant_id AND created_by=t.created_by)
 INTO total,own_tenant,own_user FROM tasks WHERE data_mode=t.data_mode AND task_occupies_execution_slot(tasks);
 reason:=CASE WHEN total>=p.agent_slots THEN 'platform' WHEN own_tenant>=p.tenant_slots THEN 'tenant' WHEN own_user>=p_limit THEN 'user' ELSE NULL END;
 IF reason IS NOT NULL THEN RETURN reason; END IF;
 UPDATE tasks SET status='running',execution_class='text',fencing_token=p_nonce,capacity_wait_reason=NULL,capacity_retry_at=now(),version=version+1,updated_at=now() WHERE id=p_task;
 RETURN NULL;
END $$;
ALTER FUNCTION claim_desktop_repair_capacity(uuid,integer,uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION claim_desktop_repair_capacity(uuid,integer,uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION claim_desktop_repair_capacity(uuid,integer,uuid) TO cp_control;

-- DB admission defense in depth; startup preparing is independently unchanged.
CREATE FUNCTION guard_desktop_repair_dispatch() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF NEW.task_id IS NOT NULL AND EXISTS(SELECT 1 FROM desktop_executions WHERE task_id=NEW.task_id AND repair_state NOT IN ('none','turn_admitted')) THEN
  RAISE EXCEPTION 'Repair turn is not admitted' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
ALTER FUNCTION guard_desktop_repair_dispatch() OWNER TO cp_control;
CREATE TRIGGER desktop_repair_gateway_dispatch BEFORE INSERT ON ai_gateway_requests FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_dispatch();
CREATE TRIGGER desktop_repair_count_dispatch BEFORE INSERT ON ai_input_count_requests FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_dispatch();
CREATE TRIGGER desktop_repair_tool_dispatch BEFORE INSERT ON tool_operations FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_dispatch();
-- Generic human cancellation can close only this measured idle boundary. cp_app
-- has no arbitrary continuation writes; this definer exposes only terminal close.
CREATE FUNCTION cancel_desktop_repair_boundary(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions; r desktop_repair_continuations; c jsonb; known boolean;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task FOR UPDATE;
 IF t.id IS NULL OR t.execution_location<>'desktop' OR t.status<>'needs_input' THEN RETURN NULL; END IF;
 IF session_user<>'cp_control' AND (t.tenant_id IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid
  OR t.created_by IS DISTINCT FROM nullif(current_setting('app.actor_id',true),'')::uuid) THEN
  RAISE EXCEPTION 'Original repair owner required' USING ERRCODE='42501'; END IF;
 SELECT * INTO d FROM desktop_executions WHERE task_id=p_task FOR UPDATE;
 SELECT * INTO r FROM desktop_repair_continuations WHERE task_id=p_task FOR UPDATE;
 IF d.state IS DISTINCT FROM 'repair_pending' OR d.repair_state IS DISTINCT FROM 'waiting' OR r.state IS DISTINCT FROM 'waiting' THEN RETURN NULL; END IF;
 PERFORM set_config('app.task_id',p_task::text,true);
 c:=task_ai_budget_receipt(p_task);
 PERFORM 1 FROM reservations WHERE task_id=p_task FOR UPDATE;
 known:=r.attempt=t.attempt AND r.source_fencing_token=t.fencing_token AND r.contract_sha256=d.startup_contract_sha256
  AND r.thread_id=t.runtime_thread AND r.turn_id=t.runtime_turn AND NOT coalesce((c->>'uncertain')::boolean,true) AND NOT coalesce((c->>'violation')::boolean,true)
  AND ceil((c->>'numerator')::numeric/1000000)<=r.original_budget_micros
  AND EXISTS(SELECT 1 FROM reservations WHERE task_id=p_task AND status='reserved' AND amount_micros=r.original_budget_micros)
  AND NOT EXISTS(SELECT 1 FROM current_ai_provider_requests WHERE task_id=p_task AND (capacity_held OR state IN ('admitted','dispatched') OR state='unknown' AND cost_state='unknown'))
  AND NOT EXISTS(SELECT 1 FROM current_audio_accounting_requests WHERE task_id=p_task AND capacity_held)
  AND NOT EXISTS(SELECT 1 FROM tool_operations WHERE task_id=p_task AND state IN ('prepared','accepted','reconciling'))
  AND NOT EXISTS(SELECT 1 FROM ai_video_jobs WHERE task_id=p_task AND (NOT usage_known OR state NOT IN ('completed','failed','cancelled')))
  AND NOT EXISTS(SELECT 1 FROM ai_audio_jobs WHERE task_id=p_task AND NOT usage_known)
  AND NOT EXISTS(SELECT 1 FROM device_commands WHERE task_id=p_task AND state IN ('pending','claimed'));
 UPDATE desktop_repair_continuations SET state='closed',revision=revision+1,closed_at=clock_timestamp() WHERE task_id=p_task;
 UPDATE desktop_executions SET repair_state='closed',state=CASE WHEN known THEN 'finished' ELSE 'reconciling' END,finished_at=clock_timestamp(),
  credential_cipher=NULL,credential_hash=NULL,credential_expires_at=NULL WHERE task_id=p_task;
 RETURN coalesce(known,false);
END $$;
ALTER FUNCTION cancel_desktop_repair_boundary(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION cancel_desktop_repair_boundary(uuid) FROM PUBLIC,cp_queue;
GRANT EXECUTE ON FUNCTION cancel_desktop_repair_boundary(uuid) TO cp_app,cp_control;
INSERT INTO schema_migrations(version) VALUES(168);
