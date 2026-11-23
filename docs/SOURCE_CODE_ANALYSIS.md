# Tài Liệu Kiến Trúc và Phân Tích Kỹ Thuật Mã Nguồn Vaim

- **Phiên bản baseline:** Vaim `v1.0.0`
- **Repository mục tiêu:** `trchicuong/vaim` (`AppId`: `vn.trchicuong.vaim`)
- **Nguồn gốc kỹ thuật:** Kế thừa và phát triển từ mã nguồn mở [unkwsr/open-aim](https://github.com/unkwsr/open-aim) (MIT License) cùng nền tảng web lõi và ý tưởng ban đầu từ [ishoutu.cn/aim](https://ishoutu.cn/aim).
- **Mục đích:** Tài liệu đặc tả kiến trúc kỹ thuật chuẩn dành cho lập trình viên bảo trì, kiểm thử, sửa lỗi và phát triển mở rộng hệ thống Vaim (Desktop Offline, Web Static và Community Workshop).

---

## Mục Lục

1. [Tổng Quan Hệ Thống và Kiến Trúc Tổng Thể](#1-tổng-quan-hệ-thống-và-kiến-trúc-tổng-thể)
2. [Lớp Electron Main Process, Boot Sequence và Local HTTP Server](#2-lớp-electron-main-process-boot-sequence-và-local-http-server)
3. [Game Engine, Runtime Đa Luồng và Asset Pipeline](#3-game-engine-runtime-đa-luồng-và-asset-pipeline)
4. [Lớp Injected Renderer UI, Branding và Hệ Thống Theme](#4-lớp-injected-renderer-ui-branding-và-hệ-thống-theme)
5. [Hệ Thống Studio và Đặc Tả Schema Scenario v2](#5-hệ-thống-studio-và-đặc-tả-schema-scenario-v2)
6. [Hệ Thống Đa Ngôn Ngữ và Quy Tắc Phát Triển I18N](#6-hệ-thống-đa-ngôn-ngữ-và-quy-tắc-phát-triển-i18n)
7. [Chính Sách Mạng, Feature Flag Workshop và Đặc Tả API Backend](#7-chính-sách-mạng-feature-flag-workshop-và-đặc-tả-api-backend)
8. [Kiến Trúc Mở Rộng Sang Web Static](#8-kiến-trúc-mở-rộng-sang-web-static)
9. [Quy Trình Phát Triển, Kiểm Thử và Đóng Gói](#9-quy-trình-phát-triển-kiểm-thử-và-đóng-gói)
10. [Rủi Ro Kỹ Thuật, Bảo Mật và Phạm Vi Bản Quyền](#10-rủi-ro-kỹ-thuật-bảo-mật-và-phạm-vi-bản-quyền)

---

## 1. Tổng Quan Hệ Thống và Kiến Trúc Tổng Thể

### 1.1. Mô Hình Kiến Trúc

Vaim được xây dựng theo kiến trúc **Desktop Wrapper kết hợp Local HTTP Overlay Server, Dedicated Web Worker Engine và Standalone Studio**, gồm 4 lớp tách biệt:

- **Lớp Web Game Nền (`base/`):** Bộ web app nền (Vue 3, Pinia, Vue Router, Element Plus, Three.js WebGL2) đóng vai trò fallback tĩnh cho HTML entry, cấu trúc trang sảnh và các tài nguyên gốc không bị ghi đè.
- **Lớp Nâng Cấp Engine và Assets (`app/site/`):** Ghi đè trực tiếp lên `base/` theo cùng URL path. Chứa bản đồ 3D VALORANT, mô hình vũ khí và viewmodel tay/skin, hệ thống animation ADS (`aim-ads/`), occlusion/PVS, worker đa luồng (`app/site/local/`) và các bundle đã vá sẵn.
- **Lớp Electron Shell và UI Injection (`app/`):** Khởi tạo máy chủ HTTP cục bộ trên `127.0.0.1`, áp cơ chế phân giải file overlay (`app/site/` trước, `base/` sau), giả lập các endpoint cục bộ (`/api/local/*`, `/prod-api/*`), kiểm soát tường lửa mạng và tiêm hàng loạt CSS/JS vào trang renderer để cung cấp Theme Esports, Đa ngôn ngữ, Collection, Target Workshop, Rank Bot, Nhập cài đặt VALORANT, Sao lưu và Auto-Updater.
- **Lớp Studio (`app/studio/`):** Trình dựng bài tập độc lập phục vụ tại `/studio/` (viết thuần DOM và Three.js, không dùng Vue), biên dịch cấu hình bài tập thành JSON chuẩn `schemaVersion: 2` để chạy thử trong game hoặc lưu cục bộ.

```mermaid
flowchart TD
    Boot["Khoi dong Electron: worker-test-main.cjs (Packaged) / main.js (Dev)"] --> PatchFS["Hot-patch fs.readFileSync 7 file game (worker-test-main.cjs)"]
    Boot --> Backup["backups.onStartup() + Request Single-Instance Lock"]
    Boot --> Server["Local HTTP Server 127.0.0.1:8000 (Dev: 8137)"]
    Server --> Overlay["Static Overlay: app/site/ -> fallback base/ + site_meta.json"]
    Server --> LocalAPI["Local API: /prod-api/..., /api/local/..., training-set.json"]
    Server --> WorkshopGate["Workshop Proxy (disabled mac dinh; bat qua AIM_COMMUNITY_WORKSHOP=1)"]
    Boot --> Window["BrowserWindow -> http://localhost:PORT/aim"]
    Window --> Inject["Inject CSS (theme-esports, ui, offline...) + JS Batch (UI_SCRIPTS)"]
    Inject --> MainThread["Main Thread: Vue 3 Lobby + DOM HUD + Web Audio + Raw Mouse (SharedArrayBuffer)"]
    MainThread <-->|"OffscreenCanvas + postMessage + Atomics Ring"| Worker["Dedicated Web Worker: worker-game-entry.mjs (128-tick Sim + WebGL2 Render)"]
    Window --> Studio["Studio (/studio/): 2D Canvas + 3D Three.js + Detailed Map -> drill.js compile()"]
```

### 1.2. Cấu Trúc Thư Mục Thực Tế

| Đường dẫn | Số lượng / Quy mô | Vai trò kỹ thuật |
| --- | --- | --- |
| `app/` | 49 file gốc | Electron main/preload, server HTTP cục bộ, updater, backups, VALORANT import, toàn bộ injected JS/CSS và `training-set.json`. |
| `app/build/` | 3 file (`icon.ico`, `icon.png`, `installer.nsh`) | Icon ứng dụng đa kích thước và script tùy biến NSIS Uninstaller. |
| `app/i18n/` | 5 file (`runtime.js`, `vi.json`, `ko.json`, `ja.json`, `zh.json`) | Bộ dịch DOM/Canvas runtime và 4 gói từ điển đa ngôn ngữ. |
| `app/site/` | ~1.3 GB | Lớp overlay game: `aim-maps/`, `aim-viewmodel/`, `aim-ads/`, `aim-audio/`, `aim-occlusion/`, `aim-ui/`, `local/`, `next/`, `_assets/`, favicons và manifest. |
| `app/studio/` | 11 file mã nguồn + `icons/` + `vendor/` | Trình tạo bài tập Studio (2D, 3D, Detailed, `drill.js` compiler, Three.js MIT vendor). |
| `base/` | ~110 MB | Lớp nền web game (`aim/__self__`, `aim/studio`, `_assets/r20261021-1/`, `aim-agents/`, `aim-weapons/`, `aim-maps/`, `next/`). |
| `scenarios/` | 104 file JSON | Các kịch bản luyện tập tích hợp sẵn; được biên dịch thành `app/training-set.json`. |
| `scripts/` | 3 file | `build-scenarios.mjs` và bộ unit test (`test-release-updates.cjs`, `test-valorant-import.cjs`). |
| `docs/` | 1 file + `images/` (11 ảnh) | Tài liệu kỹ thuật hệ thống ([docs/SOURCE_CODE_ANALYSIS.md](SOURCE_CODE_ANALYSIS.md)) và bộ ảnh minh họa cho `README.md`. |
| `site_meta.json` | 4.400 dòng | Bảng ánh xạ MIME và header mặc định (`cross-origin-resource-policy: same-origin`) cho các route của web game. |

---

## 2. Lớp Electron Main Process, Boot Sequence và Local HTTP Server

### 2.1. Khác Biệt Entry Point Giữa Dev và Bản Packaged

`app/package.json` cấu hình hai điểm khởi chạy khác nhau cho hai môi trường:

- **Chế độ Development (`npm start`):** Chạy `app/main.js` (line 6: `"main": "main.js"`). Dữ liệu người dùng cô lập vào `test-data/Vaim` trên cổng `8137`.
- **Chế độ Đóng gói Release (`npm run build`):** `build.extraMetadata.main` (`app/package.json:22-24`) ghi đè entry point thành **`app/worker-test-main.cjs`**.

`app/worker-test-main.cjs` thực hiện các bước sau trước khi biên dịch và chạy `app/main.js` qua `Module._compile`:

1. **Bọc `fs.readFileSync` để vá nóng trên RAM (kèm `assert.equal` nghiêm ngặt) trên 7 file runtime (`worker-test-main.cjs:17-88`):**
   - `BiMsX6Xn.js` (cả hai thư mục `next/js/` và `_assets/r20261021-1/next/js/`): Móc `lU` vào `globalThis.__aimPrepareMapSections(t)` trên worker thread, chuyển mặc định Low-latency sang tắt (`mA=2 -> 3`, `lowLatency:!1`), và export `q_ as __aimApplyEnemyOutline`.
   - `Dc2Dm9E6.js` (cả hai bản sao): Bổ sung prop `warn` cho component `HallSwitch` để hiện cảnh báo màu vàng ở mục Low-latency mode trong Video Settings.
   - `OkAdunfX.js` (cả hai bản sao): Tiêm `import {createThreadedGame}` từ `/local/threaded-game-bridge.mjs`, chuyển `Jy` qua worker bridge khi ở main thread, chuyển hàm mua súng `buy()` thành `async/await`, export `__workerCreateGame` / `__workerGameAudio`, và nối `__aimWorkerScheduler` / `__aimWorkerScene`.
   - `app/site/local/threaded-game-bridge.mjs` (chỉ áp dụng khi `app.isPackaged === true`): Ẩn badge debug `"WORKER TEST..."` (`display: 'none'`) và vô hiệu hóa phím tắt chẩn đoán `F8` / `F9`.
   - `app/site/local/recording-clock.mjs` (chỉ áp dụng khi `app.isPackaged === true`): Gỡ bỏ `installRecordingKeys()` (phím slow-mo debug).
   - `app/site/aim-audio/arcane-sheriff.mjs`: Bọc toàn bộ module bằng `if(!globalThis.__aimWorkerThread)` để không khởi tạo Web Audio trong Worker.
   - `app/site/aim-ui/scenario-loading.mjs`: Chuyển hướng `runScenarioLoading` sang `globalThis.__aimWorkerRunLoading` trong Worker.
2. **Bật `SharedArrayBuffer` không cần header COOP/COEP (`worker-test-main.cjs:93`):** Gọi `app.commandLine.appendSwitch('enable-features', 'SharedArrayBuffer')`.
3. **Thay thế dòng cấu hình trong `app/main.js` (`worker-test-main.cjs:103-107`):** Tìm chính xác hai dòng `process.env.AIM_PROFILE = path.join(TEST_ROOT, "test-data");` và `process.env.AIM_PORT = "8137";` khi chạy với profile riêng của Worker Test (`!PACKAGED`), còn bản `PACKAGED` giữ nguyên profile thật.

### 2.2. Trình Tự Khởi Động (`app/main.js`)

`app/main.js` (1.362 dòng) thực hiện chuỗi khởi tạo tuần tự:

1. **Thiết lập `userData` và `PORT` (`app/main.js:19-48`):**
   - Unpackaged: `AIM_PROFILE = <repo>/test-data`, `userData = <repo>/test-data/Vaim`, `PORT = 8137`.
   - Packaged: `userData = %APPDATA%\Vaim`, `PORT = 8000`. Hàm `pickPort()` ưu tiên tham số dòng lệnh `--port=<1024..65535>`, kế đến biến môi trường `AIM_PORT`, rồi mặc định `8000`.
2. **Nạp sẵn tài nguyên vào RAM (`app/main.js:76-229, 390-488`):** Đọc đồng bộ `HIDE_CSS`, `UI_CSS`, `THEME_CSS`, `OFFLINE_CSS`, ~25 UI script, từ điển `i18n`, `training-set.json`, `drill-names.json` và `enemy-ranks.json`.
3. **Khóa đơn tiến trình (`app/main.js:495-499, 1077-1081`):** `app.requestSingleInstanceLock()` đảm bảo chỉ có 1 cửa sổ Vaim chạy; lần mở thứ hai kích hoạt `second-instance` để khôi phục và focus cửa sổ hiện tại.
4. **Cấu hình GPU và Chromium Switches (`app/main.js:504-527`):** Đọc `<userData>/shell-settings.json` (`{ vsync: false }`). Khi tắt VSync, bật `disable-gpu-vsync`, `force_high_performance_gpu`, vô hiệu `renderer-backgrounding` / `background-timer-throttling`, đặt cache GPU 256 MB / program cache 128 MB, và `force-prefers-no-reduced-motion`.
5. **Đăng ký IPC và Lifecycle (`app/main.js:1010-1360`):**
   - Trong `app.whenReady()`: Chạy `backups.onStartup()` trước khi Chromium mở LevelDB/IndexedDB, tắt menu (`Menu.setApplicationMenu(null)`), bật bộ lọc `onBeforeRequest`, kiểm tra thư mục `base/`, bật HTTP server trên `127.0.0.1:${PORT}`, mở `BrowserWindow` (`show: false`, `maximize()`, `preload.js`) và khởi tạo auto-updater (`release-updates.js`).
   - Trên sự kiện `dom-ready` (`app/main.js:945-965`): Trang `/studio/` chỉ tiêm `STARTUP_SCREEN_RUN`; trang game tiêm đồng thời 6 stylesheet + `STARTUP_SCREEN_RUN` trước khi gọi `win.show()` (fallback 3000ms ở `ready-to-show`), rồi thực thi `UI_SCRIPT_BATCH`.
   - **Cơ chế Fullscreen với phím `Esc` (`app/preload.js:133-136`, `app/main.js:967-979`):** `preload.js` ghi đè `Element.prototype.requestFullscreen` để gọi IPC `aim:fullscreen` (`win.setFullScreen(true)`), nhờ đó phím `Esc` khi đang tập chỉ mở menu tạm dừng thay vì thoát toàn màn hình như HTML5 Fullscreen. `F11` bật/tắt fullscreen; `F12` bật DevTools (chỉ ở chế độ `!app.isPackaged`).

### 2.3. Kiến Trúc Local HTTP Server (`app/main.js:536-918`)

Server `http.createServer(handle)` chỉ chấp nhận phương thức `GET`, `HEAD` và một endpoint `POST` duy nhất (`/prod-api/api/v1/val/aimlab/pw/items/lookup`).

- **Kiểm tra Host (`app/main.js:614-618`):** Chỉ chấp nhận `Host` là `localhost:${PORT}` hoặc `127.0.0.1:${PORT}`, ngăn chặn DNS Rebinding (trả `403`).
- **Kiểm tra đường dẫn `safeJoin()` (`app/main.js:536-545`):** Loại bỏ null byte `\0`, chuẩn hóa cả `/` và `\`, lọc phân đoạn `.` / `..` / phân đoạn chứa `:`, và xác minh đường dẫn đích nằm hoàn toàn trong thư mục gốc.
- **Thứ tự xử lý các route:**
  1. `POST /prod-api/api/v1/val/aimlab/pw/items/lookup` → trả về thông tin card bài tập Workshop từ feed cục bộ (`communityFeed.OK`).
  2. `GET /api/local/workshop/oauth/callback` → xử lý callback đăng nhập Discord OAuth2 (khi bật Workshop).
  3. Stub offline cho `/prod-api/api/v1/public/val/aimlab/polls`, `/api/local/ranking*`, `/api/local/account`, và trả `200` rỗng cho 5 file account/telemetry thuộc `REMOVED_SCRIPTS` / `REMOVED_STYLES` (`account.js`, `account.css`, `performance-access.js`, `performance-diagnostics-ui.mjs`, `diagnostic-delivery.mjs`).
  4. `/studio/*` → phục vụ từ `app/studio/`, tự chèn `LANG_HEAD` ngay sau thẻ `<head>` đối với file `.html`.
  5. Community Workshop Catalog & Images (`/prod-api/api/v1/public/val/aimlab/pw/items*`, `/pw/covers/*`, `/api/local/workshop/avatar/*`) → phụ thuộc `COMMUNITY_WORKSHOP_ENABLED` và `WORKSHOP_API_BASE`; khi tắt chỉ phục vụ dữ liệu rỗng/cục bộ và không gọi mạng ngoài.
  6. `/prod-api/api/v1/public/val/aimlab/workshop` → gộp danh sách theo thứ tự: `[Studio drills cá nhân] + [base/ list] + [app/training-set.json]`, áp dụng đổi tên từ `drill-names.json` và lọc ẩn từ `lobby-hidden.json`.
  7. `/api/local/drill-rename` và `/api/local/enemy-rank` → đọc/ghi tên drill tùy biến và cấu hình rank bot (bắt buộc header `x-aim-local: 1`).
  8. `/prod-api/api/v1/public/val/aimlab/scenes/<code>` → tìm scene theo thứ tự: `studio-store` (bao gồm `reviewPreview` và `recording`) → `trainingSet` → `base/` → online Workshop (nếu bật), rồi áp biến đổi qua `drillShuffle.shuffleScene()` và `enemyRank.sceneWithRank()`.
  9. Patch động `SHOT_LOOP_FROM` → `SHOT_LOOP_TO` trên `/next/js/OkAdunfX.js` (`app/main.js:227-229, 849-860`) để cung cấp dữ liệu phát bắn cho `window.__aimShot`.
  10. `/_aim_lang/<code>.js` → xuất payload `window.__aimLangPack` ghép với `app/i18n/runtime.js`.
  11. **Overlay Static Resolver (`app/main.js:872-910`):** Ưu tiên đọc từ `app/site/` (`MODS`); nếu không có mới tra trong `base/` (`OUT`, tự kiểm tra `__self__` và `index.html` đối với thư mục). Xác định MIME theo thứ tự `site_meta.json` → bảng `MIME` nội bộ (tự phục vụ được các asset thêm mới như `.ico`, `.png`, `.webmanifest`, `.js` trong `app/site/`) → fallback `text/html` cho path không có phần mở rộng. Trang `/aim*` được chèn `LANG_HEAD` sau `<head>`; nếu truy cập bằng trình duyệt thường (User-Agent không chứa `Electron/`), áp thêm `themedForBrowser()`.

### 2.4. Giao Diện IPC (`app/preload.js` và Main Process)

`app/preload.js` expose `window.__aimDesktop` qua `contextBridge` và `window.aimDesktop` qua `webFrame.executeJavaScript`:

| Nhóm IPC Channel | Hướng | Chức năng chính | Module xử lý |
| --- | --- | --- | --- |
| `aim:fullscreen`, `aim:app:quit`, `aim:shell:{info,vsync,restart}` | Renderer → Main | Bật fullscreen cửa sổ, đóng app, đọc màn hình (Hz)/trạng thái `workshopEnabled`, lưu VSync, relaunch portable/app | `app/main.js` |
| `aim:updates:{state,check,directory,install,cancel,releases}` | Song hướng | Kiểm tra GitHub release, chọn thư mục cài, tải + kiểm SHA-256 + chạy trình cài đặt | `app/release-updates.js` |
| `aim:valorant:{choose,vsync}` | Song hướng | Chọn tối đa 3 file config VALORANT và đồng bộ VSync | `app/valorant-import-ipc.js` |
| `aim:backups:{list,create,restore,export,import,open}` | Song hướng | Quản lý bản sao lưu trong `%APPDATA%\Vaim-Backups` | `app/backups.js` |
| `aim:studio:{list,get,save,remove,record,clearRecording,runs,saveRun,renameRun,removeRun,bots,saveBot,renameBot,removeBot}` | Song hướng | CRUD drill Studio, phiên recording Copycat, thư viện Runs & Bots | `app/studio-store.js` |
| `aim:hitsound:{pick,read}` | Song hướng | Chọn và đọc file hit sound cá nhân (`.ogg/.mp3/.wav`, tối đa 1 MB) | `app/main.js` |
| `aim:workshop:*` | Song hướng | Chỉ được expose tại `window.__aimDesktop.workshop` khi `shellInfo.workshopEnabled === true` | `app/main.js`, `app/preload.js` |
| `aim:frame-log`, `aim:preparation:error`, `aim:performance:{start,append,last,stop,profile,flush,flushed}` | Song hướng | Ghi log frame chậm, lỗi chuẩn bị map, dữ liệu profiling `.f64` / `.cpuprofile` | `app/main.js`, `preparation-error-log.cjs`, `performance-recorder.cjs` |

### 2.5. Lưu Trữ Dữ Liệu, Sao Lưu, Auto-Updater và Nhập Cấu Hình VALORANT

- **Phân vùng lưu trữ và Port:** `localStorage` và `IndexedDB` của Chromium nằm trong `%APPDATA%\Vaim` gắn theo origin `http://localhost:${PORT}`. Các file metadata riêng nằm trực tiếp trong `<userData>`: `shell-settings.json`, `workshop-session.json`, `drill-names.json`, `enemy-ranks.json`, `lobby-hidden.json`, `release-updates.json`, `studio-drills/`, `studio-runs/`, `studio-bots/`, `custom-sounds/`, `diagnostics/`.
- **Sao lưu (`app/backups.js`):** Tự động tạo backup mỗi lần khởi động (giữ tối đa `KEEP_LAUNCH = 10` bản) vào `%APPDATA%\Vaim-Backups`. Khôi phục dùng cờ `restore-pending.json` và hoán đổi thư mục ở lần khởi động tiếp theo trước khi Chromium mở DB. Hiện `DATA_DIRS` (`backups.js:15`) sao lưu `Local Storage`, `IndexedDB`, `WebStorage`, `my-scenarios` và `studio-drills`.
- **Auto-Updater (`app/release-updates.js`):** Chỉ kích hoạt tự cài đặt trên bản Windows NSIS đã cài (portable/dev chỉ kiểm tra và mở liên kết trang Releases). Truy vấn `https://api.github.com/repos/trchicuong/vaim/releases/latest` sau khi khởi động 10 giây và lặp mỗi 6 giờ (`User-Agent: "Vaim"`). Bắt buộc xác thực SHA-256 `digest` cho file `Vaim-Setup.exe` trước khi chạy `spawn(file, ["/S", "--updated", "--force-run", "/D=" + directory])`.
- **VALORANT Settings Import (`app/valorant-import*.js`):** Parser thuần JS không phụ thuộc API OS, đọc tối đa 3 file (`<= 2 MB/file`) từ `%LOCALAPPDATA%\VALORANT\Saved\Config`: `RiotUserSettings.ini` (độ nhạy hipfire/ADS/scoped, âm lượng, tay cầm súng, invert Y, default walk, minimap rotate, tracers, `ColorBlindMode`, `SavedCrosshairProfileData`), `GameUserSettings.ini` (VSync, letterbox, độ phân giải) và `BackupKeybinds.json`. Hỗ trợ xem trước, backup trước khi ghi và Hoàn tác qua `localStorage["aim-valorant-import-undo-v1"]`.

---

## 3. Game Engine, Runtime Đa Luồng và Asset Pipeline

### 3.1. Chuỗi Nạp Bundle và Bản Đồ Các Chunk

1. **HTML Entry (`base/aim/__self__`):** Tiêm `LANG_HEAD` ở đầu `<head>`, nạp các script phụ trợ (`dom-work.js`, `valorant-difficulty.js`, `page-security.js`...) và module bootstrap `/i18n/runtime.r20261021-1.mjs`.
2. **Bootstrap (`base/_assets/r20261021-1/i18n/en-runtime.mjs`):** Gắn `html[data-aim-local]`, override font Canvas 2D mặc định và khởi động chunk ứng dụng chính `/_assets/r20261021-1/next/js/index.uPZ7wDgX.js`.
3. **Lưu ý kỹ thuật về hai bản sao bundle song song:** Hệ thống duy trì song song `app/site/next/js/` và `app/site/_assets/r20261021-1/next/js/` (tương ứng trên `base/`). Các trang HTML và Studio có thể import từ một trong hai prefix (`/next/js/...` hoặc `/_assets/r20261021-1/next/js/...`). Mọi bản vá thủ công hoặc tự động trên các bundle chung **bắt buộc phải áp dụng đồng bộ lên cả hai bản sao**.

| Chunk (`app/site/next/js/` và `_assets/...`) | Chức năng cốt lõi |
| --- | --- |
| `index.uPZ7wDgX.js` | Vue 3 Core, Pinia, Vue Router, Element Plus, `VITE_APP_TITLE: "Vaim"`, mount `#app`. |
| `BiMsX6Xn.js` | Three.js WebGL2 renderer, thông số vũ khí/giật/hồi tâm, ADS levels, aspect ratio, shader viền địch (`alHlColor`), Potato mode, SMAA, map loader và frustum cache. |
| `CnrSARj_.js` (+ `.models.bin`) | Simulation loop 128-tick: vật lý di chuyển, va chạm (`pawn`/`projectile`/`airWall`), hitscan & wallbang, kỹ năng Jett/Neon/Chamber, Killjoy Lockdown, 6 loại smoke, dây đu (ropes), Waves (`__aimWavesInit`/`Tick`), replay. |
| `OkAdunfX.js` | Game Session Controller: kết nối simulation, 3D scene, Web Audio, HUD, warmup, timeline và tracer. Export `__workerCreateGame` và `__workerGameAudio`. |
| `DXHU7cEs.js` | First-Person Viewmodel & Skin Renderer cho tay đặc vụ và các dòng skin vũ khí/cận chiến, gắn animation graph ADS. |
| `ChJ6FlD4.js` | Giao diện Sảnh chính (`TopNav`, `SensitivityField`, `DesktopMenu`, `NavRail`, `FavoritesView`, lịch và biểu đồ tiến độ). |
| `Dc2Dm9E6.js` | Store cài đặt, audio synth, keybinds, minimap, chấm điểm Pre-aim, Buy Menu và nhãn desktop (`'Vaim desktop'`). |
| `Hwnlm6zD.js` | HUD trong trận (`KillBannerHud`, `RawInputNotice`, `AirWallHint`, `RopeHint`, `BotOrderOverlay`, `AimAidsPanel`) và phát sự kiện `aim-local-result`. |
| `BLcEqh__.js`, `BPUvDycd.js`, `D_iGclxB.js` | Bảng xếp hạng/Polls/Offline Favorites (`BLcEqh__`), Catalog helpers & tính sao (`BPUvDycd`), Validator Schema v2 & dựng hình học khối (`D_iGclxB`). |
| `DylGn4iT.js` | Module export URL logo (`/icon-aim-192.png`). |
| `De9yqluI.js` (trong `base/`) | Cấu hình tiêu đề, mô tả, SEO/meta tags (`Vaim`, `https://vaim.invalid`) và thẻ icon/manifest HTML. |

### 3.2. Kiến Trúc Đa Luồng (`app/site/local/`)

Trong bản đóng gói (hoặc khi chạy qua `worker-test-main.cjs`), engine mô phỏng và WebGL2 render chạy hoàn toàn trên **Dedicated Web Worker** (`name: 'Vaim simulation and rendering'`):

- **Main Thread Bridge (`threaded-game-bridge.mjs`):** Chuyển quyền điều khiển `<canvas class="al-stage-canvas">` qua `transferControlToOffscreen()` tới `/local/worker-game-entry.mjs?v=timeline-1`. Main thread giữ trách nhiệm xử lý Web Audio (`__workerGameAudio`), đồng bộ hai chiều `localStorage` qua hook `Storage.prototype` và nhận state HUD ~60 Hz.
- **Worker DOM Shim (`worker-game-dom.mjs`, `worker-game-wire.mjs`):** Giả lập DOM tối giản, `Image`, `Storage`, `ResizeObserver` ngay trong Worker để lõi Three.js và bộ mô phỏng chạy mượt mà không phụ thuộc DOM trình duyệt.
- **Raw Mouse Ring Buffer (`shared-mouse-v1`, `mouse-retime-v1`, `pointer-input.mjs`):** Lắng nghe `pointerrawupdate` sau `requestPointerLock({ unadjustedMovement: true })`. Khi có `SharedArrayBuffer`, Main thread ghi trực tiếp `[movementX, movementY, eventTimeEpoch, sentTimeEpoch]` vào ring buffer 1024 slot bằng `Atomics`; Worker gọi `drainMouse()` đầu mỗi frame và trước mọi thao tác bắn. Tùy chọn **Smooth aim** (`localStorage["aim-smooth-aim-v1"]`) nội suy chuyển động chuột theo cửa sổ trễ cố định `2 ms`.
- **Pacing & Phục Hồi GPU (`worker-game-scheduler.mjs`, `gpu-fence-recovery.mjs`):** Chế độ *Display-paced* tự đo chu kỳ quét màn hình (`2–50 ms`) kèm watchdog chống Chromium bóp khung hình rAF của Worker; chế độ *Unlimited* đẩy chu kỳ vẽ bằng `MessageChannel`.

### 3.3. Hệ Thống Gameplay và Phân Biệt Độ Khó / Rank Bot

- **Vũ khí & Loadout (`weapon-loadout.mjs`, `aim-ads/`):** Hơn 19 vũ khí VALORANT (từ Classic tới Odin, bao gồm Bucky chuột phải airburst 7.5 m, Bulldog ADS 3-round burst, Headhunter, Tour de Force, Blade Storm). Đồ thị animation ADS (`*.fpgraph.*.json/bin` qua `graph-runtime.mjs`) tách biệt với vật lý giật đạn thực tế.
- **Kỹ năng Đặc vụ:** Jett (`jett-kit.mjs`: Tailwind 2 bước, Updraft, Cloudburst, Blade Storm 5 dao, Glide), Neon (`neon-kit.mjs`: High Gear & Slide chuột phải), Chamber (`chamber-kit.mjs`: Headhunter Q & Tour de Force X giữ đạn độc lập).
- **Hành vi Bot, Waves & Utility:** 10 loại behavior (`replay`, `strafe`, `sway`, `jump`, `path`, `cross`, `shooter`, `respawn`, `blink`, `decay`), hệ thống Waves (`wave-hud.mjs`), 7 loại flash (`phoenix`, `kayo`, `reyna`, `breach`, `skye`, `yoru`, `vyse`), 6 loại smoke (`brimstone`, `omen`, `astra`, `clove`, `miks`, `jett`), Killjoy Lockdown (200 HP, bán kính 32 m, detain 8 giây).
- **Round Timeline & Replay (`round-timeline.mjs`, `round-timeline-view.mjs`):** Ghi mẫu ~9.8 Hz (mỗi 13 tick) vào TypedArray và hiển thị sơ đồ 2D SVG sau lượt chơi với tốc độ tua `0.5x` đến `4x`.
- **Phân biệt hai hệ thống Độ khó và Rank Bot:**
  1. `base/_assets/r20261021-1/js/valorant-difficulty.js`: Chỉ gán nhãn phân loại 3 mức độ khó (`Easy` / `Medium` / `Hard`) và nút sắp xếp trên card sảnh chính.
  2. `app/enemy-rank.js` + `app/enemy-rank-cards.js`: Hệ thống **10 bậc Rank Bot thực tế** (`off`, `iron`, `bronze`, `silver`, `gold`, `platinum`, `diamond`, `ascendant`, `immortal`, `radiant`) hiệu chỉnh thời gian phản ứng, `aimErrorDeg` và cơ chế end-on-death / heal-on-kill theo từng bài tập.

### 3.4. Hệ Thống Bản Đồ 3D, Pipeline Culling và Vùng Cấm Sửa

**Danh sách 11 bản đồ thực và Trường bắn (`app/site/local-api/maps` → `base/local/map-registry.mjs`):**

| Map ID | Tên bản đồ | Hỗ trợ Ropes | Dung lượng (`app/site/aim-maps/`) | Đặc điểm kỹ thuật |
| --- | --- | --- | --- | --- |
| `ascent` | Ascent | Không | ~75.9 MB | — |
| `bonsai` | Split | Có | ~76.5 MB | Có `.ropes.json` |
| `triad` | Haven | Không | ~61.0 MB | Hỗ trợ culling `ranges` (`WEBGL_multi_draw`) |
| `plummet` | Summit | Có | ~91.8 MB | Có `.ropes.json` |
| `jam` | Lotus | Không | ~45.7 MB | — |
| `infinity` | Abyss | Không | ~12.4 MB | — |
| `rook` | Corrode | Không | ~82.6 MB | Hỗ trợ `ranges`, vá va chạm tại `map-collision-fixes.mjs` |
| `duality` | Bind | Không | ~59.6 MB | — |
| `juliett` | Sunset | Không | ~67.9 MB | — |
| `pitt` | Pearl | Không | ~75.1 MB | Gom texture bằng `pearl-batching.mjs` (`DataArrayTexture`) |
| `port` | Icebox | Có | ~55.5 MB | Có `.ropes.json` |
| `training` | Training range | Không | SVG + ~1.4 MB PNG | Khu tập khối cơ bản |

**Định dạng dữ liệu bản đồ và 4 tầng tối ưu vẽ (Culling):**
- Dữ liệu mỗi bản đồ gồm `.glb`, `.minimap.json`/`.png`, `.surfaces.json` (mã xuyên đạn 0..7 nén RLE/Base64 theo tam giác), `.lights.json` (tọa độ `ue-cm`), `.pvs.json` (lưới ô 4 m lưu bitset thấy được) và `.collision.json` (ma trận instance 3x4).
- **4 tầng Culling:** (1) PVS + frustum cache → (2) Map Section Culling chia ô 12 m kèm BVH occlusion tại `aim-occlusion/<id>.json` (`map-sections.mjs`, `map-section-visibility.mjs`) → (3) `WEBGL_multi_draw` Range Culling (`corrode-range-visibility.mjs` trên Haven & Corrode) → (4) `InstancedMesh` visibility culling (`map-instance-visibility.mjs`).

**Quy tắc an toàn khi chỉnh sửa Game Engine & Minified Bundles:**

| Mức độ | File / Thành phần | Nguyên tắc kỹ thuật |
| --- | --- | --- |
| An toàn | `app/*.js`, `app/*.css`, `app/studio/*`, `app/site/local/*.mjs`, `scenarios/*.json` | JavaScript/JSON chuẩn, dễ bảo trì và kiểm thử trực tiếp bằng `npm start` và `node --check`. |
| Cẩn trọng | `ChJ6FlD4.js`, `Hwnlm6zD.js`, `De9yqluI.js`, `BLcEqh__.js`, `BPUvDycd.js` | Phải sửa giống hệt trên cả 2 bản sao (`app/site/next/js/` và `app/site/_assets/r20261021-1/next/js/`). Giữ nguyên tên biến/export rút gọn. |
| Vùng cấm sửa | `open-aim-aids` (`data-action`), `open-aim.invalid` (URL guard trong `CK5kb5jb.js`, `CnrSARj_.js`, `Dc2Dm9E6.js`, `Hwnlm6zD.js`, `OkAdunfX.js`), hàm `getVersion()` của thư viện nội bộ trong `index.uPZ7wDgX.js`, các chuỗi neo của `worker-test-main.cjs` trong `BiMsX6Xn.js`, `Dc2Dm9E6.js`, `OkAdunfX.js` | `open-aim-aids` là ID action DOM nội bộ; `open-aim.invalid` là nhánh rewrite đường dẫn cục bộ; `getVersion()` là version riêng của gói thư viện bên thứ ba; làm sai lệch chuỗi neo của `worker-test-main.cjs` khiến bản đóng gói `Vaim.exe` / `Vaim-Setup.exe` gặp `AssertionError` và crash ngay khi khởi động. |

---

## 4. Lớp Injected Renderer UI, Branding và Hệ Thống Theme

### 4.1. Danh Mục Injected Scripts (`UI_SCRIPTS`) và Stylesheets (`app/main.js:84-203`)

Toàn bộ CSS (`HIDE_CSS`, `UI_CSS`, `THEME_CSS`, `OFFLINE_CSS`, `VALORANT_IMPORT_CSS`, `RELEASE_UPDATES_CSS`) và danh sách script trong `UI_SCRIPTS` được tiêm tự động khi trang game sẵn sàng:

| Nhóm | File (`app/`) | Chức năng chính | DOM Hooks / Globals / Storage chính |
| --- | --- | --- | --- |
| Core & Watch | `page-watch.js` | `MutationObserver` dùng chung, tự tạm ngưng khi bật `pointerLockElement` | `window.__aimWatchPage` |
| Ngôn ngữ & Thương hiệu | `i18n/runtime.js` | Bộ dịch DOM, Attributes, CSS `content:`, Canvas 2D (`/_aim_lang/<code>.js`) | `window.__aimLang`, `__aimLangPack`, `__aimMissing`, `html[data-aim-lang]` |
| Ngôn ngữ & Thương hiệu | `language.js` | Tab **Ngôn ngữ** trong Cài đặt, vẽ cờ SVG `39x26`, ưu tiên Tiếng Việt đầu tiên & mặc định | `window.__aimLanguageTab`, LS: `aim-ui-lang`, SS: `aim-lang-reopen` |
| Ngôn ngữ & Thương hiệu | `brand-name.js` | Chèn logo `/local/vaim-logo.png` (fallback SVG chữ `VAIM`) vào `.hall-brand`, bảo đảm `document.title` | `window.__aimBrandName`, `.hall-brand-logo` |
| Lobby & Shell | `startup-screen.js` | Màn hình loading che quá trình khởi tạo (`VAIM`), tự nhận diện `Đang tải` / `Loading` | `window.__aimStartupScreen`, `.es-startup`, LS: `es-startup-look` |
| Lobby & Shell | `lobby-bar.js` | Đưa thanh điều hướng lên top bar (`.es-bar`), nút Sens/Backups/Updates/Discord (`https://discord.gg/DGK4tCvVWy`), dock Discord, nút Sign-in icon User | `window.__aimLobbyBar`, LS: `es-discord-collapsed`, `.es-account-signin` |
| Lobby & Shell | `player-tools.js` | Modal **Backups** và **Sensitivity tools** (eDPI, cm/360, quy đổi 6 tựa game) | `window.__aimTools`, LS: `es-mouse-dpi`, `al-sensitivity-v1` |
| Lobby & Shell | `interface-mode.js` | Chọn chế độ **Interface** (`Enhanced` / `Performance`) trong Cài đặt Hình ảnh | `window.__aimInterfaceMode`, `html[data-es-ui]`, LS: `es-ui-mode` |
| Lobby & Shell | `exit-button.js` | Nút **Exit** góc phải top bar kèm hộp thoại xác nhận `Exit Vaim?` | `window.__aimExitButton`, `.es-exit-btn`, IPC `aim:app:quit` |
| Lobby & Shell | `studio-launch.js` | Điều hướng `#studio-play=`, `#studio-record=`, `review-play`, nút **Back to Studio** | `window.__aimReturnToStudio`, SS: `studio-return`, `studio-take` |
| Kho đồ & Bài tập | `local-customization.js` | Quản lý cấu hình và WebAudio cho các skin súng/cận chiến | `window.__aimLocalAudio`, LS: `es-*-skin`, `es-player-model` |
| Kho đồ & Bài tập | `collection.js` | Tab **Collection** chọn skin và biến thể màu kèm ảnh `/aim-ui/collection/*.webp` | `window.__aimCollection`, Event: `aim-skin-change` |
| Kho đồ & Bài tập | `target-workshop.js` | Giao diện tab **Target Workshop** (2 cột + preview 103 deg FOV + Tune modal) | `window.__aimTargetWorkshop`, `.tw-root`, `.tw-modal` |
| Kho đồ & Bài tập | `community-workshop.js` | Nâng cấp tab **Community Workshop** (chỉ tiêm vào `UI_SCRIPTS` khi `COMMUNITY_WORKSHOP_ENABLED === true`) | `window.__aimCommunityControls`, Event: `aim-local-result` |
| Kho đồ & Bài tập | `enemy-rank-cards.js` | Selector Rank Bot trên card bài tập, tag `NEW`, nút đổi tên drill, badge rank ở History | `window.__aimEnemyRankCards`, `/api/local/{enemy-rank,drill-rename}` |
| Gameplay & HUD | `agent-picker.js` | Bảng chọn Đặc vụ phím `N` (Jett/Neon/Chamber) và tab keybind trong Cài đặt | `window.__aimAgentPicker`, LS: `aim-agent`, `al-keybinds-v1` |
| Gameplay & HUD | `video-settings.js` | Bổ sung Potato mode, Sky, Map culling, Smooth aim, AA, Custom FPS, Perf counter | `window.__aimVideoControls`, LS: `aim-{potato,map-culling,...}-v1` |
| Gameplay & HUD | `scope-zoom-setting.js` | Tùy chọn **2x zoom (toggle scope)** trong Cài đặt | `window.__aimScopeZoomSetting`, LS: `aim-scope-zoom2-v1` |
| Gameplay & HUD | `sniper-scopes.js` | Lớp phủ ống ngắm Marshal, Outlaw, Operator và Tour de Force | `window.__aimScopeVisual`, `.al-scope-overlay` |
| Gameplay & HUD | `shooting-error.js` | Vẽ biểu đồ sai lệch đạn trên `<canvas class="es-shotgraph">` | `window.__aimShotGraph`, `window.__aimShot`, LS: `es-shot-graph` |
| Gameplay & HUD | `hit-sound.js` | Hit sound mặc định `Porphyr` hoặc file cá nhân (`<= 1 MB`, cắt tối đa 2 giây) | `window.__aimHitSound`, LS: `aim-hit-sound`, IPC `aim:hitsound:*` |
| Gameplay & HUD | `fan-audio.js` | Âm thanh melee/Headhunter cho `prime-axe`, `silkleaf-fan`, `blackmarket-butterfly` | `window.__aimMeleeAudio` |
| Gameplay & HUD | `angle-aids.js` | HUD Pre-aim aids (thứ tự kill và vạch ngang tầm đầu) | `window.__aimAngleAids`, `.aim-pa` |
| Gameplay & HUD | `advanced-tracers.js` | Panel `<details class="es-tracers">` chỉnh màu sắc, độ dày và tần suất đường đạn | `window.__aimAdvancedTracerUI`, `/aim-tracers/settings.mjs` |
| Gameplay & HUD | `frame-meter.js` | Bộ đếm FPS thực tế (Compact & Details: 1% low, worst 5s) | `window.__aimFrameMeter`, LS: `aim-frame-meter-v2` |
| Tiện ích Desktop | `valorant-import*.js`, `release-updates-ui.js` | Giao diện nhập cấu hình VALORANT và thông báo/tải bản cập nhật GitHub | Modal CSS riêng (`valorant-import.css`, `release-updates.css`) |

*Lưu ý:* `app/frame-log.js` chỉ được nạp khi đặt biến môi trường `AIM_FRAME_LOG=1`; `performance-meter.mjs` chỉ nạp khi chạy unpackaged (`!app.isPackaged`).

### 4.2. Hệ Thống Icon, Favicon và Branding Vaim

Toàn bộ tài sản nhận diện thương hiệu của `Vaim` đã được đồng bộ xuyên suốt giữa lớp Desktop và Web:

- **Windows App Icon & Favicons:** Tạo từ nguồn `app/build/icon.png` (`256x256`) đóng gói thành multi-size ICO 4 frame (`16x16`, `32x32`, `48x48`, `256x256`) tại `app/build/icon.ico`, `app/site/favicon.ico` và `app/site/favicon-aim.ico`.
- **PWA / Browser Icons & Manifest:** Các cỡ PNG `app/site/favicon-aim-16.png` (`16x16`), `app/site/favicon-aim-32.png` (`32x32`), `app/site/apple-touch-icon-aim.png` (`180x180`), `app/site/icon-aim-192.png` + `base/icon-aim-192.png` (`192x192`), `app/site/icon-aim-512.png` (`512x512`); khai báo tại `app/site/site-aim.webmanifest`, `base/site-aim.webmanifest`, `base/aim/__self__`, `base/aim/studio`, `base/aim.__file__`, `app/studio/index.html` (`<title>Vaim</title>` / `<title>Vaim Studio</title>`).
- **Logo Top Bar và Module Logo Game:** Logo ngang tại `app/site/local/vaim-logo.png` được gắn qua `app/brand-name.js` (`.hall-brand-logo`, chiều cao `28px` / `22px` tại `@media (max-width: 1440px)` trong `app/theme-esports.css`), và module `DylGn4iT.js` (cả 4 bản trong `app/site/` và `base/`) trả về `/icon-aim-192.png`.
- **Top Bar & Cộng đồng (`app/lobby-bar.js`):** Nút Discord trên top bar và dock Discord góc dưới phải trỏ tới `https://discord.gg/DGK4tCvVWy`; nút đăng nhập `.es-account-signin` dùng SVG icon User (tách biệt với icon Discord của cộng đồng).

### 4.3. Kiến Trúc Theme CSS và Quan Hệ Với `vi.css`

- **Hệ thống Theme Esports (`app/theme-esports.css`):** Sử dụng specificity `html[data-aim-local]:not(#es) body` để ghi đè bảng màu gốc, định nghĩa các biến `:root` như `--es-bg: #090b0f`, `--es-panel: #10131a`, `--es-text: #f4f5f7`, `--es-red: #ff4655`, và ánh xạ sang biến của lõi web game (`--local-accent`, `--h-accent`, `--wk-red`, `--pw-red`).
- **Override Font Tiếng Việt:** `Bahnschrift` thiếu các ký tự dấu kép tiếng Việt nên dễ bị fallback hỗn hợp trong cùng một từ. Cả `app/theme-esports.css` và `app/studio/studio.css` đều áp dụng rule `html[data-aim-lang="vi"]` ép font `"Segoe UI", "Arial", sans-serif` (cùng `line-height` phù hợp) để hiển thị dấu tiếng Việt đầy đủ, đồng đều.
- **Vai trò của `base/_assets/r20261021-1/i18n/vi.css`:** Đây là stylesheet kế thừa từ lớp web nền (`base/`). Trong bản Desktop `Vaim`, `.aim-local-actions` đã bị ẩn bởi `app/offline.css` và toàn bộ styling giao diện được kiểm soát bởi `app/theme-esports.css`.

---

## 5. Hệ Thống Studio và Đặc Tả Schema Scenario v2

### 5.1. Kiến Trúc Studio (`app/studio/`)

Studio chạy độc lập tại `/studio/` với bộ module thuần DOM và Three.js riêng:

- **`studio.js`:** Quản lý thư viện bài tập (`My drills`, `Runs`), trình tạo mới, editor 2D top-down (kéo điểm, xoay, chọn vùng, cảnh báo tia nhìn bị chắn), Inspector, lịch sử Undo/Redo 200 bước, quy trình Copycat và tự lưu nháp vào `sessionStorage["studio-active-draft-v1"]`.
- **`drill.js`:** Chuẩn hóa dữ liệu (`normalize()`, `COMPILER = 25`), kiểm tra tính hợp lệ (`problems()`), mô phỏng đường bay flash, tính khoảng không strafe (`strafeRoom`), lập lịch Waves (`wavePlans`) và biên dịch `compile()` ra cấu trúc `schemaVersion: 2`.
- **`map-data.js`, `view3d.js`, `detailed-map.js`, `agent-models.js`:** Dựng 2D/3D blockout từ `.minimap.json` + `.collision.json`; chế độ **Detailed** tải mesh và ánh sáng thật từ `BiMsX6Xn.js` theo từng lát `8 ms` (`SLICE = 8`), tải model đặc vụ từ `CnrSARj_.js`, dùng GPU 3x3 pixel-picking (`mapPoint`) lấy `(normal, distance)` để đặt vật thể/bot chính xác lên bề mặt 3D thật.
- **`arena.js`, `strafe.js`, `transform.js`, `studio-store.js`, `studio-launch.js`:** Dựng arena tùy chỉnh, lưu trữ file JSON nguyên tử (`.tmp` → `renameSync`) trong `<userData>/studio-drills/`, `studio-runs/`, `studio-bots/`, và điều phối luồng `/aim#studio-play=<code>` hoặc `#studio-record=<code>` khi chơi thử hoặc ghi hình Copycat.

### 5.2. Đặc Tả Schema `doc` (`schemaVersion: 2`)

Toàn bộ 104 kịch bản trong `scenarios/*.json` (gồm 35 bài tập Creator mang `"authorNickname": "Vaim"`) tuân thủ cấu trúc `{ "item": {...}, "scene": {...} }`, trong đó `scene.doc` là Object JSON (được `scripts/build-scenarios.mjs` chuỗi hóa thành string khi tạo `app/training-set.json`):

| Trường của `doc` | Kiểu | Mô tả chi tiết |
| --- | --- | --- |
| `schemaVersion` | `number` | Cố định bằng `2`. |
| `meta` | `object` | `{ id, name, seed, createdAt }`. |
| `environment` | `object` | `{ skyColor, fogNear, fogFar, ambientIntensity, keyLightIntensity, fogEnabled, map?, lightingVersion?, studioArenaSize? }`. Bỏ `map` khi dùng arena tự dựng. |
| `blocks[]` | `array` | Vật cản/công trình: `{ id, shape ("plane" \| "box" \| "ramp" \| "stairs" \| "opening" \| "cylinder" \| "hollow"), position: {x,y,z}, rotationY, size: {x,y,z}, color, collidable, bulletCollidable?, transparent?, surface?, surfaceStyle?, surfaceScale?, steps?, hole?, thickness?, openFaces? }`. |
| `playerSpawn` / `playerSpawns[]` | `object` / `array` | `{ position: {x,y,z}, yaw (rad) }`. Dùng mảng `playerSpawns[]` khi cần ngẫu nhiên vị trí xuất phát. |
| `actors[]` | `array` | Template bot/mục tiêu: `{ id, name, body: { shape ("humanoid" \| "sphere"), headSize, bodyWidth, bodyHeight, look?, weapon?, motion?, radius? }, color, health?, hitSlow?, studioTargetContrast?, studioCrouch?, behaviors[] }`. Hỗ trợ `respawn`, `shooter`, `strafe`, `path`, `cross` (kèm `flashStops`), `jump`, `replay` (Copycat `hz: 30, frames, playback, smokes`), `sway`, `decay`. |
| `spawners[]` | `array` | Điểm sinh bot cố định/vùng/lưới (`kind: "fixed" \| "area" \| "grid"`): `actorTemplateId`, `position`, `size`, `maxAlive`, `spawnDelay`, `faceTarget`, `groundSnap`, `trigger?: {a,b}`, `afterKill?: [actorId...]`. |
| `dispatchers[]` | `array?` | Điều phối bot theo lượt / ngẫu nhiên / wave: `routes[]`, `order ("sequence" \| "shuffle" \| "random")`, `repeat?`, `maxAlive`, `interval`, `killDelay?`, `firstDelay?`, `trigger?`, `afterKill?`, `wave?`, `tradeD?`. |
| `props[]` | `array?` | Vật thể phụ: `{ kind: "smoke", id, position, agent, at, life? }`. |
| `waves` | `object?` | Cấu hình các đợt bot: `{ order, first, gap, limit, count, endRound?, hp, hpAmount?, ammo, total, plans[] }`. |
| `rules` | `object` | `{ duration, scoring ("clicking" \| "tracking"), weapon, playerMovable, fireMode ("hold" \| "single"), targetsInvincible?, playerDeath?: "endRound", healOnKill?, healAmount?, limitedAmmo?, perfectAccuracy?, buyMenu?, moment?: { parSeconds }, spawnerPick?, studioRecord?, moveDodge?, moveDodgeAdad?, adadMiss?, adadWindow?, adadGap?, adadHeads?, dashMaxHits?, dashLand? }`. |

**Ví dụ `doc` rút gọn (trích cấu trúc từ `scenarios/ascent-*.json`):**

```json
{
  "schemaVersion": 2,
  "meta": { "id": "scene-463988257", "name": "Hard-Ascent — B Main attack", "seed": 463988257, "createdAt": 0 },
  "environment": { "skyColor": "#111820", "fogNear": 14, "fogFar": 33, "ambientIntensity": 0.55, "keyLightIntensity": 2.2, "fogEnabled": false, "map": "ascent" },
  "blocks": [
    { "id": "block-1", "shape": "box", "position": { "x": -43.3, "y": 2.5, "z": 5.8 }, "rotationY": 0, "size": { "x": 6.2, "y": 6.7, "z": 1 }, "color": "#3a4753", "collidable": true, "bulletCollidable": false, "transparent": true }
  ],
  "playerSpawn": { "position": { "x": -45.4, "y": 1.0, "z": 21.8 }, "yaw": 3.1416 },
  "spawners": [
    { "id": "spawner-1", "kind": "area", "actorTemplateId": "actor-1", "position": { "x": -63.5, "y": 1.0, "z": 12.6 }, "size": { "x": 0, "y": 0, "z": 0 }, "maxAlive": 1, "spawnDelay": [0.2, 0.5], "faceTarget": true, "groundSnap": true }
  ],
  "actors": [
    {
      "id": "actor-1", "name": "Flashing peeker",
      "body": { "shape": "humanoid", "headSize": 1, "bodyWidth": 0.44, "bodyHeight": 0, "look": "kr", "weapon": "vandal" },
      "color": "#ff4655",
      "behaviors": [
        { "kind": "cross", "waypoints": [{ "x": -34.6, "y": 1.0, "z": 10.3 }, { "x": -39.1, "y": 2.0, "z": 9.8 }], "speed": 4, "respawn": true, "interval": [2, 4], "killImmediate": false, "flashStops": [{ "at": 1, "target": { "x": -41, "y": 3.6, "z": 10 }, "wait": 1 }] },
        { "kind": "shooter", "difficulty": "easy", "reaction": [0.35, 0.5], "fireInterval": [0.35, 0.55], "aimErrorDeg": 4, "maxRangeM": 40 }
      ]
    }
  ],
  "rules": { "duration": 30, "scoring": "clicking", "weapon": "vandal", "playerMovable": true, "fireMode": "hold", "healOnKill": true, "playerDeath": "endRound" }
}
```

`scripts/build-scenarios.mjs --check` kiểm tra tên file phải khớp `/^[a-z0-9]+(-[a-z0-9]+)*\.json$/`, không trùng `shareCode` hoặc `name`, và `sceneKey === "set-" + shareCode`.

---

## 6. Hệ Thống Đa Ngôn Ngữ và Quy Tắc Phát Triển I18N

### 6.1. Cơ Chế Dịch Runtime (`app/i18n/runtime.js` và `app/language.js`)

Hệ thống dịch runtime không xâm lấn chuỗi gốc tiếng Anh trong mã nguồn:

1. `LANG_HEAD` (`app/main.js:166-169`) đọc `localStorage.getItem("aim-ui-lang")` với giá trị mặc định là `"vi"`, thiết lập `document.documentElement.lang` (`"zh"` ánh xạ sang `"zh-CN"`) và nạp đồng bộ `<script src="/_aim_lang/<code>.js">` trước khi ứng dụng Vue khởi tạo.
2. `app/main.js:151` hỗ trợ `LANG_CODES = ["vi", "en", "ko", "ja", "zh"]`; `app/language.js:60-66` đặt `{ id: "vi", name: "Tiếng Việt" }` ở vị trí đầu tiên.
3. `app/i18n/runtime.js` tra từ điển phẳng theo 6 tầng: `EXACT` → `SHAPES` (khớp số `{}` và đảo vị trí `{1}` `{2}`) → danh sách đánh số (`"Strafer 1, Holder 2"`) → `PATTERNS` (wildcard `{}` đệ quy) → `LOWER` (khi nguồn viết hoa toàn bộ) → `lookupLine` (tách từng câu theo `.!?;`, chỉ dịch khi toàn bộ các câu đều có bản dịch).
4. Áp dụng tự động lên **4 kênh**: Text nodes (`TreeWalker` + `MutationObserver`), Attributes (`title`, `placeholder`, `aria-label`, `alt`, `input.value`), CSS `content: "..."` (`<style data-aim-lang-css>`), và Canvas 2D (`fillText`, `strokeText`, `measureText`).
5. Miễn dịch đối với `SCRIPT`, `STYLE`, `TEXTAREA`, `CODE`, `PRE`, `NOSCRIPT`, `SVG`, `[data-aim-no-translate]`, `.aim-lang-panel`, `[contenteditable='true']`, cùng danh sách `PROTECT` (`Tiếng Việt`, `English`, `한국어`, `日本語`, `中文`) và bất kỳ chuỗi nào đăng ký qua `window.__aimLang.protect(...)`. Mọi chuỗi chưa được dịch được thu thập vào `window.__aimMissing`.

| Bộ từ điển (`app/i18n/`) | Số key hiện có | Vai trò |
| --- | ---: | --- |
| `vi.json` | 3.901 | Ngôn ngữ mặc định (đứng đầu danh sách chọn). |
| `ko.json` | 3.893 | Ngôn ngữ Hàn Quốc. |
| `ja.json` | 3.817 | Ngôn ngữ Nhật Bản. |
| `zh.json` | 3.888 | Ngôn ngữ Trung Quốc (Giản thể). |

### 6.2. Quy Tắc Bắt Buộc Khi Phát Triển Tính Năng Mới

- **Không khớp selector theo text DOM tiếng Anh cứng:** Khi `runtime.js` dịch DOM trước hoặc song song lúc script injected chạy, biểu thức tìm phần tử bằng `textContent` tiếng Anh thuần sẽ sai lệch. Khi viết hoặc sửa tính năng tương tác DOM, luôn đối chiếu cả bản gốc lẫn giá trị trả về từ `window.__aimLang?.t?.(...)` hoặc dùng `data-*` attribute / class ổn định (tham khảo cách đã xử lý chuẩn tại `app/collection.js`, `app/video-settings.js`, `app/scope-zoom-setting.js`, `app/enemy-rank-cards.js` và `app/startup-screen.js`).
- **Bảo toàn placeholder và tên biến trong chuỗi:** Mọi từ khóa thêm mới vào UI cần giữ chuỗi tiếng Anh trong code và bổ sung cặp `"English key": "Bản dịch"` vào `app/i18n/vi.json` (cũng như `ko/ja/zh.json` nếu cần), giữ nguyên token `{}`, `{1}`, `{2}` và thuật ngữ VALORANT quen thuộc (`Vandal`, `Phantom`, `ADS`, `eDPI`, `Crosshair`).
- **Màn hình Loading và Modal tự quản:** Các thành phần tự render hoàn toàn theo ngôn ngữ đã chọn như `app/language.js` dùng `TEXT[code]` + `SAMPLES[code]` và tự gọi `protect()` để tránh dịch chồng chéo.

---

## 7. Chính Sách Mạng, Feature Flag Workshop và Đặc Tả API Backend

### 7.1. Cơ Chế Tường Lửa Offline và Feature Flag Community Workshop

- **Firewall Renderer (`app/main.js:1327-1335`):** `session.defaultSession.webRequest.onBeforeRequest` chặn toàn bộ request ra ngoài Internet từ renderer, chỉ cho phép `localhost:${PORT}` / `127.0.0.1:${PORT}` và các protocol nội bộ (`devtools:`, `data:`, `blob:`, `about:`, `chrome-extension:`, `chrome:`). Liên kết `http(s):` bên ngoài (ví dụ Discord) chỉ được mở qua trình duyệt mặc định bằng `shell.openExternal()`.
- **Feature Flag `COMMUNITY_WORKSHOP_ENABLED` (`app/main.js:76-88`):**
  - Mặc định `false` (`process.env.AIM_COMMUNITY_WORKSHOP === "1"` để bật).
  - Khi tắt: `WORKSHOP_HIDE_CSS` ẩn tab Community Workshop (`.hall-topnav .hall-tab[data-action="tab-pw"]`) và slot tài khoản (`.es-account-slot`); `WORKSHOP_API_ONLINE` để rỗng `""`; `COMMUNITY_WORKSHOP_JS` không nạp vào `UI_SCRIPTS`; `app/preload.js:86-114` không expose `window.__aimDesktop.workshop` (giúp nút Publish trong `app/studio/studio.js` tự động ẩn); các hàm `workshopRequest`, `workshopPicture` và IPC `aim:workshop:login` trả lỗi/null an toàn mà không phát sinh traffic mạng.

### 7.2. Đặc Tả Dịch Vụ Backend Community Workshop (Khi Kích Hoạt Lại)

Khi bật `AIM_COMMUNITY_WORKSHOP=1` và cung cấp `AIM_WORKSHOP_API` + `AIM_DISCORD_CLIENT_ID`, client sử dụng luồng Discord OAuth2 PKCE (S256) với redirect URI `http://127.0.0.1:${PORT}/api/local/workshop/oauth/callback`, lưu token tại `<userData>/workshop-session.json`, tải avatar qua main process (`https://cdn.discordapp.com/avatars/...`), và giao tiếp theo bộ REST endpoints sau:

| Nhóm | Endpoint | Auth | Chức năng |
| --- | --- | --- | --- |
| Auth & Profile | `GET /v1/health`, `POST /v1/auth/discord/exchange`, `GET /v1/me` | Bearer (`/v1/me`) | Trả `{ mode: "auth-gated" }`, đổi authorization code sang session token, đọc thông tin user. |
| Catalog & Scene | `GET /v1/workshop?page=1..50`, `GET /v1/scenes/<code>`, `GET /v1/workshop/<code>/{cover\|avatar}` | Không | Danh sách bài tập cộng đồng, nội dung scene JSON và ảnh cover/avatar. |
| Creator & Điểm số | `POST /v1/workshop`, `GET/POST /v1/workshop/<code>/like`, `GET/POST /v1/workshop/<code>/scores`, `POST /v1/own/<code>/{cover\|rename\|delete}` | Bearer | Đăng bài tập mới, thích/bỏ thích, lưu Top 5 Leaderboard, sửa tên/ảnh/xóa bài cá nhân. |
| Quản trị (Mod) | `GET /v1/mod/{pending\|published\|banned\|settings\|<code>/scene}`, `POST /v1/mod/<code>/{approve\|reject\|hide\|unhide\|pin\|unpin\|delete\|ban\|cover}`, `POST /v1/mod/settings`, `POST /v1/mod/account/<id>/unban` | Bearer (Mod) | Kiểm duyệt bài đăng, ghim/ẩn/xóa bài, quản lý danh sách cấm và bật tắt auto-approve. |

### 7.3. Route Local Stub và Telemetry Đã Vô Hiệu Hóa

- Các endpoint chỉ phục vụ offline từ `app/main.js`: `/local-api/maps`, `/api/local/account`, `/api/local/ranking*`, `/api/local/enemy-rank`, `/api/local/drill-rename`, `/prod-api/api/v1/public/val/aimlab/{workshop,polls,scenes/*,pw/*}`.
- 5 tài nguyên tài khoản/telemetry cũ (`REMOVED_SCRIPTS`, `REMOVED_STYLES` tại `app/main.js:466-476`) được trả HTTP `200` rỗng.

---

## 8. Kiến Trúc Mở Rộng Sang Web Static

### 8.1. Đặc Tính Tài Nguyên Tĩnh và Hạ Tầng Tách Tầng

Toàn bộ tài nguyên game (`base/`, `app/site/`, `app/studio/`, `app/i18n/`) có tổng dung lượng xấp xỉ **1.42 GB**, trong đó 10 file bản đồ `.glb` lớn nhất chiếm 43.6 MB đến 87.5 MB mỗi file (`plummet.glb` ~87.5 MB, `rook.glb` ~78.8 MB, `bonsai.glb` ~72.9 MB, `ascent.glb` ~72.4 MB, `pitt.glb` ~71.7 MB, `juliett.glb` ~64.8 MB, `triad.glb` ~58.2 MB, `duality.glb` ~56.8 MB, `port.glb` ~52.9 MB, `jam.glb` ~43.6 MB).

Khi triển khai bản Web Static lên Internet, nên tách kiến trúc thành 2 tầng để tối ưu băng thông và tốc độ tải ở Việt Nam:

1. **Frontend Static Host (~15–20 MB App Shell, UI, Scripts, HTML):** Phục vụ toàn bộ HTML/CSS/JS nhẹ trên static CDN (ví dụ Netlify Free), cấu hình header `_headers` cho trang `/aim` và worker:
   - `Cross-Origin-Opener-Policy: same-origin`
   - `Cross-Origin-Embedder-Policy: require-corp`
   *(Bắt buộc nếu muốn bật `SharedArrayBuffer` cho Raw Mouse trên trình duyệt).*
2. **Object Storage / Asset CDN (~1.42 GB `aim-maps/`, `aim-viewmodel/`, `media/`, `aim-audio/`):** Lưu trên S3-compatible / Cloudflare R2 (zero egress fee), cấu hình trả `Cross-Origin-Resource-Policy: cross-origin` và `Cache-Control: public, max-age=31536000, immutable`.

### 8.2. Những Việc Cần Thực Hiện Để Xuất Bản Web Static

1. **Bake Static Overlay:** Gộp `base/` làm nền và ghi đè `app/site/` lên trên. Áp trước toàn bộ 7 bản vá đang nằm trong `app/worker-test-main.cjs` và bản vá `SHOT_LOOP_FROM -> SHOT_LOOP_TO` từ `app/main.js:228-229` vào file tĩnh.
2. **Pre-inject UI và Ngôn ngữ:** Dùng hàm `themedForBrowser()` (`app/main.js:222-226`) làm tham chiếu để nhúng sẵn `LANG_HEAD` (mặc định `vi`), CSS (`HIDE_CSS`, `UI_CSS`, `THEME_CSS`, `OFFLINE_CSS`), `STARTUP_SCREEN_RUN` và `UI_SCRIPT_BATCH` (loại bỏ `exit-button.js` và `release-updates-ui.js`).
3. **Thay thế lớp Electron IPC & Server API:**
   - Xuất sẵn JSON tĩnh cho `/prod-api/api/v1/public/val/aimlab/workshop`; đưa hàm biến đổi `enemyRank.sceneWithRank()` và `drillShuffle.shuffleScene()` ra client-side `fetch` interceptor hoặc Edge Function.
   - Với `app/valorant-import.js` (vốn đã là parser thuần JS): Thay `app/valorant-import-ipc.js` bằng `<input type="file" multiple>` / Drag & Drop để người dùng chọn 3 file config VALORANT trong trình duyệt.
   - Chuyển lưu trữ của Studio (`app/studio-store.js`) và Custom Hit Sound sang `IndexedDB` kết hợp Export/Import `.json` (và bỏ kiểm tra chỉ chạy trong Electron tại `app/studio/studio.js:4151`).

### 8.3. Ranh Giới Kỹ Thuật Giữa Desktop Electron và Web Browser

| Khả năng kỹ thuật | Desktop Electron (`Vaim`) | Web Browser thuần |
| --- | --- | --- |
| Tắt VSync và Unlimited FPS | Hỗ trợ trực tiếp (`--disable-gpu-vsync`, `MessageChannel` loop) | Bị giới hạn bởi tần số quét màn hình (`requestAnimationFrame`) |
| Giữ Fullscreen khi nhấn `Esc` | Dùng `win.setFullScreen(true)`, phím `Esc` chỉ mở menu Pause | Không thể chặn: chuẩn bảo mật trình duyệt tự thoát Fullscreen khi nhấn/giữ `Esc` |
| Dữ liệu bền vững và Auto-Backup | Lưu cố định tại `%APPDATA%\Vaim` + tự sao lưu `%APPDATA%\Vaim-Backups` | Lưu tại trình duyệt, dễ mất khi xóa site data |
| Tải tài nguyên bản đồ nặng | Sẵn toàn bộ ~1.42 GB trên đĩa, chạy 100% Offline | Tải từng bản đồ (~12–92 MB/map) qua CDN |

---

## 9. Quy Trình Phát Triển, Kiểm Thử và Đóng Gói

### 9.1. Biến Môi Trường Điều Khiển Runtime

| Biến môi trường | Giá trị / Định dạng | Tác dụng |
| --- | --- | --- |
| `AIM_PORT` | Số nguyên `1024..65535` | Ghi đè cổng HTTP cục bộ (mặc định `8000` khi packaged, `8137` khi dev; ưu tiên sau CLI `--port=`). |
| `AIM_PROFILE` | Đường dẫn thư mục | Ghi đè thư mục chứa `appData` và `userData` khi kiểm thử. |
| `AIM_FRAME_LOG` | `"1"` | Bật tiêm `app/frame-log.js` để ghi lại thông số các frame chậm vào `diagnostics/frame-logs/`. |
| `AIM_COMMUNITY_WORKSHOP` | `"1"` | Bật lại tab Community Workshop, `window.__aimDesktop.workshop` và nút Publish trong Studio. |
| `AIM_WORKSHOP_API` | URL `http(s)://...` | Chỉ định địa chỉ Backend Community Workshop tùy chỉnh khi `AIM_COMMUNITY_WORKSHOP=1`. |
| `AIM_DISCORD_CLIENT_ID` | Chuỗi Client ID | Discord OAuth2 Client ID cho tính năng đăng nhập Workshop. |
| `AIM_UPDATE_PREVIEW_VERSION` | Chuỗi `X.Y.Z` | Dùng ở chế độ dev (`!app.isPackaged`) để giả lập phiên bản thấp hơn và xem thử hộp thoại cập nhật. |
| `AIM_WORKER_PROBE` / `AIM_WORKER_PROBE_PORT` | `"1"` / Port | Bật cơ chế probe console và chạy script kiểm tra qua `previews/worker-test/` trong `worker-test-main.cjs`. |

### 9.2. Lệnh Chạy, Kiểm Thử và Đóng Gói

Chạy trong thư mục `app/`:

- `npm start`: Tự động chạy `node ../scripts/build-scenarios.mjs` để tạo `app/training-set.json` rồi khởi động Electron bằng `app/main.js` (cổng `8137`, profile `test-data/Vaim`).
- `npm run check`: Chạy `node ../scripts/build-scenarios.mjs --check` xác thực toàn bộ 104 scenario trong `scenarios/`.
- `npm run build`: Chạy `prebuild` rồi gọi `electron-builder --win portable nsis` (Electron `^44.9.2`, electron-builder `^26.15.3`). Đóng gói `base/`, `app/site/` (lọc bỏ `**/source.json`), `site_meta.json`, dùng `worker-test-main.cjs` làm entry và xuất ra `app/dist/Vaim.exe` (Portable) cùng `app/dist/Vaim-Setup.exe` (NSIS Installer).

Chạy ở thư mục gốc repository:

- `node scripts/test-release-updates.cjs`: Bộ 13 test cho quy trình tải release, verify SHA-256, chọn thư mục và dọn file tạm của `app/release-updates.js`.
- `node scripts/test-valorant-import.cjs`: Bộ 6 test cho bộ phân tích `.ini` / `.json` cấu hình VALORANT.
- `npx electron app/worker-test-main.cjs`: Kiểm thử trực tiếp luồng Worker + các bản hot-patch `assert.equal` trước khi đóng gói release.

### 9.3. Checklist Kiểm Tra Trước Khi Phát Hành Bản Mới

1. Chạy `node --check` trên toàn bộ script sửa đổi trong `app/` và `scripts/`.
2. Chạy `node scripts/build-scenarios.mjs --check`, `node scripts/test-release-updates.cjs`, `node scripts/test-valorant-import.cjs`.
3. Kiểm tra thực tế bằng `npx electron app/worker-test-main.cjs` để bảo đảm không có chuỗi neo nào trong `BiMsX6Xn.js`, `Dc2Dm9E6.js`, `OkAdunfX.js` bị gãy `assert.equal`.
4. Kiểm tra trong game ở cả chế độ Tiếng Việt (`vi`) và Tiếng Anh (`en`): Sảnh chính, đổi ngôn ngữ, Cài đặt Hình ảnh (Potato/Smooth aim/Map culling), Collection, Target Workshop, Studio 2D/3D/Detailed, Copycat, và Nhập cấu hình VALORANT.

---

## 10. Rủi Ro Kỹ Thuật, Bảo Mật và Phạm Vi Bản Quyền

### 10.1. Các Điểm Dễ Phát Sinh Lỗi Khi Bảo Trì

- **Độ nhạy của Hot-Patch (`app/worker-test-main.cjs:17-88`):** Vì bản release sử dụng `worker-test-main.cjs` làm entry và kiểm tra chính xác bằng `assert.equal()`, mọi chỉnh sửa vô tình chạm vào chuỗi đích trong `BiMsX6Xn.js`, `Dc2Dm9E6.js`, `OkAdunfX.js`, `threaded-game-bridge.mjs`, `recording-clock.mjs` hoặc `scenario-loading.mjs` sẽ làm ứng dụng đóng ngay lúc khởi động dù `npm start` vẫn chạy bình thường.
- **Sai lệch giữa 2 bản sao bundle:** Chỉnh sửa chỉ trong `app/site/next/js/` mà bỏ sót `app/site/_assets/r20261021-1/next/js/` (hoặc ngược lại) có thể gây lệch hành vi giữa sảnh chính, màn chơi và Studio Detailed view.

### 10.2. Hạng Mục Cải Tiến Bảo Mật và Dữ Liệu Ưu Tiên

1. **Bổ sung `safeJoin` cho Backup IPC (`app/backups.js:124-153`):** `aim:backups:restore` và `aim:backups:export` hiện ghép đường dẫn qua `path.join(root(), String(id))`. Nên xác thực định dạng `id` hoặc áp dụng `safeJoin` giống `main.js` để khóa chặt phạm vi thư mục `%APPDATA%\Vaim-Backups`.
2. **Mở rộng phạm vi sao lưu (`app/backups.js:15`):** `DATA_DIRS` hiện chưa bao gồm `studio-runs`, `studio-bots`, `custom-sounds`, `shell-settings.json`, `drill-names.json`, `enemy-ranks.json`. Có thể bổ sung vào quy trình backup định kỳ ở bản cập nhật kế tiếp.
3. **Chuẩn hóa kiểm tra `senderFrame` trên mọi kênh IPC:** Các kênh `aim:updates:*`, `aim:valorant:*`, `aim:app:quit`, `aim:preparation:error` đã kiểm tra `senderFrame === mainFrame`; nên áp dụng đồng nhất cho các handler `aim:backups:*`, `aim:studio:*`, `aim:hitsound:*` và `aim:workshop:*`.
4. **Mã hóa Token Workshop khi mở lại Backend:** `<userData>/workshop-session.json` (`app/main.js:257-266`) hiện lưu JSON thuần; khi triển khai Community Workshop trực tuyến, nên bọc token bằng `electron.safeStorage`.

### 10.3. Phạm Vi Giấy Phép và Bản Quyền Tài Nguyên

- Mã nguồn shell Electron, giao diện bổ sung, Studio và các kịch bản trong kho lưu trữ này được phát hành theo giấy phép **MIT** ([LICENSE](../LICENSE)), kế thừa từ dự án gốc [unkwsr/open-aim](https://github.com/unkwsr/open-aim) (`Copyright (c) 2026 unkwsr`) và tiếp tục phát triển cho Vaim (`Copyright (c) 2026 trchicuong`).
- Lớp nền web game trong `base/` cùng ý tưởng và kỹ thuật nén bản đồ ban đầu có nguồn gốc từ [ishoutu.cn/aim](https://ishoutu.cn/aim).
- Các tài nguyên mô hình 3D, bản đồ, vũ khí, nhân vật và hiệu ứng thuộc quyền sở hữu trí tuệ của **Riot Games**. Ứng dụng chỉ phục vụ mục đích phi thương mại cho cộng đồng luyện tập kỹ năng cá nhân, không liên kết và không được bảo trợ bởi Riot Games.
