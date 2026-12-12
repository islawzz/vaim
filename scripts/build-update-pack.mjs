#!/usr/bin/env node
// patch-updater-v1: builds the extra release assets the in-app delta patch updater uses.
//
//   Vaim-manifest.json   every file under resources/ with size + sha256, and where its bytes live
//   Vaim-pack[-N].bin    only the files that are new in this release (gzip'd when that helps)
//
// A file that did not change keeps pointing at the pack of the older release that first shipped it, so a
// release only uploads what changed. The game downloads just the byte ranges of the files it is missing.
//
// Usage (after `npm run build` in app/):
//   node scripts/build-update-pack.mjs [--version 1.1.2] [--prev latest | --prev path/to/old-manifest.json | --prev none]
//        [--resources app/dist/win-unpacked/resources] [--out app/dist/upload-1.1.2]
// --prev latest (default) downloads Vaim-manifest.json from the newest GitHub release.
// --prev none makes a full pack (needed once: the first release that ships delta packs).
// Upload every file it writes (manifest + packs) to the vX.Y.Z release next to Vaim-Setup.exe.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(here, "..");
const appDir = path.join(rootDir, "app");
const config = JSON.parse(fs.readFileSync(path.join(here, "upstream-sync.config.json"), "utf8"));
const VAIM = config.vaim;
const MANIFEST_NAME = `${VAIM.name}-manifest.json`;

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const eq = token.indexOf("=");
    if (eq >= 0) {
      out[token.slice(2, eq)] = token.slice(eq + 1);
    } else {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        out[key] = next;
        i++;
      } else {
        out[key] = "true";
      }
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const version = args.version || JSON.parse(fs.readFileSync(path.join(appDir, "package.json"), "utf8")).version;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("--version must look like 1.1.2");
const tag = "v" + version;
const resources = path.resolve(args.resources || path.join(appDir, "dist", "win-unpacked", "resources"));
const out = path.resolve(args.out || path.join(appDir, "dist", "upload-" + version));
const prevArg = args.prev || "latest";
const PART_LIMIT = 1900 * 1024 * 1024; // GitHub release assets must stay under 2 GiB
const electron = JSON.parse(fs.readFileSync(path.join(appDir, "node_modules", "electron", "package.json"), "utf8")).version;

if (!fs.existsSync(path.join(resources, "app.asar"))) {
  throw new Error(`Missing ${path.join(resources, "app.asar")}. Run 'npm run build' in app/ first.`);
}

// The packaged package.json inside app.asar must say the same version, or the game would offer the update forever.
const asarVersion = readAsarPackageVersion(path.join(resources, "app.asar"));
if (asarVersion !== version) throw new Error(`app.asar says ${asarVersion}, not ${version}. Rebuild with the right package.json version.`);

async function loadPrevious() {
  if (prevArg === "none") return null;
  let text;
  if (prevArg === "latest") {
    const api = await fetch(`https://api.github.com/repos/${VAIM.repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": `${VAIM.name}-release` },
    });
    if (api.status === 404) {
      console.log(`No previous release found on ${VAIM.repo}: building a FULL pack.`);
      return null;
    }
    if (!api.ok) throw new Error("GitHub API " + api.status);
    const rel = await api.json();
    const asset = rel.assets?.find(a => a.name === MANIFEST_NAME && a.state === "uploaded")
      || rel.assets?.find(a => a.name === MANIFEST_NAME);
    if (!asset) {
      console.log(`Latest release ${rel.tag_name} has no ${MANIFEST_NAME}: building a FULL pack.`);
      return null;
    }
    const res = await fetch(asset.browser_download_url, { headers: { "User-Agent": `${VAIM.name}-release` } });
    if (!res.ok) throw new Error(`Could not download ${MANIFEST_NAME} (${res.status})`);
    text = await res.text();
  } else {
    text = fs.readFileSync(prevArg, "utf8");
  }
  const prev = JSON.parse(text);
  if (prev.format !== 1) throw new Error("Unknown previous manifest format");
  return prev;
}

function walk(dir, base = dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, base, list);
    else if (entry.isFile()) list.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return list.sort();
}
function sha256(buffer) { return crypto.createHash("sha256").update(buffer).digest("hex"); }

const prev = await loadPrevious();
if (prev && prev.electron !== electron) {
  console.log(`Electron changed (${prev.electron} -> ${electron}); old players will get the full installer anyway.`);
}
const known = new Map(); // sha256 -> location in an older pack
for (const f of prev?.files || []) {
  if (!known.has(f.sha256)) known.set(f.sha256, { tag: f.tag, part: f.part, offset: f.offset, length: f.length, gz: f.gz });
}

fs.mkdirSync(out, { recursive: true });
const files = [];
let part = 1, partSize = 0, partFd = null, newBytes = 0, reused = 0, partCount = 0;
const packName = n => `${VAIM.name}-pack-${n}.bin`;
function openPart() { partFd = fs.openSync(path.join(out, packName(part)), "w"); partSize = 0; partCount = part; }
for (const rel of walk(resources)) {
  const data = fs.readFileSync(path.join(resources, rel));
  const hash = sha256(data);
  const old = known.get(hash);
  if (old) { files.push({ path: rel, size: data.length, sha256: hash, ...old }); reused += data.length; continue; }
  let body = data, gz = false;
  if (data.length > 512) {
    const zipped = zlib.gzipSync(data, { level: 9 });
    if (zipped.length < data.length * 0.9) { body = zipped; gz = true; }
  }
  if (!partFd) openPart();
  if (partSize > 0 && partSize + body.length > PART_LIMIT) { fs.closeSync(partFd); part++; openPart(); }
  fs.writeSync(partFd, body);
  const loc = { tag, part, offset: partSize, length: body.length, gz };
  partSize += body.length; newBytes += body.length;
  files.push({ path: rel, size: data.length, sha256: hash, ...loc });
  known.set(hash, loc);
}
if (partFd) fs.closeSync(partFd);
const manifest = { format: 1, version, electron, files };
fs.writeFileSync(path.join(out, MANIFEST_NAME), JSON.stringify(manifest));
const mb = n => (n / 1048576).toFixed(1) + " MB";
console.log(`${files.length} files. New in ${tag}: ${mb(newBytes)} in ${partCount} pack file(s). Reused from older releases: ${mb(reused)}.`);
console.log("Upload to the " + tag + " release: " + MANIFEST_NAME + (partCount ? ", " + Array.from({ length: partCount }, (_, i) => packName(i + 1)).join(", ") : "") + " (from " + out + ")");

function readAsarPackageVersion(file) {
  const fd = fs.openSync(file, "r");
  try {
    const head = Buffer.alloc(16); fs.readSync(fd, head, 0, 16, 0);
    const jsonSize = head.readUInt32LE(12);
    const json = Buffer.alloc(jsonSize); fs.readSync(fd, json, 0, jsonSize, 16);
    const header = JSON.parse(json.toString("utf8"));
    const entry = header.files["package.json"];
    const buf = Buffer.alloc(entry.size); fs.readSync(fd, buf, 0, entry.size, 8 + head.readUInt32LE(4) + Number(entry.offset));
    return JSON.parse(buf.toString("utf8")).version;
  } finally { fs.closeSync(fd); }
}
