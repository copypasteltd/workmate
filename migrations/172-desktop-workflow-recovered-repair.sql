-- Compose the installed ordinary workflow-child and verified-startup recovery
-- contracts. SQL001-171 and source1 proof bytes stay intact.
DO $derive$
DECLARE definition text; anchor text; replacement text;
BEGIN
 SELECT pg_get_functiondef('public.desktop_repair_workflow_source_core_224(uuid,boolean)'::regprocedure) INTO definition;
 anchor:='FUNCTION public.desktop_repair_workflow_source_core_224(';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN
  RAISE EXCEPTION 'SQL172 workflow source core name mismatch'; END IF;
 definition:=replace(definition,anchor,'FUNCTION public.desktop_repair_workflow_source_core_225(');
 anchor:='d.startup_attempt<>1';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN
  RAISE EXCEPTION 'SQL172 workflow startup source mismatch'; END IF;
 replacement:='(d.startup_attempt NOT IN(1,2) OR (d.startup_attempt=2 AND public.desktop_repair_startup_source_223(t.id) IS NOT TRUE))';
 definition:=replace(definition,anchor,replacement);
 -- Only the private hash payload gains recovery identity. The outward workflow
 -- source stays seven fields; startup1 hashes are exactly the installed171 hash.
 anchor:='jsonb_build_object(''source'',source,';
 IF (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 THEN
  RAISE EXCEPTION 'SQL172 workflow recovery digest mismatch'; END IF;
 replacement:='jsonb_build_object(''source'',CASE WHEN d.startup_attempt=1 THEN source ELSE source||jsonb_build_object(''startup_recovery_sha256'',
  public.desktop_repair_recovery_digest_223(t.id,coalesce((SELECT saved.source_fencing_token FROM desktop_repair_continuations saved WHERE saved.task_id=t.id),t.fencing_token))) END,';
 definition:=replace(definition,anchor,replacement);
 EXECUTE definition;
END $derive$;
ALTER FUNCTION desktop_repair_workflow_source_core_225(uuid,boolean) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_workflow_source_core_225(uuid,boolean) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_workflow_source_core_225(uuid,boolean) TO cp_control;

CREATE OR REPLACE FUNCTION desktop_repair_workflow_source_224(p_task uuid) RETURNS jsonb
 LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on
 AS $$ SELECT public.desktop_repair_workflow_source_core_225(p_task,false) $$;
ALTER FUNCTION desktop_repair_workflow_source_224(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_workflow_source_224(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_workflow_source_224(uuid) TO cp_control;
CREATE OR REPLACE FUNCTION desktop_repair_workflow_finish_source_224(p_task uuid) RETURNS jsonb
 LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,public SET row_security=on
 AS $$ SELECT public.desktop_repair_workflow_source_core_225(p_task,true) $$;
ALTER FUNCTION desktop_repair_workflow_finish_source_224(uuid) OWNER TO cp_control;
REVOKE ALL ON FUNCTION desktop_repair_workflow_finish_source_224(uuid) FROM PUBLIC,cp_app,cp_queue;
GRANT EXECUTE ON FUNCTION desktop_repair_workflow_finish_source_224(uuid) TO cp_control;
-- Existing INSERT/transition guards still freeze source_startup_attempt, recovery
-- digest, workflow source, original budget/deadline, one permit and one turn.
-- No startup recovery guard, row privilege or fee-reservation function changes.
