import path from "node:path";
import { lstatSync, realpathSync } from "node:fs";
import { lstat, realpath } from "node:fs/promises";

/** Private journal metadata; never send this (or its canonical path) to clients. */
export interface FileGrantRootIdentity {
  protocol: 1;
  canonical: string;
  dev: string;
  ino: string;
}

export const rootReselectMessage = "Folder identity missing or changed; select the folder again";
const invalidRoot = () => new Error(rootReselectMessage);
const normalized = (value: string) => process.platform === "win32" ? value.toLowerCase() : value;

export function validRootIdentity(root: string, value: unknown): value is FileGrantRootIdentity {
  if (!value || typeof value !== "object") return false;
  const pin = value as Partial<FileGrantRootIdentity>;
  return typeof root === "string" && path.isAbsolute(root) && !root.includes("\0")
    && pin.protocol === 1 && pin.canonical === root
    && typeof pin.dev === "string" && /^(0|[1-9][0-9]{0,39})$/.test(pin.dev)
    && typeof pin.ino === "string" && /^[1-9][0-9]{0,39}$/.test(pin.ino);
}

async function observeRoot(canonical: string): Promise<FileGrantRootIdentity> {
  const before = await lstat(canonical, { bigint: true });
  const current = await realpath(canonical);
  const after = await lstat(canonical, { bigint: true });
  if (!before.isDirectory() || before.isSymbolicLink() || !after.isDirectory()
    || after.isSymbolicLink() || before.ino <= 0n || before.dev < 0n
    || before.dev !== after.dev || before.ino !== after.ino
    || normalized(current) !== normalized(canonical)) throw invalidRoot();
  return { protocol: 1, canonical, dev: String(before.dev), ino: String(before.ino) };
}

/** Synchronous issuance compatibility; never used to upgrade a loaded journal. */
export function captureRootIdentitySync(selected: string): FileGrantRootIdentity {
  try {
    const canonical = realpathSync(selected);
    const before = lstatSync(canonical, { bigint: true });
    const current = realpathSync(canonical);
    const after = lstatSync(canonical, { bigint: true });
    if (!before.isDirectory() || before.isSymbolicLink() || !after.isDirectory()
      || after.isSymbolicLink() || before.ino <= 0n || before.dev < 0n
      || before.dev !== after.dev || before.ino !== after.ino
      || normalized(current) !== normalized(canonical)) throw invalidRoot();
    return { protocol: 1, canonical, dev: String(before.dev), ino: String(before.ino) };
  } catch { throw invalidRoot(); }
}

/** Canonicalize a picker alias once; subsequent alias retargeting is irrelevant. */
export async function captureRootIdentity(selected: string): Promise<FileGrantRootIdentity> {
  try {
    return await observeRoot(await realpath(selected));
  } catch {
    // Native fs errors include local paths; the bridge must not echo them.
    throw invalidRoot();
  }
}

/** Bounded checks, not a root-relative kernel handle or a same-user TOCTOU proof.
 * Restoring the original directory object at its canonical path restores validity. */
export async function assertRootIdentity(root: string, value: unknown): Promise<void> {
  if (!validRootIdentity(root, value)) throw invalidRoot();
  try {
    const current = await observeRoot(root);
    if (current.dev !== value.dev || current.ino !== value.ino) throw invalidRoot();
  } catch {
    throw invalidRoot();
  }
}
