import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { withPackageFile } from "./creative-package-file.js";
import { canonical, hash, Problem } from "./lib.js";
import { creativePackageLimit, packageManifest, parseCreativeSource, creativeReferences, creativeReferenceKey } from "./creative-package-model.js";
import { importedDesignEvidence, selectDesignEvidence } from "./portable-design-evidence.js";
import { editableScenes, type EditableInput } from "./editable-project-source.js";
import { validatePackageBrand } from "./creative-package-brand.js";

type Member = { file: string; bytes: number; sha256: string };
type InvalidStage = "open" | "entry_count" | "entry_policy" | "metadata_size" | "total_size" | "entry_open" | "entry_stream" | "entry_size" | "metadata_read" | "metadata_schema" | "manifest_files" | "manifest_coverage" | "checksums" | "checksum_coverage" | "media_mapping" | "evidence" | "signature" | "reference_coverage" | "font_coverage";
const invalid = (stage: InvalidStage, diagnostic?: { aborted: boolean; reason: "deadline" | "interrupt" | "live"; io: string }) =>
  new Problem(422, "CREATIVE_PACKAGE_INVALID", "This is not a complete supported CopyPaste creative project archive", { stage, ...diagnostic });
const safeIO = (error: unknown) => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && ["ENOSPC", "EIO", "EMFILE", "ENFILE", "EACCES", "EPERM", "EEXIST", "ENOENT", "EBUSY"].includes(code) ? code : "other";
};
const allowed = /^(?:manifest\.json|project\.json|preview\.svg|previews\/page-(?:0[1-9]|1\d|20)\.png|README\.md|SHA256SUMS|fonts\/(?:NotoSansTC-VF\.ttf|CopyPasteSansTC-(?:Regular|Bold)\.ttf|OFL\.txt)|media\/[0-9]{3,4}\.(?:png|wav|mp3|json))$/;

