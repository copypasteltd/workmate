export const userDirectoryColumns = ["display_name", "masked_contact", "state", "tenant_ids", "confirmed_customer_charges", "vip_summary", "registered_at", "last_active_at"] as const;
export type UserDirectoryColumn = typeof userDirectoryColumns[number];

/** A presentation preference, never a field-permission or export request. */
export function normalizeUserColumns(value: unknown): UserDirectoryColumn[] {
  if (!Array.isArray(value)) return [...userDirectoryColumns];
  const selected = new Set(value.filter((v): v is string => typeof v === "string"));
  selected.add("display_name");
  return userDirectoryColumns.filter(key => selected.has(key));
}
export function toggleUserColumn(value: unknown, key: string, checked: boolean): UserDirectoryColumn[] {
  const current = normalizeUserColumns(value);
  if (key === "display_name" || !userDirectoryColumns.some(column => column === key)) return current;
  return normalizeUserColumns(checked ? [...current, key] : current.filter(column => column !== key));
}
