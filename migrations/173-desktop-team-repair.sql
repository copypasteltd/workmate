-- SQL173 / development-226: ordinary approved native team, original startup1 only.
-- The migration runner owns the transaction. SQL001-172 and startup_source_223 stay intact.
-- team_source is a safe owner projection; the private identity payload never leaves a function.
ALTER TABLE desktop_repair_continuations ADD COLUMN team_source jsonb
 CHECK(team_source IS NULL OR (jsonb_typeof(team_source)='object'
  AND team_source ?& ARRAY['group_id','run_id','coordinator_task_id','task_id','step_key','definition_sha256','version','source_sha256']
  AND (team_source-ARRAY['group_id','run_id','coordinator_task_id','task_id','step_key','definition_sha256','version','source_sha256'])='{}'::jsonb
  AND team_source->>'definition_sha256' ~ '^[a-f0-9]{64}$'
  AND team_source->>'source_sha256' ~ '^[a-f0-9]{64}$'));

CREATE FUNCTION desktop_repair_team_source_core_226(p_task uuid,p_finalizing boolean) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions; r agent_group_runs; g agent_groups;
 v agent_group_versions; approval agent_group_preflights; c tasks; cd desktop_executions;
 n agent_group_nodes; atask tasks; ad desktop_executions; hold reservations;
 saved desktop_repair_continuations; definition jsonb; coordinator jsonb; dependencies text[];
 dependency_ids jsonb; source jsonb; payload jsonb; j jsonb; k text; x jsonb;
 allocation numeric; assigned numeric:=0; seen integer:=0; target_session uuid;