/** Lazy, disk-backed reader. Portable v1 uses stored entries, so there is no decompression bomb or executable extraction. */
export async function readCreativePackage(archive: string, directory: string, signal: AbortSignal) {
  return withPackageFile(archive, signal, async zip => {
    const signal = zip.signal, members = new Map<string, Member>(); let total = 0;
    if (zip.entryCount > 1645 || zip.entryCount < 4) throw invalid("entry_count");
    for (let entry = await zip.next(); entry; entry = await zip.next()) {
        signal.throwIfAborted();
        const mode = (entry.externalFileAttributes >>> 16) & 0xf000;
        if (!allowed.test(entry.fileName) || members.has(entry.fileName) || entry.compressionMethod !== 0
          || entry.isEncrypted() || (mode !== 0 && mode !== 0x8000) || entry.uncompressedSize !== entry.compressedSize
          || !Number.isSafeInteger(entry.uncompressedSize) || entry.uncompressedSize < 1 || entry.uncompressedSize > 30 * 1024 ** 2)
          throw invalid("entry_policy");
        if (!entry.fileName.startsWith("media/") && !entry.fileName.startsWith("fonts/") && !entry.fileName.startsWith("previews/") && entry.fileName !== "preview.svg" && entry.uncompressedSize > 4 * 1024 ** 2) throw invalid("metadata_size");
        total += entry.uncompressedSize; if (total > creativePackageLimit) throw invalid("total_size");
        const file = path.join(directory, "member-" + members.size), sha = createHash("sha256"); let bytes = 0;
        const input = await zip.openReadStream(entry);
        try {
          await pipeline(input, new Transform({ transform(chunk: Buffer, _encoding, done) {
            bytes += chunk.length; if (bytes > entry.uncompressedSize) { done(invalid("entry_size")); return; } sha.update(chunk); done(null, chunk);
          } }), createWriteStream(file, { flags: "wx", mode: 0o600 }), { signal });
        } catch (error) { signal.throwIfAborted(); if (error instanceof Problem) throw error; throw invalid("entry_stream", { aborted: false, reason: "live", io: safeIO(error) }); }
        if (bytes !== entry.uncompressedSize) throw invalid("entry_size");
        members.set(entry.fileName, { file, bytes, sha256: sha.digest("hex") });
    }
    signal.throwIfAborted();
    const text = async (name: string) => { const member = members.get(name); if (!member || member.bytes > 4 * 1024 ** 2) throw invalid("metadata_read"); signal.throwIfAborted(); return readFile(member.file, { encoding: "utf8", signal }); };
    let manifest, definition;
    try { manifest = packageManifest.parse(JSON.parse(await text("manifest.json"))); definition = parseCreativeSource(manifest.kind, JSON.parse(await text("project.json"))); }
    catch (e) { signal.throwIfAborted(); if (e instanceof Problem) throw e; throw invalid("metadata_schema"); }
    validatePackageBrand(manifest.kind, definition, manifest.brand_requirements);
    const declared = new Set<string>();
    for (const member of manifest.files) {
      const actual = members.get(member.path);
      if (declared.has(member.path) || !actual || actual.bytes !== member.bytes || actual.sha256 !== member.sha256) throw invalid("manifest_files");
      declared.add(member.path);
    }
    if (!declared.has("project.json") || [...members.keys()].some(n => !["manifest.json", "README.md", "SHA256SUMS"].includes(n) && !declared.has(n))) throw invalid("manifest_coverage");
    const checks = (await text("SHA256SUMS")).trimEnd().split("\n"), checked = new Set<string>();
    for (const line of checks) {
      const match = /^([a-f0-9]{64})  (.+)$/.exec(line), actual = match && members.get(match[2]);
      if (!match || !actual || match[2] === "SHA256SUMS" || checked.has(match[2]) || actual.sha256 !== match[1]) throw invalid("checksums"); checked.add(match[2]);
    }
    if (checked.size !== members.size - 1 || !members.has("README.md")) throw invalid("checksum_coverage");
    const refs = creativeReferences(manifest.kind, definition), mapped = new Set<string>(), mediaPaths = new Set<string>();
    for (const media of manifest.media) {
      const editable = manifest.kind === "vector" || manifest.kind === "presentation";
      const key = editable ? media.source_version_id ?? "" : media.asset_id + ":" + media.version;
      const source = refs.find(r => creativeReferenceKey(r) === key);
      if (!/^media\//.test(media.path) || !declared.has(media.path) || mapped.has(key) || mediaPaths.has(media.path)
        || !source || editable && (!key || media.source_sha256 !== source.sha256
          || source.role === "image" && (media.mime_type !== "image/png" || members.get(media.path)!.sha256 !== source.sha256) || source.role === "evidence" && media.mime_type !== "application/json")
        || !editable && (media.source_version_id || media.source_sha256 || media.mime_type === "application/json")
        || !media.path.endsWith(media.mime_type === "image/png" ? ".png" : media.mime_type === "audio/wav" ? ".wav" : media.mime_type === "application/json" ? ".json" : ".mp3")
        || members.get(media.path)!.bytes > (media.mime_type === "image/png" ? editable ? 10 * 1024 ** 2 : 8_000_000 : media.mime_type === "application/json" ? 4 * 1024 ** 2 : 30_000_000)) throw invalid("media_mapping");
      mapped.add(key!); mediaPaths.add(media.path);
      if (media.mime_type === "application/json") {
        let data; try { data = importedDesignEvidence.parse(JSON.parse(await text(media.path))); } catch { signal.throwIfAborted(); throw invalid("evidence"); }
        const scenes = editableScenes(manifest.kind as "vector" | "presentation", definition as EditableInput);
        const layers = scenes.flatMap(s => s.layers.flatMap(l => l.kind === "chart" && l.source_version_id === key ? [l] : []));
        const ids = new Set(layers.flatMap(l => l.evidence_ids));
        if (data.rows.length !== ids.size || data.rows.some(r => !ids.has(r.id))) throw invalid("evidence");
        for (const layer of layers) selectDesignEvidence(data.rows, layer.evidence_ids);
      }
      // Check content signatures as well as the MIME label and digest before any database writes.
      const member = members.get(media.path)!;
      const handle = createReadStream(member.file, { start: 0, end: 31, signal }); const chunks: Buffer[] = [];
      for await (const chunk of handle) chunks.push(Buffer.from(chunk)); const head = Buffer.concat(chunks);
      if (media.mime_type === "image/png" && (head.length < 24 || head.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
        || head.readUInt32BE(16) < 1 || head.readUInt32BE(20) < 1 || head.readUInt32BE(16) > 4096 || head.readUInt32BE(20) > 4096)) throw invalid("signature");
      if (media.mime_type === "audio/wav" && (head.toString("ascii", 0, 4) !== "RIFF" || head.toString("ascii", 8, 12) !== "WAVE")) throw invalid("signature");
      if (media.mime_type === "audio/mpeg" && !(head.toString("ascii", 0, 3) === "ID3" || head[0] === 255 && (head[1] & 0xe0) === 0xe0)) throw invalid("signature");
    }
    if (mapped.size !== refs.length || [...declared].filter(p => p.startsWith("media/")).length !== mediaPaths.size) throw invalid("reference_coverage");
    if (manifest.kind === "video" && (!declared.has("fonts/NotoSansTC-VF.ttf") || !declared.has("fonts/OFL.txt"))) throw invalid("font_coverage");
    signal.throwIfAborted();
    return { manifest, definition, members, total_bytes: total,
      preview_hash: hash(canonical({ manifest, source_sha256: members.get("project.json")!.sha256 })) };
  });
}
