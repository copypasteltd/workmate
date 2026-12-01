"""Independent standard-library tests for round-206 documentation, never product tests.

All mutation is confined to TemporaryDirectory fixtures. Importing this file or the
builder neither reads production environment files nor starts a service/API/client.
Run only after the complete implementation batch, by the coordinating lead.
"""
from __future__ import annotations

import contextlib
import copy
import importlib.util
import io
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest import mock

MODULE_PATH = Path(__file__).resolve().parents[1] / "current_scope_206.py"
spec = importlib.util.spec_from_file_location("current_scope_206", MODULE_PATH)
scope = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scope)
REPO = MODULE_PATH.parents[2]


class Round206Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest, cls.review, cls.overlay, cls.inventory = scope.load_bundle(REPO)
        cls.srs = (REPO / scope.SRS).read_bytes().decode("utf-8")

    def fixture(self):
        temporary = tempfile.TemporaryDirectory(prefix="workmate-scope-206-")
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name)
        paths = list(scope.SOURCE_PATHS) + [
            (scope.PUBLISHED / "inputs/source-manifest.json").as_posix(),
            (scope.PUBLISHED / "inputs/scope-input.json").as_posix(),
            "docs/tools/current_scope_206.py",
            "docs/tools/tests/test_current_scope_206.py",
        ]
        for relative in paths:
            target = root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(REPO / relative, target)
        return root

    def validate(self, review=None, overlay=None):
        scope.validate_inputs(review or self.review, overlay or self.overlay, self.inventory, self.srs)

    def changed_review(self, rid, field, value):
        review = copy.deepcopy(self.review)
        next(row for row in review["requirements"] if row["id"] == rid)[field] = value
        return review

    def view(self):
        return scope.make_view(self.manifest, self.review, self.overlay, self.inventory)

    def receipt(self, root, rid="DEV-01", branch="desktop", prepublication=False):
        evidence = root / scope.PUBLISHED / "test-evidence.json"
        evidence.write_bytes(b'{"result":"fixture-only-passed"}\n')
        binding = {"branch": branch, "revision": "a" * 40, "version": "0.7.19"}
        if prepublication:
            binding = {"branch": "main", "version": "206", "mode": "generated_prepublication",
                       "baseline_revision": scope.BASELINE_REVISION, "files": []}
            for name in ("docs/tools/current_scope_206.py", "docs/tools/tests/test_current_scope_206.py"):
                raw = (root / name).read_bytes()
                binding["files"].append({"path": name, "bytes": len(raw), "sha256": scope.sha256(raw)})
        receipt = {
            "schema_version": 1, "round": 206,
            "verification_scope": "engineering_and_documentation_only", "full_acceptance_closed": False,
            "items": [{"id": rid, "status": "verified", "source_bindings": [binding],
                       "checks": [{"name": "fixture check; not actual product verification", "status": "passed",
                                   "evidence_path": evidence.relative_to(root).as_posix(),
                                   "sha256": scope.sha256(evidence.read_bytes())}]}],
        }
        path = root / scope.PUBLISHED / "final-verification.json"
        path.write_bytes(scope.json_bytes(receipt))
        return path, receipt

    def test_complete_id_sets_counts_and_no_completion_percentage(self):
        view = self.view()
        self.assertEqual(view["counts"], scope.EXPECTED_COUNTS)
        self.assertEqual({row["id"] for row in view["requirements"]}, scope.REQUIREMENT_IDS)
        self.assertNotIn("completion_percentage", view)
        self.assertTrue(all(row["mapping"]["view_group_ids"] for row in view["requirements"]))

    def test_origin_optional_and_mandatory_are_separate(self):
        rows = {row["id"]: row for row in self.view()["requirements"]}
        self.assertTrue(rows["REQ-059"]["optional"])
        self.assertFalse(rows["REQ-059"]["mandatory"])
        for rid in scope.SUGGESTION_IDS:
            self.assertFalse(rows[rid]["optional"])
            self.assertFalse(rows[rid]["mandatory"])
            self.assertFalse(rows[rid]["confirmed_scope"])
        self.assertTrue(rows["REQ-079"]["mandatory"])

    def test_095_original_accepted_retained_separate_from_full_scope(self):
        row = next(row for row in self.view()["requirements"] if row["id"] == "REQ-095")
        self.assertEqual(row["acceptance"]["original_bounded"]["status"], "accepted")
        self.assertFalse(row["acceptance"]["original_bounded"]["revoked"])
        self.assertFalse(row["acceptance"]["original_bounded"]["reexecuted_this_round"])
        self.assertEqual(row["acceptance"]["full_scope"]["status"], "open")
        self.assertFalse(row["acceptance"]["full_scope"]["closed_this_round"])

    def test_070_correction_preserves_office_history(self):
        rows = {row["id"]: row for row in self.view()["requirements"]}
        self.assertEqual(rows["REQ-070"]["historical"]["historical_remaining_scope"],
                         rows["REQ-068"]["historical"]["historical_remaining_scope"])
        remaining = rows["REQ-070"]["current"]["remaining"]
        for term in ["方案版本", "预览", "试运行", "发布", "复制", "权限验证"]:
            self.assertIn(term, remaining)
        self.assertNotEqual(remaining, rows["REQ-070"]["historical"]["historical_remaining_scope"])

    def test_group_current_and_status_are_verbatim_history(self):
        originals = {row["id"]: row for row in self.overlay["groups"]}
        for row in self.view()["groups"]:
            self.assertEqual(row["historical"]["current"], originals[row["id"]]["current"])
            self.assertEqual(row["historical"]["status"], originals[row["id"]]["status"])
            self.assertEqual(row["full_acceptance"]["status"], "open")

    def test_exact_fourteen_proposals_do_not_mutate_source_mapping(self):
        before = copy.deepcopy(self.overlay)
        view = self.view()
        proposed = {row["id"]: row["mapping"]["suggested_group_ids"] for row in view["requirements"]
                    if row["mapping"]["suggested_group_ids"]}
        self.assertEqual(proposed, scope.PROPOSED_MAPPINGS)
        self.assertEqual(self.overlay, before)

    def test_pending_statuses_and_open_external_decisions(self):
        view = self.view()
        work = {row["id"]: row for row in view["work_items"]}
        for rid in ("DEV-01", "DEV-02"):
            self.assertEqual(work[rid]["status"], "pending_unified_verification")
        for rid in ("DOC-01", "DOC-02"):
            self.assertEqual(work[rid]["status"], "implemented_pending_unified_verification")
        self.assertTrue(all(row["status"] == "open" for row in view["external_open_items"]))
        self.assertTrue(all(work[rid]["status"] == "open" for rid in view["decision_open_item_ids"]))
        self.assertTrue(all(not row["full_acceptance_closed"] for row in work.values()))

    def test_machine_independent_deterministic_generation(self):
        root = self.fixture()
        expected = scope.build_outputs(REPO)
        self.assertEqual(expected, scope.build_outputs(root))
        self.assertEqual(expected, scope.build_outputs(root))
        raw = expected["current-scope.json"]
        self.assertNotIn(str(REPO).encode(), raw)
        self.assertNotIn(str(root).encode(), raw)
        self.assertNotIn(b"D:\\", raw)

    def test_generator_never_reads_environment(self):
        # Poison access rather than relying on a real production environment being absent.
        with mock.patch("os.getenv", side_effect=AssertionError("environment access forbidden")):
            outputs = scope.build_outputs(REPO)
        self.assertIn("current-scope.md", outputs)

    def test_duplicate_or_missing_ids_fail(self):
        review = copy.deepcopy(self.review)
        review["requirements"][1]["id"] = "REQ-001"
        with self.assertRaises(scope.ScopeError):
            self.validate(review)
        review = copy.deepcopy(self.review)
        review["requirements"].pop()
        with self.assertRaises(scope.ScopeError):
            self.validate(review)

    def test_origin_optional_and_priority_promotions_fail(self):
        for rid, field, value in [("REQ-061", "origin", "existing_requirement"),
                                  ("REQ-059", "optional", False), ("REQ-059", "priority", "P0")]:
            with self.subTest(rid=rid, field=field), self.assertRaises(scope.ScopeError):
                self.validate(self.changed_review(rid, field, value))

    def test_095_acceptance_downgrade_fails(self):
        overlay = copy.deepcopy(self.overlay)
        next(row for row in overlay["requirements"] if row["id"] == "REQ-095")["historical_167_acceptance"] = "open"
        with self.assertRaises(scope.ScopeError):
            self.validate(overlay=overlay)

    def test_wrong_mappings_and_specification_lines_fail(self):
        for rid, field, value in [("REQ-070", "suggested_group_ids", ["07"]),
                                  ("REQ-001", "original_group_ids", []), ("REQ-001", "spec_line", 124)]:
            with self.subTest(rid=rid, field=field), self.assertRaises(scope.ScopeError):
                self.validate(self.changed_review(rid, field, value))

    def test_unapproved_mandatory_constraint_fails(self):
        review = copy.deepcopy(self.review)
        review["scope_constraints"][0]["mandatory"] = True
        with self.assertRaises(scope.ScopeError):
            self.validate(review)

    def test_206_automatic_verified_or_acceptance_promotion_fails(self):
        review = copy.deepcopy(self.review)
        review["work_items"][0]["status"] = "verified"
        with self.assertRaises(scope.ScopeError):
            self.validate(review)
        review = copy.deepcopy(self.review)
        review["work_items"][0]["full_acceptance_closed"] = True
        with self.assertRaises(scope.ScopeError):
            self.validate(review)

    def test_bound_205_source_sha_change_fails(self):
        root = self.fixture()
        path = root / scope.OVERLAY
        path.write_bytes(path.read_bytes() + b" ")
        with self.assertRaises(scope.ScopeError):
            scope.load_bundle(root)

    def test_frozen_206_input_hash_change_fails(self):
        root = self.fixture()
        path = root / scope.PUBLISHED / "inputs/scope-input.json"
        path.write_bytes(path.read_bytes().replace(b"REQ-001", b"REQ-999", 1))
        with self.assertRaises(scope.ScopeError):
            scope.load_bundle(root)

    def test_unsafe_evidence_paths_and_branch_binding_fail(self):
        for field, value in [("path", "../production.env"), ("path", "D:/production.env"),
                             ("branch", "not-real"), ("revision", "a" * 40), ("line_ranges", [[9, 2]])]:
            review = copy.deepcopy(self.review)
            review["requirements"][0]["evidence"][0][field] = value
            with self.subTest(field=field), self.assertRaises(scope.ScopeError):
                self.validate(review)

    def test_duplicate_keys_and_nonfinite_json_fail(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        path = Path(temporary.name) / "input.json"
        for raw in (b'{"id":1,"id":2}', b'{"x":NaN}'):
            path.write_bytes(raw)
            with self.assertRaises(scope.ScopeError):
                scope.read_json(path)

    def test_check_is_read_only_on_missing_and_drift(self):
        root = self.fixture()
        outputs = scope.build_outputs(root)
        target = root / scope.PUBLISHED / "test-check"
        with self.assertRaises(scope.ScopeError):
            scope.check_outputs(outputs, target)
        self.assertFalse(target.exists())
        scope.write_outputs(outputs, target)
        corrupted = target / "current-scope.md"
        corrupted.write_bytes(b"retain this original evidence")
        before = {name: (target / name).read_bytes() for name in outputs}
        with self.assertRaises(scope.ScopeError):
            scope.check_outputs(outputs, target)
        self.assertEqual(before, {name: (target / name).read_bytes() for name in outputs})

    def test_write_is_exclusive_for_batch_and_never_repairs_existing(self):
        root = self.fixture()
        outputs = scope.build_outputs(root)
        target = root / scope.PUBLISHED / "test-write"
        target.mkdir()
        original = target / "current-scope.md"
        original.write_bytes(b"published original")
        with self.assertRaises(scope.ScopeError):
            scope.write_outputs(outputs, target)
        self.assertEqual(original.read_bytes(), b"published original")
        self.assertFalse((target / "current-scope.json").exists())

    def test_write_then_check_preserves_mtimes_and_bytes(self):
        root = self.fixture()
        outputs = scope.build_outputs(root)
        target = root / scope.PUBLISHED / "test-exclusive"
        scope.write_outputs(outputs, target)
        before = {name: ((target / name).read_bytes(), (target / name).stat().st_mtime_ns) for name in outputs}
        scope.check_outputs(outputs, target)
        with self.assertRaises(scope.ScopeError):
            scope.write_outputs(outputs, target)
        self.assertEqual(before, {name: ((target / name).read_bytes(), (target / name).stat().st_mtime_ns) for name in outputs})

    def test_output_path_cannot_target_205_inputs_or_other_repository(self):
        root = self.fixture()
        for relative in ["docs/quality/integrated-round-205", "../other-repository",
                         "docs/quality/development-round-206/inputs", "docs/quality/development-round-206/inputs/sub"]:
            with self.subTest(relative=relative), self.assertRaises(scope.ScopeError):
                scope.output_directory(root, relative)

    def test_default_cli_checks_without_writing(self):
        root = self.fixture()
        with contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(scope.main(["--repo-root", str(root)]), 1)
        self.assertFalse((root / scope.PUBLISHED / "current-scope.json").exists())

    def test_cross_branch_links_pin_real_revision_not_main_src(self):
        view = self.view()
        row = next(row for row in view["requirements"] if row["id"] == "REQ-070")
        backend = next(e for e in row["evidence"] if e["branch"] == "backend")
        self.assertIn("/blob/" + self.review["baseline_heads"]["backend"] + "/src/solution-service.ts#L", backend["github_urls"][0])
        self.assertEqual(backend["github_branch"], "backend")
        self.assertIsNone(backend["repository_relative"])
        self.assertNotIn("/blob/main/src/", backend["github_urls"][0])

    def test_subdirectory_markdown_links_rebase(self):
        raw = scope.build_outputs(REPO, output_depth=1)["current-scope.md"].decode("utf-8")
        self.assertIn("<../../../../docs/", raw)
        self.assertIn("<../../../tools/current_scope_206.py>", raw)
        self.assertIn("<../inputs/scope-input.json>", raw)
        self.assertIn('<a id="req-070"></a>', raw)

    def test_default_does_not_autoload_final_verification(self):
        root = self.fixture()
        path = root / scope.PUBLISHED / "final-verification.json"
        path.write_bytes(b"not valid JSON; default must not read it")
        self.assertEqual(scope.build_outputs(root), scope.build_outputs(REPO))

    def test_explicit_receipt_verifies_only_named_engineering_item(self):
        root = self.fixture()
        path, _ = self.receipt(root)
        view = scope.apply_verification(self.view(), scope.load_verification(root, path))
        work = {row["id"]: row for row in view["work_items"]}
        self.assertEqual(work["DEV-01"]["status"], "verified")
        self.assertEqual(work["DEV-02"]["status"], "pending_unified_verification")
        self.assertTrue(all(not row["full_acceptance_closed"] for row in work.values()))
        self.assertTrue(all(row["acceptance"]["full_scope"]["status"] == "open" for row in view["requirements"]))
        self.assertTrue(all(row["status"] == "open" for row in view["external_open_items"]))
        self.assertTrue(all(work[rid]["status"] == "open" for rid in view["decision_open_item_ids"]))
        self.assertIn("显式固定回执", scope.render_markdown(view).decode("utf-8"))

    def test_dev02_requires_backend_not_desktop_or_delivery(self):
        root = self.fixture()
        path, receipt = self.receipt(root, rid="DEV-02", branch="backend")
        scope.load_verification(root, path)
        receipt["items"][0]["source_bindings"][0]["branch"] = "desktop"
        path.write_bytes(scope.json_bytes(receipt))
        with self.assertRaises(scope.ScopeError):
            scope.load_verification(root, path)

    def test_doc_receipt_accepts_exact_prepublication_hashes_without_self_commit(self):
        root = self.fixture()
        path, _ = self.receipt(root, rid="DOC-01", branch="main", prepublication=True)
        bound = scope.load_verification(root, path)
        self.assertEqual(bound["receipt"]["items"][0]["source_bindings"][0]["mode"], "generated_prepublication")
        source = root / "docs/tools/current_scope_206.py"
        source.write_bytes(source.read_bytes() + b"\n# changed source\n")
        with self.assertRaises(scope.ScopeError):
            scope.load_verification(root, path)

    def test_full_acceptance_failed_check_and_decision_receipts_rejected(self):
        for mutation in ("full", "failed", "decision", "hash"):
            root = self.fixture()
            path, receipt = self.receipt(root)
            if mutation == "full":
                receipt["full_acceptance_closed"] = True
            elif mutation == "failed":
                receipt["items"][0]["checks"][0]["status"] = "failed"
            elif mutation == "decision":
                receipt["items"][0]["id"] = "DEC-01"
            else:
                receipt["items"][0]["checks"][0]["sha256"] = "0" * 64
            path.write_bytes(scope.json_bytes(receipt))
            with self.subTest(mutation=mutation), self.assertRaises(scope.ScopeError):
                scope.load_verification(root, path)

    def test_verified_cli_cannot_overwrite_pending_published_view(self):
        root = self.fixture()
        path, _ = self.receipt(root)
        with contextlib.redirect_stderr(io.StringIO()):
            result = scope.main(["--repo-root", str(root), "--write", "--verification-evidence", str(path)])
        self.assertEqual(result, 1)
        self.assertFalse((root / scope.PUBLISHED / "current-scope.json").exists())


if __name__ == "__main__":
    unittest.main()
