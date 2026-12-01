import { readFile } from "node:fs/promises";
import path from "node:path";
import { LocalFiles, atomicFile, type FileCommand, type Journal } from "../src/files.js";
import { LocalVault } from "../src/vault.js";
import { exclusive } from "../src/lock.js";
import { type FileWriteIntent } from "../src/file-write-intents.js";

// Real production components; only unexported main/native-host encrypted callbacks
// are reproduced. No key override, fake vault, alternate lock, or company API.
export type Fault = "prepared-hold" | "final-before-save" | "final-after-save";
export type WriteMetadata = FileWriteIntent;
export type StoredJournal = Journal & { fileWritesVersion?: 1; writeIntents?: Record<string, WriteMetadata> };
export class EncryptedFolders {
  readonly vault: LocalVault;
  readonly filename: string;
  constructor(readonly root: string) {
    this.vault = new LocalVault(root);
    this.filename = path.join(root, "folders.enc");
  }
  async load(): Promise<StoredJournal> {
    try { return JSON.parse(await this.vault.decrypt(await readFile(this.filename))); }
    catch (error: any) {
      if (error.code === "ENOENT") return { grants: [], completed: {} };
      throw new Error("Local authorization could not be decrypted", { cause: error });
    }
  }
  async save(journal: StoredJournal): Promise<void> {
    await atomicFile(this.filename, await this.vault.encrypt(JSON.stringify(journal)));
  }
  files(options?: { fault?: Fault; requestId?: string; prepared?: () => Promise<void> }): LocalFiles {
    let finalFault = false;
    return new LocalFiles(() => this.load(), async next => {
      const journal = next as StoredJournal, id = options?.requestId;
      const intent = id ? journal.writeIntents?.[id] : undefined;
      const receipt = id ? journal.completed[id] : undefined;
      const success = (receipt?.result as { created?: boolean } | undefined)?.created === true && receipt?.outcome !== "unknown";
      if (finalFault) throw new Error("R210 injected persistence failure after file effects");
      // This is the effects/result save BEFORE succeeded commit; a committed
      // succeeded record with ACK loss is intentionally NOT called unknown.
      const effectsSave = intent?.state === "prepared" && success;
      if (options?.fault === "final-before-save" && effectsSave) {
        finalFault = true;
        throw new Error("R210 injected final result save failure before commit");
      }
      await this.save(journal);
      if (options?.fault === "final-after-save" && effectsSave) {
        finalFault = true;
        throw new Error("R210 injected ACK loss after durable old success receipt");
      }
      if (options?.fault === "prepared-hold" && intent?.state === "prepared" && !success) {
        await options.prepared?.();
        // AES write and its DPAPI child have completed. Deliberately withhold ACK
        // until the parent kills this exact owned Node child, leaving a real lock.
        await new Promise<void>(() => {});
      }
    }, fn => exclusive(this.root, fn));
  }
}

type Request =
  | { action: "execute"; command: FileCommand; fault?: Fault }
  | { action: "hold-lock" };
async function tell(message: object): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    if (!process.send) return reject(new Error("R210 worker requires owned IPC"));
    process.send(message, error => error ? reject(error) : resolve());
  });
}
async function worker(): Promise<void> {
  const root = path.resolve(process.argv[3]);
  if (process.env.COPYPASTE_USER_DATA !== root || !path.basename(path.dirname(root)).startsWith("r210-"))
    throw new Error("R210 fixture root ownership mismatch");
  process.on("message", () => {}); // Keep IPC alive while a fault deliberately holds.
  const request = await new Promise<Request>(resolve => process.once("message", m => resolve(m as Request)));
  if (request.action === "hold-lock") {
    await exclusive(root, async () => {
      await tell({ type: "held", pid: process.pid });
      await new Promise<void>(() => {});
    });
    return;
  }
  const store = new EncryptedFolders(root);
  // Complete DPAPI startup before readiness; never deliberately kill mid-DPAPI.
  await store.load();
  const files = store.files({ fault: request.fault, requestId: request.command.request_id,
    prepared: () => tell({ type: "prepared", pid: process.pid }) });
  const go = new Promise<void>(resolve => process.once("message", () => resolve()));
  await tell({ type: "ready", pid: process.pid });
  await go;
  let response: object;
  try { response = { type: "result", ok: true, data: await files.execute(request.command) }; }
  catch (error: any) { response = { type: "result", ok: false, error: String(error?.message ?? error) }; }
  await tell(response);
  process.exitCode = request.fault ? 73 : 0;
  process.disconnect();
}
if (process.argv[2] === "--r210-worker") void worker().catch(async error => {
  try { await tell({ type: "fatal", error: String(error?.message ?? error) }); } finally {
    process.exitCode = 74;
    if (process.connected) process.disconnect();
  }
});
