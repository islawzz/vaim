# Quy Trình Đồng Bộ Tài Nguyên Từ Upstream

Tài liệu này mô tả cơ chế đồng bộ bản đồ, skin vũ khí, đặc vụ, kịch bản luyện tập và bản vá engine từ kho nguồn gốc [unkwsr/open-aim](https://github.com/unkwsr/open-aim) về kho lưu trữ **Vaim** (`trchicuong/vaim`) mà không làm ghi đè thương hiệu, biểu tượng, ngôn ngữ Tiếng Việt mặc định, kiến trúc Offline 100% hay phiên bản phát hành riêng.

## Kiến trúc phân tách 3 lớp

Cơ chế đồng bộ chia toàn bộ kho mã nguồn thành 3 lớp rõ ràng, khai báo tại [scripts/upstream-sync.config.json](../scripts/upstream-sync.config.json):

| Lớp | Phạm vi đường dẫn chính | Cách xử lý khi đồng bộ |
| --- | --- | --- |
| Tài sản riêng được bảo vệ (`protectedPaths`) | `README.md`, `LICENSE`, `docs/`, `app/build/*`, `app/release-updates.js`, `app/release-updates-ui.js`, `app/patch-update.js`, `app/patch-apply.cjs`, `app/update-release-source.cjs`, `app/brand-name.js`, `app/language.js`, `app/i18n/vi.json`, `app/site/local/vaim-logo.png`, các favicon/manifest, bộ script `scripts/sync-*`, `scripts/apply-vaim-overlay.mjs`, `scripts/verify-vaim.mjs`, `scripts/build-update-pack.mjs`, `scripts/test-release-updates.cjs` | Tuyệt đối không ghi đè hoặc xóa khi lấy code từ `upstream` (bao gồm cả chặn kéo lại tệp updater cũ như `app/update-release-source.cjs`). |
| Vùng nhận cập nhật theo nhóm (`scopes`) | `assets` (`app/site/`, `base/`, `site_meta.json`), `scenarios`, `studio`, `i18n` (`runtime.js`, `ko/ja/zh`), `app` (`app/*.js`, `app/*.cjs`, `app/*.css`, `app/package.json`), `scripts` | Chỉ trích xuất các tệp có Git blob SHA thay đổi so với `HEAD` qua `git cat-file`, không tạo commit merge chéo lịch sử. |
| Lớp phủ tự động (`apply-vaim-overlay.mjs`) | Thương hiệu `Vaim` / `VAIM` (kể cả chuỗi kế thừa `AimTrainer` / `AIMTRAINER`), `appId` (`vn.trchicuong.vaim`), phiên bản hiện tại và script `build:pack` trong `app/package.json`, URL cập nhật & delta patcher (`patch-update.js`, `patch-apply.cjs`, `release-updates.js`, `release-updates-ui.js`), đóng sạch `httpServer` trong `app/main.js` khi thoát/cập nhật, link Discord `https://discord.gg/DGK4tCvVWy`, `userData` (`Vaim`), `Vaim-Backups`, mặc định Tiếng Việt (`vi`), cơ chế khóa Community Workshop offline (`COMMUNITY_WORKSHOP_ENABLED`, `WORKSHOP_HIDE_CSS`, gating 3 script Workshop trong `UI_SCRIPTS`, `shellInfo.workshopEnabled` trong `preload.js`, `workshopPicture` & `aim:workshop:avatar`), chuẩn hóa cả key và value của `ko/ja/zh.json` | Tự động chạy lại ngay sau khi chép tệp từ `upstream` để giữ đồng nhất cấu hình Vaim, cơ chế cập nhật sạch và bảo đảm chạy Offline 100%. |

## Kiểm tra trước khi đồng bộ

Chạy lệnh sau tại thư mục gốc repository (hoặc `npm run sync:check` trong `app/`):

```bash
node scripts/sync-upstream.mjs --check
```

Lệnh này thực hiện ở chế độ chỉ đọc:

1. Đảm bảo remote `upstream` trỏ tới `https://github.com/unkwsr/open-aim.git` với chiều push bị khóa (`DISABLED`).
2. Thực hiện `git fetch upstream main` và so sánh blob SHA giữa `HEAD` với `upstream/main`.
3. Hiển thị danh sách thay đổi được phân nhóm theo `assets`, `scenarios`, `studio`, `i18n`, `app`, `scripts` cùng số lượng tệp được bảo vệ.

## Thực hiện đồng bộ

### 1. Đồng bộ toàn bộ phạm vi chuẩn

Yêu cầu working tree sạch trước khi chạy (hoặc thêm `--allow-dirty` nếu muốn áp đè lên thay đổi chưa commit):

```bash
node scripts/sync-upstream.mjs --apply
```

Quy trình tự động thực hiện tuần tự:

1. Lưu lại số `version` hiện tại trong `app/package.json`.
2. Chép các tệp thay đổi trong toàn bộ `scopes` trừ `protectedPaths`.
3. Chạy [scripts/apply-vaim-overlay.mjs](../scripts/apply-vaim-overlay.mjs) để áp lại toàn bộ thương hiệu Vaim, khóa Workshop offline mặc định, ngôn ngữ Tiếng Việt và giữ nguyên `version`.
4. Chạy [scripts/build-scenarios.mjs](../scripts/build-scenarios.mjs) để biên dịch lại `app/training-set.json`.
5. Lưu commit đã đồng bộ vào `scripts/upstream-sync.state.json`.
6. Chạy [scripts/verify-vaim.mjs](../scripts/verify-vaim.mjs) để kiểm tra cú pháp, kịch bản, unit test, các chuỗi neo của `worker-test-main.cjs`, cấu hình thương hiệu/offline và danh sách key mới cần dịch thêm trong `app/i18n/vi.json`.

### 2. Chỉ đồng bộ tài nguyên game và bài tập mới (an toàn nhất)

Khi chỉ muốn lấy bản đồ, skin, đặc vụ và bài tập mới mà chưa muốn kéo thay đổi ở tầng code Electron trong `app/`:

```bash
node scripts/sync-upstream.mjs --apply --only=assets,scenarios
```

Các scope hợp lệ gồm: `assets`, `scenarios`, `studio`, `i18n`, `app`, `scripts`.

Nếu muốn xóa thêm các tệp đã bị upstream gỡ bỏ trong phạm vi đang chọn (vẫn tôn trọng `protectedPaths`), bổ sung cờ `--delete-removed`.

### 3. Áp lại lớp phủ Vaim hoặc kiểm tra độc lập

```bash
# Xem trước những file sẽ được overlay chỉnh sửa (không ghi file)
node scripts/apply-vaim-overlay.mjs --dry-run

# Áp lại lớp phủ Vaim sau khi chỉnh sửa thủ công
node scripts/apply-vaim-overlay.mjs

# Kiểm tra 6 bước và xuất key Tiếng Việt còn thiếu
node scripts/verify-vaim.mjs --write-missing-i18n

# Kiểm tra chế độ nghiêm ngặt cho bản phát hành (bắt buộc 0 key Tiếng Việt thiếu)
node scripts/verify-vaim.mjs --strict-i18n
```

## Xử lý các tình huống phát sinh sau khi sync

1. **Báo lỗi neo `ANCHOR` trong `verify-vaim.mjs`:**
   - Nghĩa là upstream đã thay đổi cấu trúc code rút gọn của `BiMsX6Xn.js`, `Dc2Dm9E6.js` hoặc `OkAdunfX.js` mà [app/worker-test-main.cjs](../app/worker-test-main.cjs) dùng `assert.equal` để vá nóng khi đóng gói bản Release.
   - Cần đối chiếu `app/worker-test-main.cjs` với bản của upstream (qua `--only=app` hoặc `git show upstream/main:app/worker-test-main.cjs`) trước khi chạy `npm run build`.
2. **Cảnh báo thiếu key dịch Tiếng Việt:**
   - Khi upstream thêm giao diện hoặc mô tả skin/bản đồ mới vào `ko.json` / `ja.json` / `zh.json`, `verify-vaim.mjs` sẽ liệt kê đúng các key còn thiếu trong [app/i18n/vi.json](../app/i18n/vi.json).
   - Dùng cờ `--write-missing-i18n` để xuất các key chưa dịch ra `scripts/missing-vi-keys.json`, dịch và gộp vào `app/i18n/vi.json`, xóa file tạm `scripts/missing-vi-keys.json` rồi xác nhận bằng `node scripts/verify-vaim.mjs --strict-i18n`.
3. **Kiểm tra thực tế trước khi commit và tăng version:**
   - Chạy `cd app && npm start` và `npx electron app/worker-test-main.cjs` ở thư mục gốc để kiểm tra trực tiếp sảnh mới, bản đồ mới (như Fracture), playlists, skin, hành vi offline (không gọi mạng ngoài) và giao diện Tiếng Việt rồi mới nâng version trong `app/package.json`, cập nhật tài liệu và tạo tag phát hành mới.
