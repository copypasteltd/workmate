-- Recovered startup2 has one original-first-turn repair, never a new task attempt.
-- SQL133/168/169 and their original functions remain unchanged.
ALTER TABLE desktop_repair_continuations
 ADD COLUMN source_startup_attempt smallint NOT NULL DEFAULT 1 CHECK(source_startup_attempt IN(1,2)),
 ADD COLUMN source_startup_recovery_sha256 text;
ALTER TABLE desktop_repair_continuations ADD CONSTRAINT desktop_repair_recovered_source_shape CHECK(
 (source_startup_attempt=1 AND source_startup_recovery_sha256 IS NULL)
 OR (source_startup_attempt=2 AND source_startup_recovery_sha256 IS NOT NULL AND source_startup_recovery_sha256~'^[a-f0-9]{64}$'));

CREATE FUNCTION desktop_repair_recovery_digest_223(p_task uuid,p_source_fence uuid) RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions; r desktop_startup_recoveries; n text;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 SELECT * INTO d FROM desktop_executions WHERE task_id=p_task;
 SELECT * INTO r FROM desktop_startup_recoveries WHERE task_id=p_task;
 IF t.id IS NULL OR d.task_id IS NULL OR r.task_id IS NULL OR p_source_fence IS NULL
  OR t.attempt<>1 OR t.parent_id IS NOT NULL OR t.execution_location<>'desktop' OR t.conversation_id IS NOT NULL
  OR t.created_by IS DISTINCT FROM t.private_owner OR t.created_by IS DISTINCT FROM d.actor_id
  OR t.tenant_id IS DISTINCT FROM d.tenant_id OR t.project_id IS DISTINCT FROM d.project_id
  OR d.startup_attempt<>2 OR d.startup_protocol IS DISTINCT FROM 'desktop-startup-recovery-v1'
  OR d.startup_state IS DISTINCT FROM 'turn_admitted' OR d.startup_turn_key IS NULL
  OR d.startup_contract_sha256 IS NULL OR d.startup_deadline_at IS NULL
  OR r.state IS DISTINCT FROM 'ready' OR r.finished_at IS NULL
  OR r.tenant_id IS DISTINCT FROM t.tenant_id OR r.actor_id IS DISTINCT FROM t.created_by
  OR r.target_fencing_token IS DISTINCT FROM p_source_fence OR r.source_fencing_token IS NOT DISTINCT FROM p_source_fence
  OR r.proof->'safe' IS DISTINCT FROM 'true'::jsonb
  OR r.proof->>'task_id' IS DISTINCT FROM t.id::text
  OR r.proof->'worker_attempt' IS DISTINCT FROM '1'::jsonb
  OR r.proof->>'fencing_token' IS DISTINCT FROM p_source_fence::text
  OR r.proof->'turn_admitted' IS DISTINCT FROM 'false'::jsonb THEN RETURN NULL; END IF;
 FOREACH n IN ARRAY ARRAY['model_requests','input_count_requests','company_tool_admissions','tool_operations','video_jobs','audio_jobs'] LOOP
  IF r.proof->n IS DISTINCT FROM '0'::jsonb THEN RETURN NULL; END IF;
 END LOOP;
 -- Epochs avoid connection timezone affecting the immutable recovery identity.
 RETURN encode(sha256(convert_to(jsonb_build_object('protocol','desktop-recovered-repair-source-v1',
  'task_id',t.id,'tenant_id',t.tenant_id,'actor_id',t.created_by,'request_sha256',r.request_sha256,
  'source_fence',r.source_fencing_token,'target_fence',r.target_fencing_token,'proof',r.proof,
  'created_epoch',extract(epoch FROM r.created_at),'finished_epoch',extract(epoch FROM r.finished_at),
  'contract_sha256',d.startup_contract_sha256,'deadline_epoch',extract(epoch FROM d.startup_deadline_at),
  'startup_turn_key',d.startup_turn_key,'native_family_id',d.native_family_id,'device_id',d.device_id,
  'local_session_id',d.local_session_id,'workspace_hash',d.workspace_hash,'runtime_sha256',d.runtime_sha256)::text,'UTF8')),'hex');
