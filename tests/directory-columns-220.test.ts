import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { userDirectoryColumns, normalizeUserColumns, toggleUserColumn } from "../src/directory-columns";
import { DirectoryColumnPicker } from "../src/directory-column-picker";

test("all256 column subsets preserve schema order and the user identity column", () => {
  let checked = 0;
  for (let bits = 0; bits < 256; bits++) {
    const selected = userDirectoryColumns.filter((_, index) => bits & (1 << index));
    const before = [...selected];
    const result = normalizeUserColumns([...selected].reverse());
    assert.deepEqual(result, userDirectoryColumns.filter(column => column === "display_name" || selected.includes(column)));
    assert.equal(result[0], "display_name"); assert.equal(new Set(result).size, result.length);
    assert.deepEqual(normalizeUserColumns(result), result); assert.deepEqual(selected, before); checked++;
  }
  assert.equal(checked, 256);
});
test("invalid preferences cannot add sensitive fields or remove identity", () => {
  for (const value of [null, undefined, {}, "contact", 8]) assert.deepEqual(normalizeUserColumns(value), [...userDirectoryColumns]);
  assert.deepEqual(normalizeUserColumns(["contact", "password", "secret", "masked_contact", "masked_contact", null, 4]), ["display_name", "masked_contact"]);
  assert.deepEqual(normalizeUserColumns([]), ["display_name"]);
});
test("toggle is bounded, idempotent, reversible and leaves its input intact", () => {
  const start = Object.freeze([...userDirectoryColumns]);
  for (const column of userDirectoryColumns) {
    const hidden = toggleUserColumn(start, column, false);
    assert.equal(hidden.includes(column), column === "display_name");
    assert.deepEqual(toggleUserColumn(hidden, column, false), hidden);
    assert.deepEqual(toggleUserColumn(hidden, column, true), [...start]);
  }
  assert.deepEqual(toggleUserColumn(start, "contact", true), [...start]); assert.deepEqual(start, userDirectoryColumns);
});
function markup(english: boolean, value: readonly string[] = userDirectoryColumns) {
  return renderToStaticMarkup(createElement(DirectoryColumnPicker, {
    value, onChange: () => {}, label: column => column, text: (zh, en) => english ? en : zh,
  }));
}
test("actual picker uses named native details and labelled checkboxes, with identity fixed", () => {
  const html = markup(true);
  assert.match(html, /<details class="directory-column-picker"><summary>Visible columns/);
  assert.match(html, /<fieldset><legend>Choose visible user-list columns<\/legend>/);
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 8);
  assert.equal((html.match(/checked=""/g) ?? []).length, 8);
  assert.equal((html.match(/disabled=""/g) ?? []).length, 1);
  assert.match(html, /Changes this view only, not data permissions, selected rows or exports[.]/);
  assert.match(html, /type="button"[^>]*>Restore default columns<\/button>/);
});
test("actual picker reflects reduced selection and renders both language labels", () => {
  const english = markup(true, ["state"]), chinese = markup(false, ["state"]);
  assert.equal((english.match(/checked=""/g) ?? []).length, 2);
  assert.match(english, /Visible columns/); assert.match(chinese, /顯示欄位/);
  assert.match(chinese, /還原預設欄位/); assert.match(chinese, /不改變資料權限/);
});
test("column labels are escaped by React and preferences do not touch row objects", () => {
  const rows = Object.freeze([Object.freeze({ id: "opaque-user", display_name: "Public name", masked_contact: "p***@example.invalid" })]);
  const before = JSON.stringify(rows), selected = toggleUserColumn(userDirectoryColumns, "masked_contact", false);
  const html = renderToStaticMarkup(createElement(DirectoryColumnPicker, { value: selected, onChange: () => {}, label: () => '<script>"&', text: (zh, _en) => zh }));
  assert.doesNotMatch(html, /<script>/); assert.match(html, /&lt;script&gt;/); assert.equal(JSON.stringify(rows), before);
});
