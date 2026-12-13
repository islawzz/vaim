#!/usr/bin/env node
// Verifies syntax, scenarios, unit tests, worker hot-patch anchors,
// Vaim brand/language integrity, and reports any missing Vietnamese i18n keys.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "upstream-sync.config.json"), "utf8"));
const VAIM = CONFIG.vaim;

const args = process.argv.slice(2);
const STRICT_I18N = args.includes("--strict-i18n");
const WRITE_MISSING_I18N = args.includes("--write-missing-i18n");

const failures = [];
const warnings = [];

function fail(section, msg) {
  failures.push(`[${section}] ${msg}`);
}

function readUtf8(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function runNode(scriptArgs) {
  return execFileSync(process.execPath, scriptArgs, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

// 1. JS syntax checks
console.log("1/6 Checking JS syntax...");
const jsCheckDirs = ["app", "scripts"];
let checkedJsCount = 0;
for (const dir of jsCheckDirs) {
  const fullDir = path.join(ROOT, dir);
  for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(js|cjs|mjs)$/.test(entry.name)) continue;
    const rel = path.posix.join(dir, entry.name);
    try {
      runNode(["--check", rel]);
      checkedJsCount++;
    } catch (err) {
      fail("SYNTAX", `${rel}: ${err.stderr || err.message}`);
    }
  }
}
console.log(`    OK (${checkedJsCount} files checked)`);

// 2. Scenario validation
console.log("2/6 Validating scenarios...");
try {
  const out = runNode(["scripts/build-scenarios.mjs", "--check"]).trim();
  console.log(`    OK (${out})`);
} catch (err) {
  fail("SCENARIOS", (err.stderr || err.stdout || err.message).trim());
}

// 3. Unit tests
console.log("3/6 Running unit tests...");
for (const testFile of ["scripts/test-release-updates.cjs", "scripts/test-valorant-import.cjs"]) {
  try {
    const out = runNode([testFile]);
    const passMatch = out.match(/# pass (\d+)/);
    const failMatch = out.match(/# fail (\d+)/);
    console.log(`    OK (${testFile}: pass=${passMatch?.[1] ?? "?"}, fail=${failMatch?.[1] ?? "0"})`);
  } catch (err) {
    fail("UNIT-TEST", `${testFile} failed:\n${err.stderr || err.stdout || err.message}`);
  }
}

// 4. Worker hot-patch anchor checks (mirrors app/worker-test-main.cjs assertions)
console.log("4/6 Verifying worker hot-patch anchors...");
const BUNDLE_PREFIXES = ["app/site/next/js", "app/site/_assets/r20261021-1/next/js"];
const ANCHOR_CHECKS = [
  {
    files: BUNDLE_PREFIXES.map((p) => `${p}/BiMsX6Xn.js`),
    exact: [
      { str: "function lU(n){return Hv(n).then(e=>{const t=e.clone(!0);return Ev(t),t})}", count: 1 },
      { str: "t_=70,mA=2,EA=1", count: 1 },
      { str: "lowLatency:!0,lowLatencyRev:mA", count: 1 },
      { str: "lowLatency:!0,shadows:", count: 4 },
      { str: "function q_(n){const[e,t,i]=dg(n.enemyHighlightColor)", count: 1 },
    ],
  },
  {
    files: BUNDLE_PREFIXES.map((p) => `${p}/Dc2Dm9E6.js`),
    exact: [
      { str: "'__name':'HallSwitch','props':{'label':{},'hint':{},", count: 1 },
      { str: "bz('span',nc,[cw['local']?", count: 1 },
      { str: "'label':'Low-latency mode','data-setting':'lowLatency','hint':'Reduces mouse-to-screen latency (about 2–3 frames on Windows) with no quality loss. Applies the next time you enter training; if the screen flickers or goes black, turn it off'", count: 1 },
      { str: " Graphics presets also set shadows and low-latency mode. All four presets use low latency; turning it off shows Custom above. ", count: 1 },
    ],
  },
  {
    files: BUNDLE_PREFIXES.map((p) => `${p}/OkAdunfX.js`),
    exact: [
      { str: "function Jy(e,t,n,s={}){", count: 1 },
      { str: "function Bs(G){const ge=n.value?.buy(G)??!1,qe=Lt(),gt=zt.value;return ge&&qe&&gt&&dn.value?.remember(qe.shareCode,G,gt.original),ge}", count: 1 },
      { str: 'function v(b){if(oo(b)){s.buy(b)?(u.value=b,c.value=null):c.value="Detained: you cannot change gear now";return}if(b===r.value){p(!0);return}if(!s.buy(b)){c.value="Detained: you cannot change gear now";return}r.value=b,p(!0)}', count: 1 },
      { str: "s.scheduler??(me?_h():void 0)", count: 1 },
      { str: "globalThis.__aimDrillPreparation={engine:Xu,", count: 1 },
    ],
  },
  {
    files: ["app/site/local/threaded-game-bridge.mjs"],
    exact: [
      { str: "pointerEvents:'none'});host.appendChild(badge);", count: 1 },
      { str: "on(window,'keydown',e=>{if(e.code!=='F8'", count: 1 },
      { str: "on(window,'keydown',e=>{if(e.code!=='F9'", count: 1 },
    ],
  },
  {
    files: ["app/site/local/recording-clock.mjs"],
    exact: [{ str: "installRecordingKeys();", count: 1 }],
  },
  {
    files: ["app/site/aim-ui/scenario-loading.mjs"],
    exact: [{ str: "export function runScenarioLoading(prepare, workshop = null) {", count: 1 }],
  },
];

let anchorCount = 0;
for (const group of ANCHOR_CHECKS) {
  for (const rel of group.files) {
    if (!fs.existsSync(path.join(ROOT, rel))) {
      fail("ANCHOR", `Missing target file: ${rel}`);
      continue;
    }
    const content = readUtf8(rel);
    for (const rule of group.exact) {
      const actual = content.split(rule.str).length - 1;
      anchorCount++;
      if (actual !== rule.count) {
        fail("ANCHOR", `${rel}: expected ${rule.count}x for "${rule.str.slice(0, 60)}...", found ${actual}`);
      }
    }
  }
}
console.log(`    OK (${anchorCount} anchors verified)`);

// 5. Brand, Language & Config integrity
console.log("5/6 Checking Vaim brand, language, and config integrity...");
const requiredAssets = [
  "app/build/icon.ico",
  "app/build/icon.png",
  "app/build/installer.nsh",
  "app/site/local/vaim-logo.png",
  "app/i18n/vi.json",
  "app/brand-name.js",
  "app/language.js",
];
for (const rel of requiredAssets) {
  if (!fs.existsSync(path.join(ROOT, rel))) fail("BRAND", `Missing protected asset: ${rel}`);
}

const pkg = JSON.parse(readUtf8("app/package.json"));
if (pkg.name !== VAIM.packageName) fail("BRAND", `app/package.json name=${pkg.name}, expected ${VAIM.packageName}`);
if (pkg.productName !== VAIM.name) fail("BRAND", `app/package.json productName=${pkg.productName}, expected ${VAIM.name}`);
if (pkg.build?.appId !== VAIM.appId) fail("BRAND", `app/package.json build.appId=${pkg.build?.appId}, expected ${VAIM.appId}`);
if (pkg.build?.portable?.artifactName !== VAIM.portableName) fail("BRAND", `app/package.json portable artifactName mismatch`);
if (pkg.build?.nsis?.artifactName !== VAIM.installerName) fail("BRAND", `app/package.json nsis artifactName mismatch`);
if (pkg.build?.nsis?.shortcutName !== VAIM.name) fail("BRAND", `app/package.json nsis shortcutName mismatch`);

const mainJs = readUtf8("app/main.js");
if (!/const LANG_CODES = \["vi",/.test(mainJs)) fail("I18N", 'app/main.js LANG_CODES must put "vi" first');
if (!/let c = "vi";/.test(mainJs) || !mainJs.includes('localStorage.getItem("aim-ui-lang") || "vi"')) {
  fail("I18N", 'app/main.js LANG_HEAD must default to "vi"');
}
if (!mainJs.includes('path.join(app.getPath("appData"), "Vaim")')) fail("BRAND", 'app/main.js userData must be "Vaim"');
if (!mainJs.includes('const COMMUNITY_WORKSHOP_ENABLED = process.env.AIM_COMMUNITY_WORKSHOP === "1";')) {
  fail("CONFIG", 'app/main.js missing COMMUNITY_WORKSHOP_ENABLED flag');
}
if (!mainJs.includes("WORKSHOP_HIDE_CSS") || !mainJs.includes('.hall-tab[data-action="tab-pw"]')) {
  fail("CONFIG", "app/main.js missing WORKSHOP_HIDE_CSS offline tab/account hiding");
}
if (!/\.\.\.\(COMMUNITY_WORKSHOP_ENABLED \? \[[\s\S]*?"COMMUNITY WORKSHOP"/.test(mainJs)) {
  fail("CONFIG", "app/main.js UI_SCRIPTS must gate Workshop scripts behind COMMUNITY_WORKSHOP_ENABLED");
}
if (!/async function workshopPicture\([^)]*\)\s*\{\s*if \(!WORKSHOP_API_BASE\) return null;/.test(mainJs)) {
  fail("CONFIG", "app/main.js workshopPicture must short-circuit when WORKSHOP_API_BASE is empty");
}
if (!mainJs.includes('const WORKSHOP_API_ONLINE = "";') || mainJs.includes("aimtrainer-workshop.aimtw-hub.workers.dev")) {
  fail("CONFIG", 'app/main.js WORKSHOP_API_ONLINE must be "" and not reference upstream worker');
}
if (mainJs.includes("1569347030931738865")) {
  fail("CONFIG", "app/main.js must not hardcode upstream Discord Client ID");
}
if (!mainJs.includes("workshopEnabled: !!WORKSHOP_API_BASE")) {
  fail("CONFIG", "app/main.js aim:shell:info must expose workshopEnabled: !!WORKSHOP_API_BASE");
}
const preloadJs = readUtf8("app/preload.js");
if (!preloadJs.includes("shellInfo.workshopEnabled")) {
  fail("CONFIG", "app/preload.js must gate workshop exposure behind shellInfo.workshopEnabled");
}

const lobbyBar = readUtf8("app/lobby-bar.js");
if (!lobbyBar.includes(VAIM.discordInvite)) fail("BRAND", `app/lobby-bar.js missing Discord invite ${VAIM.discordInvite}`);

const backupsJs = readUtf8("app/backups.js");
if (!backupsJs.includes(VAIM.backupsDir)) fail("BRAND", `app/backups.js missing ${VAIM.backupsDir}`);

const updaterJs = readUtf8("app/release-updates.js");
if (!updaterJs.includes(VAIM.repo) || !updaterJs.includes(VAIM.installerName) || updaterJs.includes("unkwsr/open-aim")) {
  fail("BRAND", `app/release-updates.js must target ${VAIM.repo} and ${VAIM.installerName}`);
}
if (!updaterJs.includes("hooks.closeServer") || !updaterJs.includes("app.exit(0)")) {
  fail("UPDATER", "app/release-updates.js must close server/window and fallback-exit cleanly on update");
}

const updaterUiJs = readUtf8("app/release-updates-ui.js");
if (/open-aim|openVaim/i.test(updaterUiJs)) {
  fail("BRAND", "app/release-updates-ui.js must not reference open-aim or openVaim");
}

const nsisScript = readUtf8("app/build/installer.nsh");
for (const macro of ["!macro customRemoveFiles", "!macro customUnInstallCheck", "!macro customUnInstallCheckCurrentUser"]) {
  if (!nsisScript.includes(macro)) {
    fail("UPDATER", `app/build/installer.nsh missing ${macro}`);
  }
}
if (nsisScript.includes("un.atomicRMDir")) {
  fail("UPDATER", "app/build/installer.nsh must not invoke un.atomicRMDir");
}

if (!mainJs.includes("closeHttpServer") || !mainJs.includes("{ closeServer: closeHttpServer }")) {
  fail("UPDATER", "app/main.js must wire closeHttpServer into release-updates.register");
}

if (!fs.existsSync(path.join(ROOT, "scripts/build-update-pack.mjs"))) {
  fail("UPDATER", "Missing scripts/build-update-pack.mjs");
} else {
  const buildPackJs = readUtf8("scripts/build-update-pack.mjs");
  if (!buildPackJs.includes("VAIM.repo") && !buildPackJs.includes(VAIM.repo)) {
    fail("UPDATER", "scripts/build-update-pack.mjs must target Vaim repo");
  }
  if (!buildPackJs.includes("-manifest.json") || !buildPackJs.includes("-pack-") || buildPackJs.includes("unkwsr/open-aim") || /openVaim/i.test(buildPackJs)) {
    fail("UPDATER", "scripts/build-update-pack.mjs has unbranded or invalid pack/manifest references");
  }
}

for (const protectedFile of [
  "app/build/installer.nsh",
  "app/release-updates.js",
  "app/release-updates-ui.js",
  "app/patch-update.js",
  "app/patch-apply.cjs",
  "app/update-release-source.cjs",
  "scripts/build-update-pack.mjs",
  "scripts/test-release-updates.cjs",
]) {
  if (!CONFIG.protectedPaths.includes(protectedFile)) {
    fail("CONFIG", `scripts/upstream-sync.config.json protectedPaths must include ${protectedFile}`);
  }
}

if (fs.existsSync(path.join(ROOT, "app/patch-update.js"))) {
  const patchUpdate = readUtf8("app/patch-update.js");
  if (!patchUpdate.includes(VAIM.repo) || patchUpdate.includes("unkwsr/open-aim") || patchUpdate.includes(".openvaim-update")) {
    fail("BRAND", `app/patch-update.js must target ${VAIM.repo} without .openvaim-update`);
  }
}

if (fs.existsSync(path.join(ROOT, "app/patch-apply.cjs"))) {
  const patchApply = readUtf8("app/patch-apply.cjs");
  if (patchApply.includes("openVaim.exe") || patchApply.includes("AimTrainer.exe")) {
    fail("BRAND", "app/patch-apply.cjs must use Vaim.exe / vaim.exe");
  }
  if (!patchApply.includes("recoverInterruptedPatch") || !patchApply.includes("require.main === module")) {
    fail("UPDATER", "app/patch-apply.cjs must export recoverInterruptedPatch and guard CLI execution");
  }
}

const themeCss = readUtf8("app/theme-esports.css");
if (!themeCss.includes('html[data-aim-lang="vi"]') || !themeCss.includes(VAIM.footerText)) {
  fail("BRAND", "app/theme-esports.css missing Vietnamese heading rule or Vaim footer token");
}

const startupJs = readUtf8("app/startup-screen.js");
if (!startupJs.includes(`>VAIM<`) || !startupJs.includes("Đang tải")) {
  fail("BRAND", "app/startup-screen.js missing VAIM corner mark or Vietnamese loading check");
}

const strayTargets = [];
for (const entry of fs.readdirSync(path.join(ROOT, "app"), { withFileTypes: true })) {
  if (entry.isFile() && /\.(js|cjs|css)$/.test(entry.name)) strayTargets.push(`app/${entry.name}`);
}
strayTargets.push(
  "app/i18n/ko.json",
  "app/i18n/ja.json",
  "app/i18n/zh.json",
  "app/studio/index.html",
  "app/studio/studio.js",
  "base/next/js/De9yqluI.js",
  "base/_assets/r20261021-1/next/js/De9yqluI.js",
  "app/site/next/js/ChJ6FlD4.js",
  "app/site/next/js/Dc2Dm9E6.js",
  "app/site/next/js/index.uPZ7wDgX.js",
  "app/site/_assets/r20261021-1/next/js/ChJ6FlD4.js",
  "app/site/_assets/r20261021-1/next/js/Dc2Dm9E6.js",
  "app/site/_assets/r20261021-1/next/js/index.uPZ7wDgX.js"
);
for (const rel of strayTargets) {
  if (!fs.existsSync(path.join(ROOT, rel))) continue;
  const content = readUtf8(rel);
  if (/openVaim/i.test(content)) {
    fail("BRAND", `Found unbranded "openVaim" in ${rel}`);
  }
}
for (const rel of [
  "app/flyable-route.cjs",
  "app/startup-profiler.cjs",
  "app/studio/studio.js",
  "app/site/local/threaded-game-bridge.mjs",
]) {
  if (!fs.existsSync(path.join(ROOT, rel))) continue;
  if (/\bAimTrainer\b/i.test(readUtf8(rel))) {
    fail("BRAND", `Found legacy "AimTrainer" in ${rel}`);
  }
}
console.log("    OK");

// 6. Vietnamese i18n coverage diff
console.log("6/6 Checking Vietnamese i18n coverage vs ko/ja/zh...");
const viDict = JSON.parse(readUtf8("app/i18n/vi.json"));
const referenceKeys = new Set();
for (const ref of ["app/i18n/ko.json", "app/i18n/ja.json", "app/i18n/zh.json"]) {
  if (!fs.existsSync(path.join(ROOT, ref))) continue;
  for (const key of Object.keys(JSON.parse(readUtf8(ref)))) referenceKeys.add(key);
}
const missingVi = [...referenceKeys].filter((k) => !(k in viDict) || !viDict[k]);
if (missingVi.length > 0) {
  const msg = `${missingVi.length} key(s) present in ko/ja/zh are missing or empty in app/i18n/vi.json`;
  if (STRICT_I18N) fail("I18N", msg);
  else warnings.push(msg);
  console.log(`    WARN (${msg})`);
  for (const sample of missingVi.slice(0, 20)) console.log(`      - ${sample}`);
  if (missingVi.length > 20) console.log(`      ... and ${missingVi.length - 20} more`);
  if (WRITE_MISSING_I18N) {
    const outObj = Object.fromEntries(missingVi.map((k) => [k, ""]));
    const outFile = path.join(ROOT, "scripts", "missing-vi-keys.json");
    fs.writeFileSync(outFile, JSON.stringify(outObj, null, 2) + "\n", "utf8");
    console.log(`    Wrote scripts/missing-vi-keys.json`);
  }
} else {
  console.log(`    OK (0 missing keys across ${referenceKeys.size} reference keys; vi.json has ${Object.keys(viDict).length} keys)`);
}

if (warnings.length) {
  console.log(`\nWarnings: ${warnings.length}`);
}

if (failures.length) {
  console.error(`\nFAILED (${failures.length} error(s)):`);
  for (const item of failures) console.error(`  - ${item}`);
  process.exit(1);
}

console.log("\nVERIFY_VAIM_PASS: All checks passed.");
