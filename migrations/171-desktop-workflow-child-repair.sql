-- One explicit exact repair of the original native workflow codex child.
-- Published SQL001-170 and their original functions remain byte-identical.
ALTER TABLE desktop_repair_continuations ADD COLUMN workflow_source jsonb
 CHECK(workflow_source IS NULL OR jsonb_typeof(workflow_source)='object');

CREATE FUNCTION desktop_repair_workflow_source_core_224(p_task uuid,p_finalizing boolean) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions; r workflow_runs; root tasks; rd desktop_executions; w workflows; v workflow_versions;
 step jsonb; j jsonb; k text; x jsonb; source jsonb;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 SELECT * INTO d FROM desktop_executions WHERE task_id=p_task;
 IF t.id IS NULL OR d.task_id IS NULL OR t.desktop_workflow_run_id IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO r FROM workflow_runs WHERE id=t.desktop_workflow_run_id;
 SELECT * INTO root FROM tasks WHERE id=r.origin_task_id;
 SELECT * INTO rd FROM desktop_executions WHERE task_id=r.origin_task_id;
 SELECT * INTO w FROM workflows WHERE id=r.workflow_id;
 SELECT * INTO v FROM workflow_versions WHERE workflow_id=r.workflow_id AND version=r.workflow_version;
 IF r.id IS NULL OR root.id IS NULL OR rd.task_id IS NULL OR w.id IS NULL OR v.workflow_id IS NULL
  OR t.execution_location<>'desktop' OR t.attempt<>1 OR t.parent_id IS NOT NULL OR t.conversation_id IS NOT NULL
  OR t.private_owner IS DISTINCT FROM t.created_by OR d.actor_id IS DISTINCT FROM t.created_by
  OR d.tenant_id IS DISTINCT FROM t.tenant_id OR d.project_id IS DISTINCT FROM t.project_id
  OR d.startup_attempt<>1 OR d.startup_protocol IS DISTINCT FROM 'desktop-startup-recovery-v1'
  OR d.startup_state IS DISTINCT FROM 'turn_admitted' OR d.startup_turn_key IS NULL OR d.startup_contract_sha256 IS NULL
  OR t.content_state<>'active' OR t.cancel_requested OR t.status NOT IN('running','needs_input')
  OR (d.state NOT IN('running','repair_suspending','repair_pending') AND NOT (p_finalizing AND d.state='stopping' AND d.repair_state='closed' AND d.client_report->>'status' IS NOT DISTINCT FROM 'completed'
    AND EXISTS(SELECT 1 FROM desktop_repair_continuations saved WHERE saved.task_id=t.id AND saved.state='closed' AND saved.workflow_source IS NOT NULL)))
  OR (p_finalizing AND (d.state<>'stopping' OR d.repair_state<>'closed' OR d.client_report IS NULL))
  OR t.lease_until IS NULL OR t.lease_until<=clock_timestamp() OR d.credential_expires_at IS NULL OR d.credential_expires_at<=clock_timestamp()
  OR d.startup_deadline_at IS NULL OR d.startup_deadline_at<=clock_timestamp()
  OR r.execution_location<>'desktop' OR r.private_owner IS DISTINCT FROM t.created_by
  OR r.tenant_id IS DISTINCT FROM t.tenant_id OR r.project_id IS DISTINCT FROM t.project_id
  OR r.state<>'running' OR r.content_state<>'active' OR r.authorized_at IS NULL
  OR r.active_task IS DISTINCT FROM t.id OR r.cursor IS DISTINCT FROM t.desktop_workflow_cursor
  OR root.id=t.id OR root.parent_id IS NOT NULL OR root.conversation_id IS NOT NULL OR root.role_key<>'workflow-consultant'
  OR root.execution_location<>'desktop' OR root.private_owner IS DISTINCT FROM t.created_by OR root.created_by IS DISTINCT FROM t.created_by
  OR root.tenant_id IS DISTINCT FROM t.tenant_id OR root.project_id IS DISTINCT FROM t.project_id
  OR root.status<>'running' OR root.cancel_requested OR root.content_state<>'active'
  OR root.lease_until IS NULL OR root.lease_until<=clock_timestamp()
  OR rd.state<>'running' OR rd.startup_state<>'turn_admitted' OR rd.repair_state<>'none'
  OR rd.credential_expires_at IS NULL OR rd.credential_expires_at<=clock_timestamp()
  OR ROW(rd.tenant_id,rd.project_id,rd.actor_id,rd.native_family_id,rd.device_id,rd.workspace_hash,rd.runtime_sha256)
   IS DISTINCT FROM ROW(d.tenant_id,d.project_id,d.actor_id,d.native_family_id,d.device_id,d.workspace_hash,d.runtime_sha256)
  OR rd.local_session_id IS NOT DISTINCT FROM d.local_session_id
  OR w.execution_location<>'desktop' OR w.private_owner IS DISTINCT FROM t.created_by
  OR w.tenant_id IS DISTINCT FROM t.tenant_id OR w.project_id IS DISTINCT FROM t.project_id OR w.content_state<>'active'
  OR v.published_at IS NULL OR v.definition IS DISTINCT FROM r.definition OR v.role_hashes IS DISTINCT FROM r.role_hashes
  OR NOT EXISTS(SELECT 1 FROM reservations h WHERE h.task_id=t.id AND h.tenant_id=t.tenant_id AND h.status='reserved' AND h.amount_micros=t.budget_micros)
  OR NOT EXISTS(SELECT 1 FROM reservations h WHERE h.task_id=root.id AND h.tenant_id=root.tenant_id AND h.status='reserved' AND h.amount_micros=root.budget_micros)
  OR NOT task_content_sources_available(t.id) OR NOT task_content_sources_available(root.id) THEN RETURN NULL; END IF;
 step:=r.definition->'steps'->r.cursor;
 IF step->>'kind' IS DISTINCT FROM 'codex' OR step->>'role_key' IS DISTINCT FROM t.role_key
  OR step->'budget_micros' IS DISTINCT FROM to_jsonb(t.budget_micros)
  OR r.role_hashes->>t.role_key IS DISTINCT FROM t.role_hash OR t.role_key='workflow-consultant' THEN RETURN NULL; END IF;
 FOREACH j IN ARRAY ARRAY[to_jsonb(t)-ARRAY['desktop_workflow_run_id','desktop_workflow_cursor'],to_jsonb(d),to_jsonb(root),to_jsonb(rd)] LOOP
  FOR k,x IN SELECT key,value FROM jsonb_each(j) LOOP
   IF k~'workflow|group|team|geo|solution|handoff|schedule|revision|dispatch' AND x<>'null'::jsonb THEN RETURN NULL; END IF;
  END LOOP;
 END LOOP;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(t.input_context) AS a(key) WHERE key~'workflow|group|team|geo|solution|handoff|schedule|revision|dispatch' AND key NOT IN('workflow_inputs','workflow_binding'))
  OR EXISTS(SELECT 1 FROM jsonb_object_keys(root.input_context) AS a(key) WHERE key~'workflow|group|team|geo|solution|handoff|schedule|revision|dispatch')
  OR EXISTS(SELECT 1 FROM jsonb_each(to_jsonb(r)) AS a(key,value) WHERE key~'schedule|group|team|geo|solution|handoff|dispatch|event_trigger' AND value<>'null'::jsonb) THEN RETURN NULL; END IF;
 source:=jsonb_build_object('run_id',r.id,'root_task_id',root.id,'cursor',r.cursor,'run_revision',r.revision,
  'definition_sha256',v.definition_hash,'input_hash',r.input_hash);
 RETURN source||jsonb_build_object('source_sha256',encode(sha256(convert_to(jsonb_build_object('source',source,
  'role_hash',t.role_hash,'input_context',t.input_context,'results',r.results,'root_fence',root.fencing_token,
  'root_contract',rd.startup_contract_sha256,'child_contract',d.startup_contract_sha256,'child_startup_turn',d.startup_turn_key,
  'child_session',d.local_session_id,'root_session',rd.local_session_id,'family',d.native_family_id,'device',d.device_id,
  'workspace',d.workspace_hash,'runtime',d.runtime_sha256,'child_budget',t.budget_micros,
  'child_deadline_epoch',extract(epoch FROM d.startup_deadline_at),'root_budget',root.budget_micros)::text,'UTF8')),'hex'));
