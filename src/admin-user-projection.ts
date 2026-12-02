/** Fixed internal u-alias only: every directory/export surface searches its public projection.
 * Existing data cannot distinguish a default local-part from an explicit same-value name;
 * without contact authority both are conservatively projected, never changed in storage. */
export function directoryUserDisplaySql(contactAllowed: string) {
  const trim = "btrim(coalesce(u.name,''),' '||chr(9)||chr(10)||chr(11)||chr(12)||chr(13))";
  const foldedName = "translate(" + trim + ",'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')";
  const foldedEmail = "translate(coalesce(u.email,''),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')";
  const neutral = "('用户-'||left(encode(sha256(convert_to('admin-user-display:v1:'||u.id::text,'UTF8')),'hex'),24))";
  const risky = "(" + trim + "='' OR " + foldedName + "=split_part(" + foldedEmail + ",'@',1) OR (" + foldedEmail + "<>'' AND strpos(" + foldedName + "," + foldedEmail + ")>0) OR " + trim + " ~ '[A-Za-z0-9.!#$%&*+/=?^_{}|~-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}')";
  return "(CASE WHEN (" + contactAllowed + ") THEN coalesce(nullif(u.name,''),split_part(u.email,'@',1)) WHEN " + risky + " THEN " + neutral + " ELSE u.name END)";
}
