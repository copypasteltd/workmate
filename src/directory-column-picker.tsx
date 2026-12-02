import { userDirectoryColumns, normalizeUserColumns, toggleUserColumn, type UserDirectoryColumn } from "./directory-columns";

export function DirectoryColumnPicker({ value, onChange, label, text }: {
  value: readonly string[]; onChange: (columns: UserDirectoryColumn[]) => void;
  label: (column: UserDirectoryColumn) => string;
  text: (zh: string, en: string) => string;
}) {
  const selected = normalizeUserColumns(value);
  return <details className="directory-column-picker">
    <summary>{text("顯示欄位", "Visible columns")} · {selected.length} / {userDirectoryColumns.length}</summary>
    <fieldset><legend>{text("選擇用戶列表顯示欄位", "Choose visible user-list columns")}</legend>
      <div className="directory-column-options">{userDirectoryColumns.map(column => <label key={column}>
        <input type="checkbox" checked={selected.includes(column)} disabled={column === "display_name"}
          onChange={event => onChange(toggleUserColumn(selected, column, event.target.checked))} />
        <span>{label(column)}{column === "display_name" ? " · " + text("固定", "Required") : ""}</span>
      </label>)}</div>
      <p>{text("只調整本頁顯示；不改變資料權限、選取項目或匯出內容。", "Changes this view only, not data permissions, selected rows or exports.")}</p>
      <button type="button" className="button secondary" onClick={() => onChange([...userDirectoryColumns])}>{text("還原預設欄位", "Restore default columns")}</button>
    </fieldset>
  </details>;
}
