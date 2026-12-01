import { readFile, writeFile } from "node:fs/promises";
import { LocalFiles, atomicFile, type Journal, type FileCommand } from "../../src/files.js";

// A real Node child process exits at LocalFiles journal/write boundaries. No binary mock.
const [store, commandPath, boundary] = process.argv.slice(2);
const command = JSON.parse(await readFile(commandPath, "utf8")) as FileCommand;
const files = new LocalFiles(async () => JSON.parse(await readFile(store, "utf8")) as Journal, async journal => {
  const receipt = journal.completed[command.request_id];
  if (boundary === "after-file-write" && receipt && receipt.outcome !== "unknown") process.exit(71);
  await atomicFile(store, Buffer.from(JSON.stringify(journal)));
  if (boundary === "after-prepare" && journal.writeIntents?.[command.request_id]?.state === "prepared" && !receipt) process.exit(70);
});
await files.execute(command);
await writeFile(commandPath + ".unexpected-success", "unexpected");
process.exitCode = 72;
