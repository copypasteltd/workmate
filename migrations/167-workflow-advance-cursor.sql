-- Scheduling metadata only: checking a run is not a business execution lease.
-- Do not mutate workflow_runs timestamps/revisions or exclude waiting children.
CREATE TABLE workflow_advance_checks (
 run_id uuid PRIMARY KEY REFERENCES workflow_runs(id) ON DELETE CASCADE,
 checked_at timestamptz NOT NULL
);
ALTER TABLE workflow_advance_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_advance_checks FORCE ROW LEVEL SECURITY;
CREATE POLICY workflow_advance_checks_control ON workflow_advance_checks TO cp_control USING(true) WITH CHECK(true);
REVOKE ALL ON workflow_advance_checks FROM PUBLIC,cp_app,cp_queue;
GRANT SELECT,INSERT,UPDATE,DELETE ON workflow_advance_checks TO cp_control;
INSERT INTO schema_migrations(version) VALUES(167);