END $$;
ALTER FUNCTION desktop_repair_recovery_digest_223(uuid,uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_recovery_digest_223(uuid,uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_recovery_digest_223(uuid,uuid) TO cp_control;

-- A separate predicate binds recovery B to immutable repair.source B, not rotated C.
CREATE FUNCTION desktop_repair_startup_source_223(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions; r desktop_repair_continuations; digest text;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 SELECT * INTO d FROM desktop_executions WHERE task_id=p_task;
 SELECT * INTO r FROM desktop_repair_continuations WHERE task_id=p_task;
 IF t.id IS NULL OR d.task_id IS NULL OR t.attempt<>1 THEN RETURN false; END IF;
 -- Paid inference revalidation runs as cp_app; expose only this scoped boolean,
 -- never the private digest or a cross-owner recovery row.
 IF session_user<>'cp_control' AND (t.tenant_id IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid
  OR t.created_by IS DISTINCT FROM nullif(current_setting('app.actor_id',true),'')::uuid
  OR t.private_owner IS DISTINCT FROM t.created_by OR t.content_state<>'active') THEN RETURN false; END IF;
 IF d.startup_attempt=1 THEN
  RETURN r.task_id IS NULL OR r.source_startup_attempt=1 AND r.source_startup_recovery_sha256 IS NULL;
 END IF;
 IF d.startup_attempt<>2 OR t.parent_id IS NOT NULL THEN RETURN false; END IF;
 digest:=public.desktop_repair_recovery_digest_223(t.id,CASE WHEN r.task_id IS NULL THEN t.fencing_token ELSE r.source_fencing_token END);
 IF digest IS NULL THEN RETURN false; END IF;
 IF r.task_id IS NULL THEN RETURN d.repair_state IN('none','suspending'); END IF;
 IF r.source_startup_attempt<>2 OR r.source_startup_recovery_sha256 IS DISTINCT FROM digest
  OR r.contract_sha256 IS DISTINCT FROM d.startup_contract_sha256
  OR r.deadline_at>least(d.startup_deadline_at,d.credential_expires_at) THEN RETURN false; END IF;
 RETURN CASE WHEN r.state IN('suspending','waiting') THEN t.fencing_token=r.source_fencing_token
  WHEN r.state='preparing' THEN t.fencing_token=r.source_fencing_token OR t.fencing_token=r.target_fencing_token
  WHEN r.state='turn_admitted' THEN t.fencing_token=r.target_fencing_token
  WHEN r.state='closed' THEN t.fencing_token=coalesce(r.target_fencing_token,r.source_fencing_token) ELSE false END;
END $$;
ALTER FUNCTION desktop_repair_startup_source_223(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_startup_source_223(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_startup_source_223(uuid) TO cp_app,cp_control;

-- Derive from CURRENT SQL169 definitions, retaining ordinary sequential startup1.
DO $derive$
DECLARE definition text; anchor text; replacement text;
BEGIN
 SELECT pg_get_functiondef('public.desktop_repair_scope_211(uuid)'::regprocedure) INTO definition;
 anchor:='FUNCTION public.desktop_repair_scope_211(p_task uuid)';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL170 scope name mismatch'; END IF;
 definition:=replace(definition,anchor,'FUNCTION public.desktop_repair_scope_223(p_task uuid)');
 anchor:='d.startup_attempt<>1';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL170 scope startup mismatch'; END IF;
 definition:=replace(definition,anchor,'NOT public.desktop_repair_startup_source_223(p_task)');
 EXECUTE definition;

 SELECT pg_get_functiondef('public.guard_desktop_repair_record_211()'::regprocedure) INTO definition;
 anchor:='FUNCTION public.guard_desktop_repair_record_211()';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL170 guard name mismatch'; END IF;
 definition:=replace(definition,anchor,'FUNCTION public.guard_desktop_repair_record_223()');
 anchor:='public.desktop_repair_scope_211';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>2 THEN RAISE EXCEPTION 'SQL170 guard scope mismatch'; END IF;
 definition:=replace(definition,anchor,'public.desktop_repair_scope_223');
 anchor:='d.startup_attempt<>1';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL170 guard startup mismatch'; END IF;
 replacement:='NEW.source_startup_attempt IS DISTINCT FROM d.startup_attempt
    OR NOT public.desktop_repair_startup_source_223(t.id)
    OR (d.startup_attempt=1 AND NEW.source_startup_recovery_sha256 IS NOT NULL)
    OR (d.startup_attempt=2 AND (NEW.source_startup_recovery_sha256 IS NULL
      OR NEW.source_startup_recovery_sha256 IS DISTINCT FROM public.desktop_repair_recovery_digest_223(t.id,NEW.source_fencing_token)))';
 definition:=replace(definition,anchor,replacement);
 EXECUTE definition;
END $derive$;
ALTER FUNCTION desktop_repair_scope_223(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_scope_223(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_scope_223(uuid) TO cp_control;
ALTER FUNCTION guard_desktop_repair_record_223() OWNER TO cp_control;
REVOKE ALL ON FUNCTION guard_desktop_repair_record_223() FROM PUBLIC,cp_app,cp_queue;
DROP TRIGGER desktop_repair_record_guard ON desktop_repair_continuations;
CREATE TRIGGER desktop_repair_record_guard BEFORE INSERT OR UPDATE OR DELETE ON desktop_repair_continuations
 FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_record_223();
-- No grants, hold/capacity, deadline, attempt, startup recovery or dispatch guards change.