END $$;
ALTER FUNCTION desktop_repair_workflow_source_core_224(uuid,boolean) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_workflow_source_core_224(uuid,boolean) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_workflow_source_core_224(uuid,boolean) TO cp_control;
CREATE FUNCTION desktop_repair_workflow_source_224(p_task uuid) RETURNS jsonb
 LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on
 AS $$ SELECT public.desktop_repair_workflow_source_core_224(p_task,false) $$;
ALTER FUNCTION desktop_repair_workflow_source_224(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_workflow_source_224(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_workflow_source_224(uuid) TO cp_control;
-- Finalization proof is private and cannot grant inference or continuation authority.
CREATE FUNCTION desktop_repair_workflow_finish_source_224(p_task uuid) RETURNS jsonb
 LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on
 AS $$ SELECT public.desktop_repair_workflow_source_core_224(p_task,true) $$;
ALTER FUNCTION desktop_repair_workflow_finish_source_224(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_workflow_finish_source_224(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_workflow_finish_source_224(uuid) TO cp_control;

CREATE FUNCTION desktop_repair_scope_224(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; r desktop_repair_continuations; source jsonb;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 IF t.id IS NULL THEN RETURN false; END IF;
 IF t.desktop_workflow_run_id IS NULL THEN RETURN public.desktop_repair_scope_223(p_task); END IF;
 source:=public.desktop_repair_workflow_source_224(p_task);
 IF source IS NULL THEN RETURN false; END IF;
 SELECT * INTO r FROM desktop_repair_continuations WHERE task_id=p_task;
 RETURN r.task_id IS NULL OR r.workflow_source IS NOT DISTINCT FROM source;
END $$;
ALTER FUNCTION desktop_repair_scope_224(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_scope_224(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_scope_224(uuid) TO cp_control;

-- Only the owning tenant/actor gets this boolean, never the private source.
CREATE FUNCTION desktop_repair_workflow_matches_224(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 IF t.id IS NULL THEN RETURN false; END IF;
 IF session_user<>'cp_control' AND (t.tenant_id IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid
  OR t.created_by IS DISTINCT FROM nullif(current_setting('app.actor_id',true),'')::uuid
  OR t.private_owner IS DISTINCT FROM t.created_by OR t.content_state<>'active') THEN RETURN false; END IF;
 RETURN public.desktop_repair_scope_224(p_task);
END $$;
ALTER FUNCTION desktop_repair_workflow_matches_224(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_workflow_matches_224(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_workflow_matches_224(uuid) TO cp_app,cp_control;

DO $derive$
DECLARE definition text; anchor text; replacement text;
BEGIN
 SELECT pg_get_functiondef('public.guard_desktop_repair_record_223()'::regprocedure) INTO definition;
 anchor:='FUNCTION public.guard_desktop_repair_record_223()';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL171 repair guard name mismatch'; END IF;
 definition:=replace(definition,anchor,'FUNCTION public.guard_desktop_repair_record_224()');
 anchor:='public.desktop_repair_scope_223';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>2 THEN RAISE EXCEPTION 'SQL171 repair scope mismatch'; END IF;
 definition:=replace(definition,anchor,'public.desktop_repair_scope_224');
 anchor:='RETURN NEW;';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL171 source guard mismatch'; END IF;
 replacement:='IF TG_OP=''INSERT'' AND (t.desktop_workflow_run_id IS NULL AND NEW.workflow_source IS NOT NULL
  OR t.desktop_workflow_run_id IS NOT NULL AND (NEW.workflow_source IS NULL OR NEW.workflow_source IS DISTINCT FROM public.desktop_repair_workflow_source_224(NEW.task_id))) THEN
   RAISE EXCEPTION ''Immutable exact workflow repair source required'' USING ERRCODE=''23514''; END IF;
 RETURN NEW;';
 definition:=replace(definition,anchor,replacement);
 EXECUTE definition;
END $derive$;
ALTER FUNCTION guard_desktop_repair_record_224() OWNER TO cp_control;
REVOKE ALL ON FUNCTION guard_desktop_repair_record_224() FROM PUBLIC,cp_app,cp_queue;
DROP TRIGGER desktop_repair_record_guard ON desktop_repair_continuations;
CREATE TRIGGER desktop_repair_record_guard BEFORE INSERT OR UPDATE OR DELETE ON desktop_repair_continuations
 FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_record_224();