BEGIN
 -- Read-only: callers take the shared run lock BEFORE the target task lock.
 -- No governance-parent task lock may be acquired from this predicate.
 SELECT * INTO t FROM tasks WHERE id=p_task;
 SELECT * INTO d FROM desktop_executions WHERE task_id=p_task;
 IF t.id IS NULL OR d.task_id IS NULL OR t.agent_group_run_id IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO r FROM agent_group_runs WHERE id=t.agent_group_run_id;
 SELECT * INTO g FROM agent_groups WHERE id=r.group_id;
 SELECT * INTO v FROM agent_group_versions WHERE group_id=r.group_id AND version=r.group_version;
 SELECT * INTO approval FROM agent_group_preflights WHERE id=r.preflight_id;
 SELECT * INTO c FROM tasks WHERE id=r.coordinator_task_id;
 SELECT * INTO cd FROM desktop_executions WHERE task_id=r.coordinator_task_id;
 SELECT * INTO saved FROM desktop_repair_continuations WHERE task_id=p_task;
 IF p_finalizing IS NULL OR r.id IS NULL OR g.id IS NULL OR v.group_id IS NULL OR approval.id IS NULL
  OR c.id IS NULL OR cd.task_id IS NULL OR t.execution_location<>'desktop' OR t.mode<>'execute'
  OR t.attempt<>1 OR t.status NOT IN('running','needs_input') OR t.cancel_requested OR t.content_state<>'active'
  OR t.private_owner IS DISTINCT FROM t.created_by
  OR ROW(d.tenant_id,d.project_id,d.actor_id) IS DISTINCT FROM ROW(t.tenant_id,t.project_id,t.created_by)
  OR d.startup_attempt<>1 OR d.startup_protocol IS DISTINCT FROM 'desktop-startup-recovery-v1'
  OR d.startup_state IS DISTINCT FROM 'turn_admitted' OR d.startup_turn_key IS NULL OR d.startup_contract_sha256 IS NULL
  OR d.repair_protocol IS DISTINCT FROM 'desktop-repair-continuation-v1'
  OR t.lease_until IS NULL OR t.lease_until<=clock_timestamp()
  OR d.credential_expires_at IS NULL OR d.credential_expires_at<=clock_timestamp()
  OR d.startup_deadline_at IS NULL OR d.startup_deadline_at<=clock_timestamp()
  OR r.execution_location<>'desktop' OR r.state<>'running' OR r.content_state<>'active'
  OR r.deadline_at<=clock_timestamp() OR r.retention_expires_at<=clock_timestamp()
  OR ROW(r.tenant_id,r.project_id,r.created_by,r.private_owner,r.conversation_id)
    IS DISTINCT FROM ROW(t.tenant_id,t.project_id,t.created_by,t.private_owner,t.conversation_id)
  OR r.conversation_id IS NULL OR g.content_state<>'active' OR g.state<>'active'
  OR ROW(g.tenant_id,g.project_id) IS DISTINCT FROM ROW(r.tenant_id,r.project_id)
  OR v.erased_at IS NOT NULL OR v.sha256 IS DISTINCT FROM r.definition->>'group_version_hash'
  OR ROW(v.tenant_id,v.project_id) IS DISTINCT FROM ROW(r.tenant_id,r.project_id)
  OR approval.erased_at IS NOT NULL OR approval.execution_location<>'desktop'
  OR ROW(approval.group_id,approval.group_version,approval.tenant_id,approval.project_id,approval.created_by)
    IS DISTINCT FROM ROW(r.group_id,r.group_version,r.tenant_id,r.project_id,r.created_by)
  OR approval.definition IS DISTINCT FROM r.definition OR approval.definition_hash IS DISTINCT FROM r.definition_hash
  OR approval.approved_budget_micros IS DISTINCT FROM r.approved_budget_micros
  OR approval.native_binding IS DISTINCT FROM r.native_binding
  OR r.created_at<approval.created_at OR r.created_at>=approval.expires_at
  OR r.native_binding IS NULL OR d.local_session_id IS NULL OR cd.local_session_id IS NULL
  OR d.device_id IS NULL OR d.native_family_id IS NULL OR d.workspace_hash IS NULL OR d.runtime_sha256 IS NULL
  OR r.definition->>'execution_location' IS DISTINCT FROM 'desktop'
  OR r.definition->'approved_budget_micros' IS DISTINCT FROM to_jsonb(r.approved_budget_micros)
  OR r.definition->'max_parallelism' IS DISTINCT FROM to_jsonb(r.max_parallelism)
  OR jsonb_typeof(r.definition->'nodes') IS DISTINCT FROM 'array'
  OR jsonb_typeof(r.definition->'coordinator') IS DISTINCT FROM 'object'
  OR NOT EXISTS(SELECT 1 FROM conversations cv WHERE cv.id=r.conversation_id
    AND ROW(cv.tenant_id,cv.project_id,cv.created_by) IS NOT DISTINCT FROM ROW(r.tenant_id,r.project_id,r.created_by)
    AND cv.content_state='active' AND NOT cv.archived)
  OR NOT EXISTS(SELECT 1 FROM reservations h WHERE h.task_id=t.id AND h.tenant_id=t.tenant_id
    AND h.status='reserved' AND h.amount_micros=t.budget_micros)
  OR public.task_content_sources_available(t.id) IS NOT TRUE
  OR public.task_content_sources_available(c.id) IS NOT TRUE THEN RETURN NULL; END IF;
 IF p_finalizing THEN
  -- This phase proves final settlement only; it cannot admit another turn or tool.
  IF d.state IS DISTINCT FROM 'stopping' OR d.repair_state IS DISTINCT FROM 'closed'
   OR d.client_report->>'status' IS DISTINCT FROM 'completed' OR saved.task_id IS NULL
   OR saved.state IS DISTINCT FROM 'closed' OR saved.team_source IS NULL THEN RETURN NULL; END IF;
 ELSE
  IF d.state NOT IN('running','repair_suspending','repair_pending') OR d.repair_state='closed' THEN RETURN NULL; END IF;
 END IF;
 IF saved.task_id IS NOT NULL AND (saved.source_startup_attempt<>1 OR saved.source_startup_recovery_sha256 IS NOT NULL
  OR saved.workflow_source IS NOT NULL OR saved.original_budget_micros<>t.budget_micros
  OR saved.contract_sha256 IS DISTINCT FROM d.startup_contract_sha256
  OR saved.deadline_at<=clock_timestamp()
  OR ROW(saved.tenant_id,saved.project_id,saved.actor_id,saved.native_family_id,saved.device_id,saved.local_session_id,saved.workspace_hash,saved.runtime_sha256)
    IS DISTINCT FROM ROW(t.tenant_id,t.project_id,t.created_by,d.native_family_id,d.device_id,d.local_session_id,d.workspace_hash,d.runtime_sha256)) THEN RETURN NULL; END IF;
 coordinator:=r.definition->'coordinator';
 IF c.parent_id IS NOT NULL OR c.agent_group_run_id IS DISTINCT FROM r.id OR c.agent_group_node_key IS DISTINCT FROM 'coordinator'
  OR c.execution_location<>'desktop' OR c.mode<>'execute' OR c.content_state<>'active' OR c.cancel_requested
  OR ROW(c.tenant_id,c.project_id,c.created_by,c.private_owner,c.conversation_id)
    IS DISTINCT FROM ROW(r.tenant_id,r.project_id,r.created_by,r.private_owner,r.conversation_id)
  OR c.role_key IS DISTINCT FROM coordinator->>'role_key' OR c.role_key IS DISTINCT FROM 'assistant'
  OR c.role_hash IS DISTINCT FROM coordinator->>'role_hash' OR c.title IS DISTINCT FROM coordinator->>'title'
  OR c.prompt IS DISTINCT FROM coordinator->>'prompt' OR c.input_context IS DISTINCT FROM coordinator->'context'
  OR to_jsonb(c.budget_micros) IS DISTINCT FROM coordinator->'budget_micros'
  OR ROW(cd.tenant_id,cd.project_id,cd.actor_id) IS DISTINCT FROM ROW(r.tenant_id,r.project_id,r.created_by)
  OR cd.local_session_id::text IS DISTINCT FROM r.native_binding->>'local_session_id'
  OR NOT EXISTS(SELECT 1 FROM reservations h WHERE h.task_id=c.id AND h.tenant_id=c.tenant_id
    AND h.status='reserved' AND h.amount_micros=c.budget_micros) THEN RETURN NULL; END IF;
 FOREACH j IN ARRAY ARRAY[to_jsonb(d),to_jsonb(cd)] LOOP
  IF j->>'device_id' IS DISTINCT FROM r.native_binding->>'device_id'
   OR j->>'native_family_id' IS DISTINCT FROM r.native_binding->>'native_family_id'
   OR j->>'workspace_hash' IS DISTINCT FROM r.native_binding->>'workspace_hash'
   OR j->>'runtime_sha256' IS DISTINCT FROM r.native_binding->>'runtime_sha256' THEN RETURN NULL; END IF;
 END LOOP;
 IF t.agent_group_node_key='coordinator' THEN
  IF t.id IS DISTINCT FROM c.id OR t.parent_id IS NOT NULL THEN RETURN NULL; END IF;
  definition:=coordinator; target_session:=cd.local_session_id;
 ELSE
  SELECT * INTO n FROM agent_group_nodes WHERE run_id=r.id AND step_key=t.agent_group_node_key AND task_id=t.id;
  IF n.run_id IS NULL OR n.state IS DISTINCT FROM 'active' OR t.parent_id IS DISTINCT FROM c.id
   OR c.id=t.id OR c.attempt<>0 OR c.status NOT IN('paused','queued') OR cd.state IS DISTINCT FROM 'prepared'
   OR cd.startup_attempt<>0 OR cd.repair_state IS DISTINCT FROM 'none' THEN RETURN NULL; END IF;
  definition:=n.body; target_session:=n.native_local_session_id;
 END IF;
 IF t.role_key IS DISTINCT FROM definition->>'role_key' OR t.role_hash IS DISTINCT FROM definition->>'role_hash'
  OR t.role_key='workflow-consultant' OR t.title IS DISTINCT FROM definition->>'title'
  OR t.prompt IS DISTINCT FROM definition->>'prompt' OR t.input_context IS DISTINCT FROM definition->'context'
  OR to_jsonb(t.budget_micros) IS DISTINCT FROM definition->'budget_micros'
  OR d.local_session_id IS DISTINCT FROM target_session OR jsonb_typeof(definition->'depends_on') IS DISTINCT FROM 'array'
  OR t.input_context->>'agent_id' IS DISTINCT FROM definition->>'agent_id'
  OR t.input_context->>'agent_version' IS DISTINCT FROM definition->>'agent_version' THEN RETURN NULL; END IF;
 dependencies:=ARRAY(SELECT jsonb_array_elements_text(definition->'depends_on'));
 -- Validate the COMPLETE approved allocation graph, not mutable run revision/cost/progress in its digest.
 allocation:=c.budget_micros; assigned:=c.budget_micros;
 FOR n IN SELECT * FROM agent_group_nodes WHERE run_id=r.id ORDER BY position LOOP
  seen:=seen+1;
  j:=r.definition->'nodes'->n.position;
  IF j IS NULL OR n.body IS DISTINCT FROM j OR n.step_key IS DISTINCT FROM j->>'key'
   OR ROW(n.tenant_id,n.project_id) IS DISTINCT FROM ROW(r.tenant_id,r.project_id)
   OR n.agent_id::text IS DISTINCT FROM j->>'agent_id' OR n.agent_version::text IS DISTINCT FROM j->>'agent_version'
   OR n.role_key IS DISTINCT FROM j->>'role_key' OR n.role_hash IS DISTINCT FROM j->>'role_hash'
   OR to_jsonb(n.budget_micros) IS DISTINCT FROM j->'budget_micros' OR to_jsonb(n.depends_on) IS DISTINCT FROM j->'depends_on'
   OR n.state IN('failed','cancelled') THEN RETURN NULL; END IF;
  allocation:=allocation+n.budget_micros;
  IF n.task_id IS NULL THEN
   IF n.state<>'pending' OR n.step_key=ANY(dependencies) OR t.id=c.id THEN RETURN NULL; END IF;
  ELSE
   SELECT * INTO atask FROM tasks WHERE id=n.task_id;
   SELECT * INTO ad FROM desktop_executions WHERE task_id=n.task_id;
   SELECT * INTO hold FROM reservations WHERE task_id=n.task_id;
   IF atask.id IS NULL OR ad.task_id IS NULL OR hold.task_id IS NULL OR n.state='pending'
    OR atask.agent_group_run_id IS DISTINCT FROM r.id OR atask.agent_group_node_key IS DISTINCT FROM n.step_key
    OR atask.parent_id IS DISTINCT FROM c.id OR atask.execution_location<>'desktop' OR atask.mode<>'execute'
    OR ROW(atask.tenant_id,atask.project_id,atask.created_by,atask.private_owner,atask.conversation_id)
      IS DISTINCT FROM ROW(r.tenant_id,r.project_id,r.created_by,r.private_owner,r.conversation_id)
    OR atask.content_state<>'active' OR atask.cancel_requested OR atask.status IN('failed','cancelled','reconciling')
    OR atask.attempt NOT IN(0,1) OR (atask.status='succeeded' AND (atask.attempt<>1 OR ad.startup_attempt<>1))
    OR atask.role_key IS DISTINCT FROM n.role_key OR atask.role_hash IS DISTINCT FROM n.role_hash
    OR atask.input_context IS DISTINCT FROM n.body->'context' OR atask.title IS DISTINCT FROM n.body->>'title'
    OR atask.prompt IS DISTINCT FROM n.body->>'prompt' OR atask.budget_micros IS DISTINCT FROM n.budget_micros
    OR hold.tenant_id IS DISTINCT FROM r.tenant_id OR hold.amount_micros IS DISTINCT FROM n.budget_micros
    OR atask.charged_micros<0 OR atask.charged_micros>n.budget_micros
    OR ROW(ad.tenant_id,ad.project_id,ad.actor_id) IS DISTINCT FROM ROW(r.tenant_id,r.project_id,r.created_by)
    OR ad.local_session_id IS DISTINCT FROM n.native_local_session_id OR ad.startup_attempt NOT IN(0,1)
    OR ad.device_id::text IS DISTINCT FROM r.native_binding->>'device_id'
    OR ad.native_family_id::text IS DISTINCT FROM r.native_binding->>'native_family_id'
    OR ad.workspace_hash IS DISTINCT FROM r.native_binding->>'workspace_hash'
    OR ad.runtime_sha256 IS DISTINCT FROM r.native_binding->>'runtime_sha256'
    OR public.task_content_sources_available(atask.id) IS NOT TRUE THEN RETURN NULL; END IF;
   assigned:=assigned+n.budget_micros;
   IF atask.status='succeeded' THEN
    IF ad.state<>'finished' OR ad.client_report->>'status' IS DISTINCT FROM 'completed'
     OR NOT (hold.status='settled' AND atask.charged_micros>0 OR hold.status='released' AND atask.charged_micros=0) THEN RETURN NULL; END IF;
   ELSIF hold.status<>'reserved' OR n.state<>'active' THEN RETURN NULL; END IF;
   IF (n.step_key=ANY(dependencies) OR t.id=c.id) AND
    (n.state<>'succeeded' OR atask.status<>'succeeded' OR ad.state<>'finished') THEN RETURN NULL; END IF;
  END IF;
 END LOOP;
 IF seen<>jsonb_array_length(r.definition->'nodes') OR seen<1 OR seen>16
  OR allocation>r.approved_budget_micros OR assigned>allocation
  OR EXISTS(SELECT 1 FROM unnest(dependencies) key LEFT JOIN agent_group_nodes dep ON dep.run_id=r.id AND dep.step_key=key
    WHERE dep.task_id IS NULL OR dep.state IS DISTINCT FROM 'succeeded')
  OR EXISTS(SELECT 1 FROM tasks extra WHERE extra.agent_group_run_id=r.id AND extra.id<>c.id
    AND NOT EXISTS(SELECT 1 FROM agent_group_nodes node WHERE node.run_id=r.id AND node.task_id=extra.id)) THEN RETURN NULL; END IF;
 -- Every retained agent version must still be a current available source, even for an unstarted sibling.
 FOR j IN SELECT value FROM jsonb_array_elements(r.definition->'nodes') UNION ALL SELECT coordinator LOOP
  IF NOT EXISTS(SELECT 1 FROM agents a JOIN agent_versions av ON av.agent_id=a.id AND av.version=(j->>'agent_version')::integer
    JOIN agent_group_members gm ON gm.group_id=r.group_id AND gm.group_version=r.group_version AND gm.agent_id=a.id AND gm.agent_version=av.version
    WHERE a.id=(j->>'agent_id')::uuid AND a.tenant_id=r.tenant_id AND a.project_id=r.project_id AND a.content_state='active'
     AND to_jsonb(av)->>'erased_at' IS NULL AND av.body->>'kernel'='codex'
     AND av.body->>'role_key'=j->>'role_key' AND av.body->>'role_hash'=j->>'role_hash'
     AND gm.is_coordinator=(j->>'key'='coordinator')) THEN RETURN NULL; END IF;
 END LOOP;
 -- Only the two original team columns are allowed. The original agent context is NOT a new lineage.
 FOREACH j IN ARRAY ARRAY[to_jsonb(t)-ARRAY['agent_group_run_id','agent_group_node_key'],to_jsonb(c)-ARRAY['agent_group_run_id','agent_group_node_key'],to_jsonb(d),to_jsonb(cd)] LOOP
  FOR k,x IN SELECT key,value FROM jsonb_each(j) LOOP
   IF k~'workflow|group|team|geo|solution|handoff|schedule|revision|dispatch|persistence' AND x<>'null'::jsonb THEN RETURN NULL; END IF;
  END LOOP;
 END LOOP;
 FOREACH j IN ARRAY ARRAY[t.input_context,c.input_context,definition->'context',coordinator->'context'] LOOP
  IF EXISTS(SELECT 1 FROM jsonb_object_keys(j) key WHERE key~'workflow|group|team|geo|solution|handoff|schedule|revision|dispatch|persistence') THEN RETURN NULL; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM jsonb_each(to_jsonb(r)) a(key,value)
  WHERE key~'workflow|geo|solution|handoff|schedule|dispatch|persistence|event_trigger' AND value<>'null'::jsonb) THEN RETURN NULL; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('step_key',dep.step_key,'task_id',dep.task_id) ORDER BY dep.position),'[]'::jsonb)
  INTO dependency_ids FROM agent_group_nodes dep WHERE dep.run_id=r.id AND dep.step_key=ANY(dependencies);
 source:=jsonb_build_object('group_id',r.group_id,'run_id',r.id,'coordinator_task_id',c.id,'task_id',t.id,
  'step_key',t.agent_group_node_key,'definition_sha256',r.definition_hash,'version',r.group_version);
 -- Private stable approved identity only. NEVER add run revision, mutable lease/cost,
 -- target state, sibling assignment/progress or an entire runtime row here.
 payload:=jsonb_build_object('source',source,'approval_id',approval.id,'definition',r.definition,'group_version_sha256',v.sha256,
  'owner',r.created_by,'tenant',r.tenant_id,'project',r.project_id,'conversation',r.conversation_id,
  'actor_auth_version',r.actor_auth_version,'native_binding',r.native_binding,'target_definition',definition,
  'dependencies',dependency_ids,'target_contract',d.startup_contract_sha256,'target_startup_turn',d.startup_turn_key,
  'target_session',d.local_session_id,'coordinator_session',cd.local_session_id,'task_input',t.input_context,
  'target_budget',t.budget_micros,'coordinator_budget',c.budget_micros,'approved_budget',r.approved_budget_micros);
 RETURN source||jsonb_build_object('source_sha256',encode(sha256(convert_to(payload::text,'UTF8')),'hex'));
