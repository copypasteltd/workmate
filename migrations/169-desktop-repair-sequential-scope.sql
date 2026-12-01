-- Extend only ordinary, completed same-session ancestry. SQL168 stays intact.
-- Application code locks proven sequential ancestors root->leaf before the child;
-- this predicate only reads, so the trigger never takes a child->ancestor row lock.
CREATE FUNCTION desktop_repair_scope_211(p_task uuid) RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on AS $$
DECLARE t tasks; d desktop_executions; a tasks; e desktop_executions; r reservations;
 next_id uuid; seen uuid[]; depth integer:=0; j jsonb; k text; v jsonb;
BEGIN
 SELECT * INTO t FROM tasks WHERE id=p_task;
 SELECT * INTO d FROM desktop_executions WHERE task_id=p_task;
 IF t.id IS NULL OR d.task_id IS NULL OR t.execution_location<>'desktop' OR t.attempt<>1 OR d.startup_attempt<>1
  OR t.private_owner IS DISTINCT FROM t.created_by OR t.created_by IS DISTINCT FROM d.actor_id
  OR t.tenant_id IS DISTINCT FROM d.tenant_id OR t.project_id IS DISTINCT FROM d.project_id THEN RETURN false; END IF;
 a:=t; e:=d; seen:=ARRAY[t.id];
 LOOP
  IF a.conversation_id IS NOT NULL OR a.execution_location<>'desktop' THEN RETURN false; END IF;
  -- Include every current special-lineage column, including native workflow origin.
  FOREACH j IN ARRAY ARRAY[to_jsonb(a),to_jsonb(e)] LOOP
   FOR k,v IN SELECT key,value FROM jsonb_each(j) LOOP
    IF k~'workflow|group|team|geo|solution|handoff|schedule|revision|dispatch' AND v<>'null'::jsonb THEN RETURN false; END IF;
   END LOOP;
  END LOOP;
  IF EXISTS(SELECT 1 FROM jsonb_object_keys(a.input_context) AS x(key)
    WHERE key~'workflow|group|team|geo|solution|handoff|schedule|revision|dispatch') THEN RETURN false; END IF;
  next_id:=a.parent_id;
  IF next_id IS NULL THEN RETURN true; END IF;
  IF depth>=64 OR next_id=ANY(seen) THEN RETURN false; END IF;
  seen:=array_append(seen,next_id); depth:=depth+1;
  SELECT * INTO a FROM tasks WHERE id=next_id;
  SELECT * INTO e FROM desktop_executions WHERE task_id=next_id;
  SELECT * INTO r FROM reservations WHERE task_id=next_id;
  IF a.id IS NULL OR e.task_id IS NULL OR r.task_id IS NULL OR a.status<>'succeeded'
   OR a.content_state<>'active' OR a.cancel_requested OR e.state<>'finished'
   OR NOT public.task_content_sources_available(a.id)
   OR ROW(a.tenant_id,a.project_id,a.private_owner,a.created_by,a.role_key,a.role_hash)
    IS DISTINCT FROM ROW(t.tenant_id,t.project_id,t.private_owner,t.created_by,t.role_key,t.role_hash)
   OR ROW(e.tenant_id,e.project_id,e.actor_id,e.native_family_id,e.device_id,e.local_session_id,e.workspace_hash,e.runtime_sha256)
    IS DISTINCT FROM ROW(d.tenant_id,d.project_id,d.actor_id,d.native_family_id,d.device_id,d.local_session_id,d.workspace_hash,d.runtime_sha256)
   OR r.tenant_id IS DISTINCT FROM a.tenant_id OR r.amount_micros<>a.budget_micros
   OR a.charged_micros<0 OR a.charged_micros>r.amount_micros
   OR NOT (r.status='settled' AND a.charged_micros>0 OR r.status='released' AND a.charged_micros=0) THEN RETURN false; END IF;
 END LOOP;
END $$;
ALTER FUNCTION desktop_repair_scope_211(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_scope_211(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_scope_211(uuid) TO cp_control;

-- Derive a NEW guard from the installed SQL168 guard, with fail-closed unique anchors.
-- Preserve every identity/proof/budget/expiry/monotonicity check and the old function.
DO $derive$
DECLARE definition text; anchor text; replacement text;
BEGIN
 SELECT pg_get_functiondef('public.guard_desktop_repair_record()'::regprocedure) INTO definition;
 anchor:='FUNCTION public.guard_desktop_repair_record()';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN
  RAISE EXCEPTION 'SQL169 repair guard name anchor mismatch'; END IF;
 definition:=replace(definition,anchor,'FUNCTION public.guard_desktop_repair_record_211()');
 anchor:='t.parent_id IS NOT NULL';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN
  RAISE EXCEPTION 'SQL169 repair parent anchor mismatch'; END IF;
 definition:=replace(definition,anchor,'NOT public.desktop_repair_scope_211(t.id)');
 anchor:='RETURN NEW;';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN
  RAISE EXCEPTION 'SQL169 repair transition anchor mismatch'; END IF;
 replacement:='IF NEW.state<>''closed'' AND NOT public.desktop_repair_scope_211(NEW.task_id) THEN
  RAISE EXCEPTION ''Unsupported sequential repair scope'' USING ERRCODE=''23514''; END IF;
 RETURN NEW;';
 definition:=replace(definition,anchor,replacement);
 EXECUTE definition;
END $derive$;
ALTER FUNCTION guard_desktop_repair_record_211() OWNER TO cp_control;
REVOKE ALL ON FUNCTION guard_desktop_repair_record_211() FROM PUBLIC,cp_app,cp_queue;
DROP TRIGGER desktop_repair_record_guard ON desktop_repair_continuations;
CREATE TRIGGER desktop_repair_record_guard BEFORE INSERT OR UPDATE OR DELETE ON desktop_repair_continuations
 FOR EACH ROW EXECUTE FUNCTION guard_desktop_repair_record_211();
-- No grants change: app remains SELECT-only, control retains writes. SQL133 untouched.
