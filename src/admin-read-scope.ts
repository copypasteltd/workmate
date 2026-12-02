import type { bindings } from "./admin-access.js";
type Binding = Awaited<ReturnType<typeof bindings>>[number];

/** Every predicate uses the same current binding set. Caller owns the access lock. */
export class ReadScope {
  values: unknown[] = [];
  constructor(readonly bs: Binding[]) {}
  arg(value: unknown) {
    this.values.push(value);
    return "$" + this.values.length;
  }
  has(key: string) {
    return (
      !this.bs.some(
        (b) =>
          b.effect === "deny" &&
          b.scope_kind === "global" &&
          b.permissions.includes(key),
      ) &&
      this.bs.some((b) => b.effect === "allow" && b.permissions.includes(key))
    );
  }
  global(key: string) {
    return (
      this.has(key) &&
      this.bs.some(
        (b) =>
          b.effect === "allow" &&
          b.scope_kind === "global" &&
          b.permissions.includes(key),
      )
    );
  }
  scope(key: string, tenant: string, project?: string) {
    const bs = this.bs.filter((b) => b.permissions.includes(key));
    const ids = (effect: string, kind: string) =>
      bs
        .filter((b) => b.effect === effect && b.scope_kind === kind)
        .map((b) => b.scope_id);
    const a = this.arg(this.global(key)),
      ta = this.arg(ids("allow", "tenant")),
      pa = this.arg(ids("allow", "project"));
    const td = this.arg(ids("deny", "tenant")),
      pd = this.arg(ids("deny", "project"));
    return `(${this.has(key) ? "true" : "false"} AND (${a}::boolean OR ${tenant}=ANY(${ta}::uuid[])${project ? ` OR ${project}=ANY(${pa}::uuid[])` : ""}) AND NOT (${tenant}=ANY(${td}::uuid[])${project ? ` OR ${project}=ANY(${pd}::uuid[])` : ""}) AND ${pa}::uuid[] IS NOT NULL AND ${pd}::uuid[] IS NOT NULL)`;
  }
  projects(key: string, member = "m", project = "p") {
    return `${project}.tenant_id=${member}.tenant_id AND (${member}.role IN ('owner','admin') OR EXISTS(SELECT 1 FROM project_members pm WHERE pm.project_id=${project}.id AND pm.user_id=${member}.user_id)) AND ${this.scope(key, `${project}.tenant_id`, `${project}.id`)}`;
  }
  member(key: string, member = "m") {
    return `(${this.scope(key, `${member}.tenant_id`)} OR EXISTS(SELECT 1 FROM projects p WHERE ${this.projects(key, member)}))`;
  }
  user(key: string, user = "u") {
    return `((${this.arg(this.global(key))}::boolean AND NOT EXISTS(SELECT 1 FROM memberships m WHERE m.user_id=${user}.id)) OR EXISTS(SELECT 1 FROM memberships m WHERE m.user_id=${user}.id AND ${this.member(key)}))`;
  }
  userField(key: string, user = "u") {
    return `(${this.noDeniedMembership(key, user)} AND ((${this.arg(this.global(key) && this.global("admin.users.read"))}::boolean AND NOT EXISTS(SELECT 1 FROM memberships m WHERE m.user_id=${user}.id)) OR EXISTS(SELECT 1 FROM memberships m WHERE m.user_id=${user}.id AND ${this.member("admin.users.read")} AND ${this.member(key)})))`;
  }
  noDeniedMembership(key: string, user = "u") {
    const denies = this.bs.filter(
      (b) => b.effect === "deny" && b.permissions.includes(key),
    );
    return `NOT EXISTS(SELECT 1 FROM memberships m WHERE m.user_id=${user}.id AND (m.tenant_id=ANY(${this.arg(denies.filter((b) => b.scope_kind === "tenant").map((b) => b.scope_id))}::uuid[]) OR EXISTS(SELECT 1 FROM projects p WHERE p.tenant_id=m.tenant_id AND p.id=ANY(${this.arg(denies.filter((b) => b.scope_kind === "project").map((b) => b.scope_id))}::uuid[]))))`;
  }
  personalField(key: string, user = "u") {
    return `(${this.arg(this.global(key))}::boolean AND ${this.noDeniedMembership(key, user)})`;
  }
  account(key: string, wallet = "w") {
    const deniedProjects = this.bs
      .filter(
        (b) =>
          b.effect === "deny" &&
          b.scope_kind === "project" &&
          b.permissions.includes(key),
      )
      .map((b) => b.scope_id);
    return `((${wallet}.tenant_id IS NOT NULL AND ${this.scope(key, `${wallet}.tenant_id`)} AND NOT EXISTS(SELECT 1 FROM projects bp WHERE bp.tenant_id=${wallet}.tenant_id AND bp.id=ANY(${this.arg(deniedProjects)}::uuid[]))) OR (${wallet}.user_id IS NOT NULL AND EXISTS(SELECT 1 FROM users bu WHERE bu.id=${wallet}.user_id AND ${this.personalField(key, "bu")})))`;
  }
}