END $$;
ALTER FUNCTION desktop_repair_team_source_core_226(uuid,boolean) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_team_source_core_226(uuid,boolean) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_team_source_core_226(uuid,boolean) TO cp_control;

CREATE FUNCTION desktop_repair_team_source_226(p_task uuid) RETURNS jsonb
 LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on
 AS $$ SELECT public.desktop_repair_team_source_core_226(p_task,false) $$;
ALTER FUNCTION desktop_repair_team_source_226(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_team_source_226(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_team_source_226(uuid) TO cp_control;

CREATE FUNCTION desktop_repair_scope_226(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; saved desktop_repair_continuations; source jsonb;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 IF t.id IS NULL THEN RETURN false; END IF;
 IF t.agent_group_run_id IS NULL THEN RETURN public.desktop_repair_scope_224(p_task); END IF;
 source:=public.desktop_repair_team_source_226(p_task);
 IF source IS NULL THEN RETURN false; END IF;
 SELECT * INTO saved FROM desktop_repair_continuations WHERE task_id=p_task;
 RETURN saved.task_id IS NULL OR saved.team_source IS NOT DISTINCT FROM source;
END $$;
ALTER FUNCTION desktop_repair_scope_226(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_scope_226(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_scope_226(uuid) TO cp_control;

CREATE FUNCTION desktop_repair_team_source_valid_226(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 IF t.id IS NULL OR t.agent_group_run_id IS NULL THEN RETURN false; END IF;
 IF session_user<>'cp_control' AND (t.tenant_id IS DISTINCT FROM nullif(current_setting('app.tenant_id',true),'')::uuid
  OR t.created_by IS DISTINCT FROM nullif(current_setting('app.actor_id',true),'')::uuid
  OR t.private_owner IS DISTINCT FROM t.created_by OR t.content_state<>'active') THEN RETURN false; END IF;
 RETURN public.desktop_repair_scope_226(p_task);
END $$;
ALTER FUNCTION desktop_repair_team_source_valid_226(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_team_source_valid_226(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_team_source_valid_226(uuid) TO cp_app,cp_control;

CREATE FUNCTION desktop_repair_team_finish_valid_226(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE saved desktop_repair_continuations; source jsonb;
BEGIN
 SELECT * INTO saved FROM desktop_repair_continuations WHERE task_id=p_task;
 IF saved.task_id IS NULL OR saved.state<>'closed' OR saved.team_source IS NULL THEN RETURN false; END IF;
 source:=public.desktop_repair_team_source_core_226(p_task,true);
 RETURN source IS NOT NULL AND saved.team_source IS NOT DISTINCT FROM source;
END $$;
ALTER FUNCTION desktop_repair_team_finish_valid_226(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_team_finish_valid_226(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_team_finish_valid_226(uuid) TO cp_control;

-- Derive from the installed guard224; fail closed on every exact unique anchor.
-- Source1 helper223 and every historical guard are retained without alteration.
DO $derive$
DECLARE definition text; anchor text; replacement text;
BEGIN
 SELECT pg_get_functiondef('public.guard_desktop_repair_record_224()'::regprocedure) INTO definition;
 anchor:='FUNCTION public.guard_desktop_repair_record_224()';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL173 repair guard name mismatch'; END IF;
 definition:=replace(definition,anchor,'FUNCTION public.guard_desktop_repair_record_226()');
 anchor:='public.desktop_repair_scope_224';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>2 THEN RAISE EXCEPTION 'SQL173 repair scope mismatch'; END IF;
 definition:=replace(definition,anchor,'public.desktop_repair_scope_226');
 -- Replacing only scope would leave SQL168's independent conversation/group veto.
 -- Both exceptions require the CURRENT exact approved team proof, never just a non-null marker.
 anchor:='t.conversation_id IS NOT NULL';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL173 conversation veto mismatch'; END IF;
 definition:=replace(definition,anchor,'(t.conversation_id IS NOT NULL AND NOT public.desktop_repair_team_source_valid_226(t.id))');
 anchor:='t.agent_group_run_id IS NOT NULL';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL173 group veto mismatch'; END IF;
 definition:=replace(definition,anchor,'(t.agent_group_run_id IS NOT NULL AND NOT public.desktop_repair_team_source_valid_226(t.id))');
 anchor:='RETURN NEW;';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'SQL173 team source insert mismatch'; END IF;
 replacement:='IF TG_OP=''INSERT'' AND (t.agent_group_run_id IS NULL AND NEW.team_source IS NOT NULL
  OR t.agent_group_run_id IS NOT NULL AND (NEW.source_startup_attempt<>1 OR NEW.source_startup_recovery_sha256 IS NOT NULL
   OR NEW.workflow_source IS NOT NULL OR NEW.team_source IS NULL
   OR NEW.team_source IS DISTINCT FROM public.desktop_repair_team_source_226(NEW.task_id))) THEN
   RAISE EXCEPTION ''Immutable exact original native team repair source required'' USING ERRCODE=''23514''; END IF;
 RETURN NEW;';
 definition:=replace(definition,anchor,replacement);
 EXECUTE definition;
END $derive$;
ALTER FUNCTION guard_desktop_repair_record_226() OWNER TO cp_control;
REVOKE ALL ON FUNCTION guard_desktop_repair_record_226() FROM PUBLIC,cp_app,cp_queue;
DROP TRIGGER desktop_repair_record_guard ON desktop_repair_continuations;
CREATE TRIGGER desktop_repair_record_guard BEFORE INSERT OR UPDATE OR DELETE ON desktop_repair_continuations
 FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_record_226();
-- Inherited to_jsonb(OLD/NEW) immutability includes team_source automatically.
-- Existing owner RLS SELECT intentionally remains valid: team_source contains safe8keys only.
-- No new reservations, no privilege-wide SELECT abort, no startup/dispatch authority changes.
