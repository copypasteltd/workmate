#!/usr/bin/env python3
"""Rebuild the additive round-206 scope view using only Python's standard library.

No imports from product packages, environment reads, network, subprocesses or tests.
--check is read-only. --write creates BOTH files exclusively, and never overwrites.
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import sys
from pathlib import Path, PurePosixPath
from urllib.parse import quote

SCHEMA_VERSION = 1
ROUND = 206
BASELINE_REVISION = "5bfcc568b1313484ce51182bd81229eed4376d30"
PUBLISHED = Path("docs/quality/development-round-206")
OVERLAY = "docs/quality/integrated-round-205/requirements-overlay.json"
INVENTORY = "docs/quality/integrated-round-205/requirements-inventory.json"
SRS = "docs/requirements/01-srs.md"
SOURCE_PATHS = {OVERLAY, INVENTORY, SRS}
REQUIREMENT_IDS = {f"REQ-{n:03d}" for n in range(1, 103)}
GROUP_IDS = {f"{n:02d}" for n in range(1, 33)}
SUGGESTION_IDS = {f"REQ-{n:03d}" for n in range(61, 73)}
PROPOSED_MAPPINGS = {
    "REQ-059": ["14", "19", "24", "29"],
    "REQ-061": ["18", "22", "27", "30"],
    "REQ-062": ["08", "20", "30"],
    "REQ-063": ["07", "22", "23", "30"],
    "REQ-064": ["08", "20", "29"],
    "REQ-065": ["20", "22", "30"],
    "REQ-066": ["08", "18", "19", "20", "27"],
    "REQ-067": ["18", "19", "30"],
    "REQ-068": ["09", "10", "30"],
    "REQ-069": ["17", "18", "24", "30"],
    "REQ-070": ["08", "13", "20", "29"],
    "REQ-071": ["13", "18", "19", "20"],
    "REQ-072": ["17", "18", "28", "30"],
    "REQ-079": ["08", "20", "29"],
}
BRANCHES = {"main", "docs", "backend", "web", "desktop", "extension", "admin", "delivery"}
CONSTRAINT_IDS = {"SIGNING", "SMTP", "MACOS", "STORE", "CMS", "OPEN_ECOSYSTEM"}
EXPECTED_COUNTS = {
    "all_records": 102,
    "confirmed_mandatory": 89,
    "confirmed_open_historical": 88,
    "bounded_accepted_historical": 1,
    "unconfirmed_design_suggestions": 12,
    "optional": 1,
    "groups": 32,
    "original_unmapped_requirements": 14,
    "new_suggested_mappings": 14,
    "currently_unmapped": 0,
}


class ScopeError(ValueError):
    """An input, provenance, scope or immutable-output constraint failed."""


def require(condition, message):
    if not condition:
        raise ScopeError(message)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def strict_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"duplicate JSON key: {key}")
        result[key] = value
    return result


def reject_constant(value):
    raise ScopeError(f"non-finite JSON number: {value}")


def read_json(path):
    try:
        return json.loads(path.read_bytes().decode("utf-8"),
                          object_pairs_hook=strict_object, parse_constant=reject_constant)
    except (UnicodeError, json.JSONDecodeError) as error:
        raise ScopeError(f"invalid UTF-8 JSON: {path.name}: {error}") from error


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n").encode("utf-8")


def safe_relative(path):
    require(isinstance(path, str) and bool(path), "relative path is required")
    parsed = PurePosixPath(path)
    require(not parsed.is_absolute() and ".." not in parsed.parts and
            "\\" not in path and ":" not in path and "\x00" not in path,
            f"unsafe relative path: {path}")
    require(str(parsed) == path and not path.startswith("."), f"non-canonical relative path: {path}")
    return parsed


def inside(base, relative):
    parsed = safe_relative(relative)
    base = base.resolve()
    candidate = base.joinpath(*parsed.parts).resolve()
    require(candidate.is_relative_to(base), f"path escapes selected repository: {relative}")
    return candidate


def index_rows(rows, expected_ids, label):
    require(isinstance(rows, list), f"{label}: expected an array")
    require(all(isinstance(row, dict) and isinstance(row.get("id"), str) for row in rows),
            f"{label}: each row needs an ID")
    ids = [row["id"] for row in rows]
    require(len(ids) == len(set(ids)), f"{label}: duplicate ID")
    require(set(ids) == expected_ids, f"{label}: incorrect ID set")
    return {row["id"]: row for row in rows}


def verify_file(base, record):
    require(isinstance(record, dict), "manifest file entry must be an object")
    path = inside(base, record["path"])
    require(path.is_file(), f"missing bound file: {record['path']}")
    raw = path.read_bytes()
    require(type(record.get("bytes")) is int and len(raw) == record["bytes"],
            f"source byte length mismatch: {record['path']}")
    require(re.fullmatch(r"[0-9a-f]{64}", record.get("sha256", "")) is not None,
            "invalid source SHA-256")
    require(sha256(raw) == record["sha256"], f"source SHA-256 mismatch: {record['path']}")
    return path


def validate_evidence(evidence, heads, label):
    require(isinstance(evidence, list) and evidence, f"{label}: evidence is required")
    for item in evidence:
        require(item.get("branch") in BRANCHES, f"{label}: unrecognized source branch")
        safe_relative(item.get("path"))
        require(item.get("revision") == heads[item["branch"]], f"{label}: unbound evidence revision")
        require(bool(item.get("claim")) and bool(item.get("evidence_scope")), f"{label}: evidence scope missing")
        ranges = item.get("line_ranges")
        require(isinstance(ranges, list) and ranges, f"{label}: source lines missing")
        for span in ranges:
            require(isinstance(span, list) and len(span) == 2 and
                    all(type(n) is int and n > 0 for n in span) and span[1] >= span[0],
                    f"{label}: invalid source line range")


def scope_identity(row):
    # optional:false alone is never enough to turn an expanded suggestion mandatory.
    if row["optional"]:
        return "optional_existing_requirement", False
    if row["origin"] == "expanded_design_suggestion":
        return "unconfirmed_design_suggestion", False
    return "confirmed_mandatory", True


def validate_inputs(review, overlay, inventory, srs_text):
    require(review.get("schema_version") == SCHEMA_VERSION and review.get("round") == ROUND,
            "incorrect 206 input schema/round")
    require(overlay.get("stage") == 205 and inventory.get("stage") == 205, "baseline must remain round 205")
    heads = review.get("baseline_heads", {})
    require(set(heads) == BRANCHES and heads.get("main") == BASELINE_REVISION,
            "incorrect baseline branch identities")
    require(all(re.fullmatch(r"[0-9a-f]{40}", value or "") for value in heads.values()),
            "invalid baseline commit identity")
    current = index_rows(review.get("requirements"), REQUIREMENT_IDS, "206 requirements")
    original = index_rows(overlay.get("requirements"), REQUIREMENT_IDS, "205 requirements")
    inv = index_rows(inventory.get("requirements"), REQUIREMENT_IDS, "205 inventory")
    groups = index_rows(review.get("groups"), GROUP_IDS, "206 groups")
    old_groups = index_rows(overlay.get("groups"), GROUP_IDS, "205 groups")
    index_rows(inventory.get("groups"), GROUP_IDS, "205 inventory groups")
    lines = srs_text.splitlines()
    unmapped = set()
    for rid in sorted(REQUIREMENT_IDS):
        row, old = current[rid], original[rid]
        expected_origin = "expanded_design_suggestion" if rid in SUGGESTION_IDS else "existing_requirement"
        require(row.get("origin") == old.get("origin") == expected_origin, f"{rid}: origin changed")
        require(type(row.get("optional")) is bool and row["optional"] == old.get("optional") == (rid == "REQ-059"),
                f"{rid}: optional identity changed")
        require(row.get("priority") in {"P0", "P1", "P2"}, f"{rid}: priority missing")
        if rid == "REQ-059":
            require(row["priority"] == "P2", "REQ-059 must stay P2 optional")
        original_ids = old.get("current_group_references")
        require(isinstance(original_ids, list) and len(original_ids) == len(set(original_ids)) and
                set(original_ids) <= GROUP_IDS, f"{rid}: invalid original mapping")
        require(row.get("original_group_ids") == original_ids, f"{rid}: original mappings changed")
        require(row.get("suggested_group_ids") == PROPOSED_MAPPINGS.get(rid, []),
                f"{rid}: invalid proposed mapping")
        if not original_ids:
            unmapped.add(rid)
        else:
            require(all(rid in old_groups[gid]["requirements"] for gid in original_ids),
                    f"{rid}: asymmetric original group mapping")
        require(old.get("historical_167_acceptance") == ("accepted" if rid == "REQ-095" else "open"),
                f"{rid}: original acceptance changed")
        require(inv[rid].get("original_remaining") == old.get("historical_remaining_scope"),
                f"{rid}: baseline remaining differs between original sources")
        spec_line = row.get("spec_line")
        require(type(spec_line) is int and 0 < spec_line <= len(lines), f"{rid}: invalid specification line")
        require(f"| {rid} | {row['priority']} | {row['spec']} |" == lines[spec_line - 1],
                f"{rid}: specification or line mismatch")
        for field in ("title", "mapping_note", "current_status", "implemented", "remaining", "owner"):
            require(isinstance(row.get(field), str) and bool(row[field].strip()), f"{rid}: missing {field}")
        require(isinstance(row.get("close_criteria"), list) and row["close_criteria"] and
                all(isinstance(value, str) and value.strip() for value in row["close_criteria"]),
                f"{rid}: closure criteria missing")
        validate_evidence(row.get("evidence"), heads, rid)
    require(unmapped == set(PROPOSED_MAPPINGS), "expected exactly 14 original unmapped rows")
    require(original["REQ-070"]["historical_remaining_scope"] == original["REQ-068"]["historical_remaining_scope"],
            "DOC-02 historical mismatch binding changed")
    correction = review.get("doc02", {})
    require(correction.get("current_remaining") == current["REQ-070"]["remaining"], "DOC-02 current text mismatch")
    require(correction.get("acceptance_dimensions") ==
            ["version", "preview", "trial", "acceptance", "publication", "copy", "authorization"],
            "DOC-02 solution acceptance dimensions changed")
    require(all(word in current["REQ-070"]["remaining"] for word in ["方案版本", "预览", "试运行", "发布", "复制", "权限验证"]),
            "DOC-02 must describe the solution lifecycle, not the old Office paragraph")
    require(current["REQ-070"]["remaining"] != original["REQ-070"]["historical_remaining_scope"],
            "DOC-02 must preserve historical text separately")
    for gid, group in groups.items():
        for field in ("title", "current_status", "owner"):
            require(bool(group.get(field)), f"group {gid}: missing {field}")
        for field in ("implemented", "remaining", "close_criteria"):
            require(isinstance(group.get(field), list) and group[field], f"group {gid}: missing {field}")
        validate_evidence(group.get("evidence"), heads, f"group {gid}")
    work = index_rows(review.get("work_items"),
                      {"DEV-01", "DEV-02", "DOC-01", "DOC-02"} | {f"DEC-{n:02d}" for n in range(1, 7)}, "206 work")
    for wid, row in work.items():
        expected = ("pending_unified_verification" if wid.startswith("DEV-") else
                    "implemented_pending_unified_verification" if wid.startswith("DOC-") else "open")
        require(row.get("status") == expected and row.get("full_acceptance_closed") is False,
                f"{wid}: verification or full acceptance was overstated")
        require(set(row.get("group_ids", [])) <= GROUP_IDS and row.get("group_ids"), f"{wid}: invalid groups")
        validate_evidence(row.get("evidence"), heads, wid)
    external = index_rows(review.get("external_items"), {f"B{n:02d}" for n in range(1, 13)}, "external items")
    for bid, row in external.items():
        require(row.get("status") == "open", f"{bid}: external condition cannot auto-close")
        require(set(row.get("group_ids", [])) <= GROUP_IDS and row.get("group_ids"), f"{bid}: invalid groups")
        require(all(row.get(field) for field in ("actor", "condition", "close_criteria")), f"{bid}: owner/closure missing")
    constraints = index_rows(review.get("scope_constraints"), CONSTRAINT_IDS, "scope exclusions/decisions")
    require(all(row.get("mandatory") is False for row in constraints.values()),
            "signature/SMTP/macOS/store/CMS/ecosystem cannot become mandatory")
    policy = review.get("evidence_policy", {})
    for field in ("reviewed_runtime", "product_tests_run_this_round", "services_started",
                  "business_model_api_calls", "virtualization", "default_environment_reads"):
        require(policy.get(field) is False, f"206 evidence cannot claim execution: {field}")
    require(review.get("review_date") == "2026-12-01", "review date must be explicit and fixed")


def load_bundle(repo_root):
    repo_root = Path(repo_root).resolve()
    inputs = repo_root / PUBLISHED / "inputs"
    manifest = read_json(inputs / "source-manifest.json")
    require(manifest.get("schema_version") == 1 and manifest.get("round") == ROUND,
            "incorrect manifest schema/round")
    require(manifest.get("baseline_main_revision") == BASELINE_REVISION, "incorrect manifest baseline")
    records = manifest.get("source_files", [])
    require(len(records) == 3 and {item.get("path") for item in records} == SOURCE_PATHS,
            "source manifest must bind only the three committed authoritative sources")
    for record in records:
        require(record.get("revision") == BASELINE_REVISION, "incorrect source revision")
        verify_file(repo_root, record)
    records = manifest.get("input_files", [])
    require(len(records) == 1 and records[0].get("path") == "scope-input.json", "incorrect input manifest")
    review = read_json(verify_file(inputs, records[0]))
    overlay = read_json(repo_root / OVERLAY)
    inventory = read_json(repo_root / INVENTORY)
    srs_text = (repo_root / SRS).read_bytes().decode("utf-8")
    validate_inputs(review, overlay, inventory, srs_text)
    return manifest, review, overlay, inventory


def normalized_evidence(item):
    result = copy.deepcopy(item)
    result["github_branch"] = item["branch"]
    # Pin line numbers to the reviewed commit; a future branch move cannot misdirect them.
    result["github_urls"] = [
        "https://github.com/copypasteltd/workmate/blob/" + item["revision"] + "/" +
        quote(item["path"], safe="/") + f"#L{start}" + (f"-L{end}" if end != start else "")
        for start, end in item["line_ranges"]
    ]
    result["repository_relative"] = item["path"] if item["branch"] == "main" else None
    return result


def historical_updates(old, group=False):
    updates = []
    rounds = sorted({int(match.group(1)) for key in old
                     if (match := re.match(r"round(\d+)_", key))})
    for round_number in rounds:
        if group:
            prefix = f"round{round_number}_"
            data = {key[len(prefix):]: copy.deepcopy(value)
                    for key, value in old.items() if key.startswith(prefix)}
        else:
            data = copy.deepcopy(old.get(f"round{round_number}_overlay", []))
        updates.append({"round": round_number, "evidence_scope": "historical_repository_overlay_not_rerun", "data": data})
    return updates


def make_view(manifest, review, overlay, inventory):
    old_requirements = {row["id"]: row for row in overlay["requirements"]}
    old_groups = {row["id"]: row for row in overlay["groups"]}
    work = copy.deepcopy(review["work_items"])
    for row in work:
        row["verification"] = "not_run_by_implementer; lead_unified_batch_required"
        row["evidence"] = [normalized_evidence(item) for item in row["evidence"]]
    groups = []
    for row in sorted(review["groups"], key=lambda item: item["id"]):
        gid = row["id"]
        old = old_groups[gid]
        refs = {item["id"] for item in review["requirements"]
                if gid in item["original_group_ids"] + item["suggested_group_ids"]}
        group = copy.deepcopy(row)
        group["original_requirement_ids"] = copy.deepcopy(old["requirements"])
        group["view_requirement_ids"] = sorted(refs)
        group["historical"] = {"status": old["status"], "current": old["current"],
                               "to_close": old["to_close"], "updates": historical_updates(old, group=True)}
        group["full_acceptance"] = {"status": "open", "closed_this_round": False,
                                    "scope": "original_complete_professional_external_operational_matrix"}
        group["development_round_206"] = [item["id"] for item in work if gid in item["group_ids"]]
        group["latest_updates"] = [item for item in group["historical"]["updates"] if item["round"] == 205] + [
            {"round": 206, "evidence_scope": "implementation_pending_unified_verification",
             "update": "新增单一当前视图；DOC-01/02实现待统一验证；DEV-01/02等待验证；外部/决策与完整验收不自动关闭。"}]
        group["evidence"] = [normalized_evidence(item) for item in row["evidence"]]
        groups.append(group)
    group_index = {item["id"]: item for item in groups}
    requirements = []
    for row in sorted(review["requirements"], key=lambda item: item["id"]):
        rid, old = row["id"], old_requirements[row["id"]]
        identity, mandatory = scope_identity(row)
        mapping = row["original_group_ids"] or row["suggested_group_ids"]
        associated_work = [item for item in work if set(mapping) & set(item["group_ids"])]
        requirement = {
            "id": rid, "title": row["title"], "priority": row["priority"], "origin": row["origin"],
            "optional": row["optional"], "mandatory": mandatory, "confirmed_scope": mandatory,
            "scope_identity": identity,
            "scope_decision": "confirmed_requirement" if mandatory else
                              "optional_enablement_and_cost_required" if row["optional"] else "unconfirmed_suggestion",
            "spec": row["spec"], "spec_line": row["spec_line"],
            "mapping": {"original_group_ids": row["original_group_ids"],
                        "suggested_group_ids": row["suggested_group_ids"], "view_group_ids": mapping,
                        "status": "suggested_not_scope_confirmation" if row["suggested_group_ids"] else "original",
                        "note": row["mapping_note"]},
            "owner": row["owner"],
            "acceptance": {
                "original_bounded": {"status": old["historical_167_acceptance"],
                                     "scope": "original_TC-095_twelve_conditions" if rid == "REQ-095" else "original_requirement",
                                     "reexecuted_this_round": False, "revoked": False},
                "full_scope": {"status": "open", "closed_this_round": False,
                               "original_TC095_acceptance_retained": rid == "REQ-095",
                               "scope": "independent_platform_operational_SLA_and_other_requirements" if rid == "REQ-095"
                                        else "original_full_acceptance_or_conditional_scope_not_signed_off"},
            },
            "current": {"status": row["current_status"], "implemented": row["implemented"],
                        "remaining": row["remaining"], "close_criteria": row["close_criteria"],
                        "evidence_scope": review["evidence_policy"]["mode"],
                        "runtime_reverified_this_round": False},
            "development_round_206": {
                "status": "pending_unified_verification" if any(item["id"].startswith("DEV-") for item in associated_work)
                          else "documentation_implemented_pending_unified_verification",
                "work_item_ids": [item["id"] for item in associated_work],
                "does_not_close_full_acceptance": True,
            },
            "external_open_item_ids": [item["id"] for item in review["external_items"]
                                       if set(mapping) & set(item["group_ids"])],
            "decision_open_item_ids": [item["id"] for item in associated_work if item["id"].startswith("DEC-")],
            "historical": {key: copy.deepcopy(value) for key, value in old.items()
                           if key not in {"id", "module", "origin", "optional"}},
            "updates": historical_updates(old),
            "evidence": [normalized_evidence(item) for item in row["evidence"]],
        }
        requirement["group_evidence_ids"] = list(mapping)
        requirement["latest_updates"] = [item for item in requirement["updates"] if item["round"] == 205] + [
            {"round": 206, "status": requirement["development_round_206"]["status"],
             "update": "DOC-02仅纠正本视图remaining，Office原文保存在historical；范围仍未确认。" if rid == "REQ-070" else
                       "REQ-095原十二条件accepted维持；本轮未复验，组级开放不抵销。" if rid == "REQ-095" else
                       "新视图建议映射不改变origin/optional/mandatory或历史验收。" if rid in PROPOSED_MAPPINGS else
                       "叠加205原记录与206开发状态；工程开发状态不等同完整验收。",
             "evidence_scope": "new_documentation_implementation_not_acceptance"}]
        requirements.append(requirement)
    counts = {
        "all_records": len(requirements),
        "confirmed_mandatory": sum(item["mandatory"] for item in requirements),
        "confirmed_open_historical": sum(item["mandatory"] and item["acceptance"]["original_bounded"]["status"] == "open"
                                           for item in requirements),
        "bounded_accepted_historical": sum(item["acceptance"]["original_bounded"]["status"] == "accepted" for item in requirements),
        "unconfirmed_design_suggestions": sum(item["scope_identity"] == "unconfirmed_design_suggestion" for item in requirements),
        "optional": sum(item["optional"] for item in requirements), "groups": len(groups),
        "original_unmapped_requirements": sum(not item["mapping"]["original_group_ids"] for item in requirements),
        "new_suggested_mappings": sum(bool(item["mapping"]["suggested_group_ids"]) for item in requirements),
        "currently_unmapped": sum(not item["mapping"]["view_group_ids"] for item in requirements),
    }
    require(counts == EXPECTED_COUNTS, "derived count invariants failed")
    return {
        "schema_version": SCHEMA_VERSION, "round": ROUND, "review_date": review["review_date"],
        "view_kind": "additive_current_scope_not_full_acceptance", "counts": counts,
        "scope_definitions": {
            "confirmed_scope": "Current mandatory confirmed scope only; 89 rows. Optional enablement and 12 expanded suggestions are not silently confirmed.",
            "origin": "Original source identity retained independently from optional and mandatory.",
            "mandatory": "existing_requirement AND optional:false; never inferred from priority or optional:false alone.",
            "historical": "Original 205 values remain verbatim; groups.status/current describe the historical baseline, not live state.",
            "accepted": "REQ-095 original twelve-condition bounded acceptance remains accepted; no rerun or downgrade.",
            "development": "Implemented/closed engineering or documentation does not close full external/professional/production acceptance.",
            "mapping": "14 new-view mappings are proposals for traceability, not scope approval or edits to 205.",
        },
        "baseline": {"stage": 205, "main_revision": BASELINE_REVISION,
                     "branch_revisions": review["baseline_heads"], "source_files": manifest["source_files"],
                     "portable_input_files": manifest["input_files"]},
        "evidence_policy": review["evidence_policy"], "scope_constraints": review["scope_constraints"],
        "requirements": requirements, "groups": groups, "work_items": work,
        "external_open_items": copy.deepcopy(review["external_items"]),
        "decision_open_item_ids": [item["id"] for item in work if item["id"].startswith("DEC-")],
        "doc02": copy.deepcopy(review["doc02"]),
        "refutations": [{**item, "evidence": [normalized_evidence(e) for e in item["evidence"]]}
                        for item in review["refutations"]],
        "generation": {"tool": "docs/tools/current_scope_206.py", "deterministic": True,
                       "timestamps_or_machine_paths_embedded": False, "environment_reads": False,
                       "check_overwrites": False, "write_policy": "exclusive_create_both_outputs_only"},
    }


def md(value):
    return str(value).replace("|", "&#124;").replace("\r\n", "\n").replace("\n", "<br>")


def evidence_markdown(item):
    parts = []
    for (start, end), url in zip(item["line_ranges"], item["github_urls"]):
        span = str(start) if start == end else f"{start}–{end}"
        if item["branch"] == "main":
            # current-scope.md lives at docs/quality/development-round-206.
            target = "../../../" + item["path"] + f"#L{start}" + (f"-L{end}" if end != start else "")
        else:
            target = url
        parts.append(f"[{md(item['branch'])}/{md(item['path'])}:{span}](<{target}>)")
    return ", ".join(parts) + " — " + md(item["claim"])


def render_markdown(view):
    counts = view["counts"]
    verified_ids = [row["id"] for row in view["work_items"] if row["status"] == "verified"]
    status_note = ("- 显式固定回执仅将这些工程/文档项标为verified：" + ", ".join(verified_ids) +
                   "；其余待统一验证，所有外部/决策与full验收仍开放。") if verified_ids else \
                  "- DEV-01/DEV-02：等待lead统一验证；DOC-01/DOC-02：实现待统一验证。所有外部/决策事项仍开放。"
    lines = [
        "# 206 当前范围视图 / Current scope", "",
        "> 自动派生视图；保留205全部历史，非新全量验收。生成日期来自冻结输入，不读取系统时间、production环境或本机analysis。", "",
        "- 102条全部保留：89项确认必需（88历史open + REQ-095原十二条件accepted）、12条未确认设计建议、1项P2 optional。",
        "- 32组保留；14条原空映射仅在新视图提出建议，未更改205原映射，当前索引无空映射。",
        status_note,
        "- 工程开发closed不等于full验收；REQ-095原有界accepted不降级，不用组级false抵销。",
        "- 195 Linux Office、195/203拖入/粘贴/@、196七标签、198目录等为已记载增量，旧194 current/status不得作实时结论。",
        "- 19角色/50 Skills目录、12/12代表样例与至少12专业合格分开；未配置真实服务不是没有适配器。",
        "- 205四文件公网完整下载仅限其显式QA路径，不代表默认HTTP2/直连/DNS故障转移、安装或全产品。", "",
        "## 证据与可重建边界", "",
        f"- 静态复核日：{view['review_date']}；main基线：{view['baseline']['main_revision']}。",
        "- 基础审阅的部署事实仅来自2026-11-06仓库回执；实施者未运行现网检查、产品测试、服务、业务模型API或虚拟化。若显式附lead回执，只提升该回执的工程/文档范围。",
        "- 跨组件源码链接使用对应真实分支所审阅commit固定行号，不把main下不存在的src路径拼成相对链接。",
        "- 字段confirmed_scope指当前确认必需范围；origin、optional、mandatory独立记录，P0/P1不自动确认扩展建议。",
        "- [机器视图](<current-scope.json>) · [冻结输入](<inputs/scope-input.json>) · [来源SHA清单](<inputs/source-manifest.json>) · [生成器](<../../tools/current_scope_206.py>) · [独立测试源码](<../../tools/tests/test_current_scope_206.py>)。", "",
        "| 计数口径 | 数量 |", "| --- | ---: |",
    ]
    lines += [f"| {key} | {value} |" for key, value in counts.items()]
    lines += ["", "## 206开发、文档与决策台账", "",
              "| ID | 事项 | 状态 | 责任人 | 收口标准（不代表完整验收） |",
              "| --- | --- | --- | --- | --- |"]
    for row in view["work_items"]:
        lines.append(f"| {row['id']} | {md(row['title'])} | {row['status']} | {md(row['owner'])} | {md(row['close_criteria'])} |")
    lines += ["", "## 不提升为必修的边界", "",
              "| 范围 | 当前身份 | 说明 |", "| --- | --- | --- |"]
    for row in view["scope_constraints"]:
        lines.append(f"| {row['id']} | {row['status']}；mandatory=false | {md(row['note'])} |")
    lines += ["", "## 外部条件仍开放", "",
              "| ID | 条件/责任人 | 完成证据 | 状态 |", "| --- | --- | --- | --- |"]
    for row in view["external_open_items"]:
        lines.append(f"| {row['id']} | {md(row['title'])}：{md(row['condition'])}<br>{md(row['actor'])} | {md(row['close_criteria'])} | {row['status']} |")
    lines += ["", "## 14条新视图建议映射", "",
              "仅用于追溯；REQ-059始终optional，061–072始终未确认建议，REQ-079仍为确认必需。", "",
              "| ID | 范围身份 | 原映射 | 新建议组 |", "| --- | --- | --- | --- |"]
    for row in view["requirements"]:
        if row["mapping"]["suggested_group_ids"]:
            lines.append(f"| [{row['id']}](#{row['id'].lower()}) | {row['scope_identity']} | [] | {', '.join(row['mapping']['suggested_group_ids'])} |")
    lines += ["", "## DOC-02：REQ-070纠正", "", view["doc02"]["current_remaining"], "",
              "原画布/Office段逐字保存在JSON historical.historical_remaining_scope及205原记录；不是静默删改历史，不是发现方案代码缺失。", "",
              "## 32组当前索引", "",
              "| 组 | 当前结论 | 完整验收 | 本轮事项 |", "| --- | --- | --- | --- |"]
    for row in view["groups"]:
        lines.append(f"| [{row['id']} {md(row['title'])}](#group-{row['id']}) | {md(row.get('current_summary') or row['current_status'])} | open | {', '.join(row['development_round_206']) or '无新增工程项'} |")
    lines += ["", "## 102条完整需求", ""]
    for row in view["requirements"]:
        accepted = row["acceptance"]["original_bounded"]
        mapping = row["mapping"]
        lines += [f'<a id="{row["id"].lower()}"></a>', "", f"### {row['id']} {row['title']}", "",
                  f"- 身份：origin={row['origin']}；optional={str(row['optional']).lower()}；mandatory={str(row['mandatory']).lower()}；confirmed_scope={str(row['confirmed_scope']).lower()}；{row['scope_identity']}。",
                  f"- 原规格：{md(row['spec'])}",
                  f"- 映射：原[{', '.join(mapping['original_group_ids'])}]；建议[{', '.join(mapping['suggested_group_ids'])}]；{mapping['status']}。",
                  f"- 当前：{md(row['current']['status'])}", f"- 已有实现/记载：{md(row['current']['implemented'])}",
                  f"- 当前remaining：{md(row['current']['remaining'])}",
                  f"- 原有界验收：{accepted['status']}（{accepted['scope']}；本轮未复跑，未撤销）；独立完整范围仍open。",
                  f"- 206：{row['development_round_206']['status']}；{', '.join(row['development_round_206']['work_item_ids']) or '无新工程开发项'}；不关闭full验收。",
                  f"- 责任人：{md(row['owner'])}；外部[{', '.join(row['external_open_item_ids'])}]；决策[{', '.join(row['decision_open_item_ids'])}]。",
                  "- 收口标准：" + "；".join(md(value) for value in row["current"]["close_criteria"]),
                  "- 最新updates：205原增量见原记录，206：" + row["latest_updates"][-1]["update"],
                  "- 历史原文：" + md(row["historical"]["historical_remaining_scope"]),
                  "- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。"]
        lines += ["  - " + evidence_markdown(item) for item in row["evidence"]]
        lines.append("")
    lines += ["## 组级证据与保留的历史", ""]
    for row in view["groups"]:
        lines += [f"### Group-{row['id']}", "", f"**{row['title']}** — {md(row['current_status'])}", "",
                  f"- 当前责任：{md(row['owner'])}；full验收open；外部[{', '.join(row['blocker_ids'])}]。",
                  f"- 历史status（原文）：{md(row['historical']['status'])}",
                  f"- 历史current（原文）：{md(row['historical']['current'])}",
                  "- 当前remaining：" + "；".join(md(value) for value in row["remaining"]),
                  "- 收口：" + "；".join(md(value) for value in row["close_criteria"])]
        lines += ["  - " + evidence_markdown(item) for item in row["evidence"]]
        lines.append("")
    lines += ["## 复建与只读核对", "", "在main仓库根目录执行（实施者未运行；交lead整批验证）：", "", "~~~sh",
              "python docs/tools/current_scope_206.py --check",
              "python -m unittest discover -s docs/tools/tests -p test_current_scope_206.py",
              "# 若需对比复建，只能指定新的专用目录；不存在时独占创建，已有任一输出即拒绝。",
              "python docs/tools/current_scope_206.py --write --output-dir docs/quality/development-round-206/rebuild-review",
              "~~~", "",
              "--check仅比较确定性字节及约束，缺失/漂移返回非零，不写任何文件；默认无参数同--check。--write不提供覆盖开关，拒绝旧205目录、任意外部目录及已存在输出。",
              "显式--verification-evidence可读固定final-verification回执；不自动发现/读取。仅DEV/DOC可据通过检查与精确SHA变为verified，输出必须写到新的专用子目录；原pending不覆盖，所有full验收仍false。",
              "独立unittest仅临时目录/提交数据，无服务、模型、业务API或production env；源码行号链接不等于运行验收。", ""]
    return "\n".join(lines).encode("utf-8")


def load_verification(repo_root, selected):
    """Read a caller-selected fixed receipt only; never auto-discover production evidence."""
    root = Path(repo_root).resolve()
    path = Path(selected)
    if not path.is_absolute():
        path = root / path
    path = path.resolve()
    require(path.is_relative_to((root / PUBLISHED).resolve()), "verification receipt must stay in round 206")
    raw = path.read_bytes()
    receipt = read_json(path)
    require(receipt.get("schema_version") == 1 and receipt.get("round") == ROUND,
            "incorrect verification receipt schema/round")
    require(receipt.get("verification_scope") == "engineering_and_documentation_only" and
            receipt.get("full_acceptance_closed") is False, "verification receipt must not claim full acceptance")
    rows = receipt.get("items")
    require(isinstance(rows, list) and rows, "verification receipt needs non-empty items")
    ids = [item.get("id") for item in rows]
    require(len(ids) == len(set(ids)) and set(ids) <= {"DEV-01", "DEV-02", "DOC-01", "DOC-02"},
            "verification can advance engineering/documentation items only, once each")
    for row in rows:
        require(row.get("status") == "verified", "verification item must be explicitly verified")
        bindings = row.get("source_bindings")
        require(isinstance(bindings, list) and bindings, "verified item needs exact source bindings")
        branches = []
        for binding in bindings:
            branch = binding.get("branch")
            require(branch in BRANCHES, "verification source needs a real branch")
            if binding.get("mode") == "generated_prepublication":
                require(branch == "main" and row["id"].startswith("DOC-") and
                        binding.get("baseline_revision") == BASELINE_REVISION,
                        "prepublication source binding is allowed only for DOC/main with the original baseline")
                sources = binding.get("files")
                require(isinstance(sources, list) and sources, "prepublication DOC binding needs exact source hashes")
                source_paths = [source.get("path") for source in sources]
                require(len(source_paths) == len(set(source_paths)), "duplicate prepublication source")
                require({"docs/tools/current_scope_206.py", "docs/tools/tests/test_current_scope_206.py"} <= set(source_paths),
                        "prepublication DOC binding must include generator and tests")
                for source in sources:
                    require(source.get("path") in {"docs/tools/current_scope_206.py",
                            "docs/tools/tests/test_current_scope_206.py", "docs/requirements/206-development-gap-closure.md"} or
                            source.get("path", "").startswith(PUBLISHED.as_posix() + "/"),
                            "prepublication DOC binding outside round-206 scope")
                    verify_file(root, source)
            else:
                require(re.fullmatch(r"[0-9a-f]{40}", binding.get("revision", "")) is not None,
                        "verification source needs an exact commit identity")
            require(isinstance(binding.get("version"), str) and binding["version"], "source version missing")
            branches.append(branch)
        require(len(branches) == len(set(branches)), "duplicate verification source binding")
        required = {"desktop"} if row["id"] == "DEV-01" else {"backend"} if row["id"] == "DEV-02" else {"main"}
        require(required <= set(branches), f"{row['id']}: required source binding missing")
        checks = row.get("checks")
        require(isinstance(checks, list) and checks, "verified item needs passed checks with evidence")
        for check in checks:
            require(check.get("status") == "passed" and bool(check.get("name")), "failed/pending check cannot verify item")
            evidence = inside(root, check.get("evidence_path"))
            require(evidence.is_relative_to((root / PUBLISHED).resolve()) and evidence != path,
                    "verification check must cite separate round-206 evidence")
            require(evidence.is_file(), "verification evidence missing")
            require(re.fullmatch(r"[0-9a-f]{64}", check.get("sha256", "")) is not None and
                    sha256(evidence.read_bytes()) == check["sha256"], "verification evidence SHA-256 mismatch")
    return {"path": path.relative_to(root).as_posix(), "sha256": sha256(raw), "receipt": receipt}


def apply_verification(view, bound):
    verified = {row["id"]: row for row in bound["receipt"]["items"]}
    for row in view["work_items"]:
        if row["id"] in verified:
            row["status"] = "verified"
            row["verification"] = copy.deepcopy(verified[row["id"]])
            row["full_acceptance_closed"] = False
    work = {row["id"]: row for row in view["work_items"]}
    for row in view["requirements"]:
        linked = [wid for wid in row["development_round_206"]["work_item_ids"] if not wid.startswith("DEC-")]
        if linked and all(work[wid]["status"] == "verified" for wid in linked):
            row["development_round_206"]["status"] = "verified_engineering_and_documentation_only"
            row["latest_updates"][-1]["status"] = "verified_engineering_and_documentation_only"
        row["acceptance"]["full_scope"]["closed_this_round"] = False
    view["verification_evidence"] = bound
    view["doc02"]["status"] = work["DOC-02"]["status"]
    for group in view["groups"]:
        ids = [wid for wid in group["development_round_206"] if not wid.startswith("DEC-")]
        if ids and all(work[wid]["status"] == "verified" for wid in ids):
            group["latest_updates"][-1] = {"round": 206, "evidence_scope": "engineering_and_documentation_only",
                "update": "固定回执确认关联工程/文档项；原完整验收及外部/决策仍开放。"}
    view["generation"]["verification_receipt_explicit_only"] = True
    return view


def build_outputs(repo_root, verification_evidence=None, output_depth=0):
    bundle = load_bundle(repo_root)
    view = make_view(*bundle)
    if verification_evidence is not None:
        view = apply_verification(view, load_verification(repo_root, verification_evidence))
    markdown = render_markdown(view)
    if output_depth:
        # Rebuild/verified views live below the published view; keep main-relative links real.
        prefix = b"../" * output_depth
        for target in (b"../../../", b"../../tools/", b"inputs/"):
            markdown = markdown.replace(b"<" + target, b"<" + prefix + target)
    return {"current-scope.json": json_bytes(view), "current-scope.md": markdown}


def output_directory(repo_root, selected=None):
    repo_root = Path(repo_root).resolve()
    base = (repo_root / PUBLISHED).resolve()
    target = base if selected is None else Path(selected)
    if not target.is_absolute():
        target = repo_root / target
    target = target.resolve()
    require(base.is_relative_to(repo_root), "published directory escapes repository")
    require(target.is_relative_to(base), "outputs must stay inside the dedicated round-206 directory")
    require(target != base / "inputs" and not target.is_relative_to(base / "inputs"), "outputs must not touch inputs")
    return target


def check_outputs(outputs, target):
    for name, expected in outputs.items():
        path = target / name
        require(path.is_file(), f"missing generated output: {name}")
        require(path.read_bytes() == expected, f"generated output differs: {name}")


def write_outputs(outputs, target):
    # Preflight the whole batch. Nothing is replaced, including a symlink or directory.
    for name in outputs:
        path = target / name
        require(not path.exists() and not path.is_symlink(), f"refusing existing output: {name}")
    target.mkdir(parents=True, exist_ok=True)
    handles = []
    try:
        # Reserve BOTH paths before writing bytes so a conflict cannot publish only one file.
        for name in outputs:
            handles.append((target / name, (target / name).open("xb")))
        for (_, handle), content in zip(handles, outputs.values()):
            handle.write(content)
            handle.flush()
    except BaseException:
        for path, handle in handles:
            handle.close()
            path.unlink(missing_ok=True)
        raise
    finally:
        for _, handle in handles:
            handle.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="read-only compare; never overwrite")
    mode.add_argument("--write", action="store_true", help="exclusive-create absent round-206 outputs only")
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--output-dir", type=Path, help="new dedicated directory below development-round-206")
    parser.add_argument("--verification-evidence", type=Path, help="explicit fixed JSON receipt; never auto-read")
    args = parser.parse_args(argv)
    try:
        target = output_directory(args.repo_root, args.output_dir)
        require(not args.verification_evidence or target != (args.repo_root / PUBLISHED).resolve(),
                "verified views must use a new dedicated output subdirectory; pending view is immutable")
        depth = len(target.relative_to((args.repo_root / PUBLISHED).resolve()).parts)
        outputs = build_outputs(args.repo_root, args.verification_evidence, depth)
        if args.write:
            write_outputs(outputs, target)
            print("created two new round-206 scope outputs; no acceptance or test execution")
        else:
            check_outputs(outputs, target)
            print("round-206 deterministic outputs match; full acceptance remains separate")
        return 0
    except (ScopeError, OSError, KeyError, TypeError) as error:
        print(f"current_scope_206: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
