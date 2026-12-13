# Vaim

> Ứng dụng luyện tập ngắm bắn VALORANT offline trên bản đồ thực với độ giật súng và độ chính xác di chuyển thực tế, giao diện Tiếng Việt mặc định và trình tự tạo bài tập Studio tích hợp.

[Tải cho Windows (v1.1.3)](https://github.com/trchicuong/vaim/releases/latest/download/Vaim-Setup.exe) | [Điểm mới ở v1.1.3](#điểm-mới-ở-v113) | [Discord cộng đồng](https://discord.gg/DGK4tCvVWy) | [Tự tạo bài tập](#tự-tạo-bài-tập) | [Chạy từ mã nguồn](#chạy-từ-mã-nguồn) | [Tài liệu kỹ thuật](docs/SOURCE_CODE_ANALYSIS.md)

![Luyện tập đối đầu bot trên Sunset với RGX Vandal](docs/images/hero-sunset.png)

---

## Điểm mới ở v1.1.3

- **Đổi skin ngay trong trận & Tự động tập lại khi bị bot hạ:** Bổ sung nút **Đổi skin** ngay trong menu tạm dừng (`Esc`) để thay skin vũ khí/cận chiến tức thì không cần chơi lại vòng; thêm tùy chọn **Tự động tập lại khi bị bot hạ** trong _Cài đặt > Chung > Luyện tập_.
- **Thêm 4 dòng skin mới, cải thiện hoạt ảnh nạp đạn Vandal & mở rộng sao lưu:** Bổ sung **Aemondir Vandal** (4 màu kèm finisher), **Holo Meridian** (4 màu, Level 1 & Level 2 VFX), **Black Market Vandal** và cận chiến **Holoflare**; nâng cấp hoạt ảnh thay băng đạn Vandal; mở rộng tự sao lưu thêm lượt chạy/bot Studio và cài đặt shell cùng cơ chế tự phục hồi khi bản cập nhật nhanh bị gián đoạn.

- **Khắc phục triệt để lỗi cập nhật trong ứng dụng (`Failed to uninstall old application files... : 2`):** Vá bộ cài NSIS để tự động dọn thư mục cài cũ kèm cơ chế thử lại khi bị khóa tệp hoặc khi cài trên ổ đĩa khác `C:\` (như `D:\`, `E:\`), đóng sạch HTTP server và cửa sổ Electron trước khi thoát, đồng thời bổ sung script `build:pack` tạo gói **Delta Patch** (`Vaim-manifest.json`, `Vaim-pack-*.bin`) để các bản cập nhật sau chỉ tải phần tệp thay đổi.
- **Bộ 4 skin mới (16 biến thể) kèm hiệu ứng và âm thanh riêng:** Bổ sung **Ayakashi Phantom** (4 màu kèm hoạt ảnh finisher và kill banner), **Kogitsune** (5 biến thể gồm bản Red Lv1 không VFX), **Prime Karambit** (Level 1 / Level 2) và **Reaver Karambit** (5 biến thể gồm Level 1), cùng bản dịch Tiếng Việt đầy đủ trong Collection và Cài đặt.

- **Tạm dừng / tiếp tục nhanh bằng `Esc` và phím tắt `Equip last used item`:** Cho phép bấm `Esc` để tạm dừng và tiếp tục vòng đấu (kèm gợi ý nhấp chuột khóa con trỏ khi chưa có pointer lock), bổ sung phím tắt chuyển nhanh về vũ khí vừa cầm trước đó trong _Cài đặt > Điều khiển_.
- **Chuẩn hóa luật đấu đơn Iso Ult (`Kill Contract`):** Giữ thẻ bài tập **ISO ULT — Kill Contract**, tự động vô hiệu hóa kỹ năng/mua kỹ năng đặc vụ (kèm thông báo HUD) và cân chỉnh độ khó phản xạ bot đúng chuẩn đấu đơn.
- **Sảnh chọn trận mới (Match Lobby):** Chọn bản đồ trực quan, xem trước sơ đồ vị trí bot spawn và góc nhìn của bài tập ngay tại sảnh cùng các tùy chỉnh nhanh (thời lượng ván, chỉ tính Headshot, súng khởi đầu, tốc độ và khoảng cách tracking).
- **Playlists (Danh sách tập):** Gom nhiều bài tập thành chuỗi khởi động chạy nối tiếp tự động (kèm đếm ngược chuyển bài, xáo trộn thứ tự và chia sẻ hoặc nhập mã playlist offline `PL1`).
- **Bản đồ mới — Fracture (`canyon`):** Bổ sung đầy đủ các bài tập Pre-aim và giữ/retake site trên Fracture kèm hệ thống dây đu (zipline).
- **Chế độ & bài tập mới:** **Aim Rush** (Layout 1, Layout 2, Boxyard với tùy chọn số lượng bot), **Aim Reflex**, **Air Tracking**, **Bot Tracking / Bot Tracking 360**, đấu đơn **Iso Ult (Kill Contract)** và **Counter Raze Ult** (đóng vai Reyna hạ gục Raze trước khi chạm đất).
- **Đặc vụ mới (6 đặc vụ chơi được):** Nhấn `N` trong trận để chọn giữa **Jett**, **Neon**, **Chamber**, **Reyna** (Devour / Dismiss qua cầu linh hồn), **Iso** (giáp Double Tap) và **Raze** (Blast Pack / Showstopper).
- **Mở rộng kho vũ khí và skin (Collection):** Bổ sung **Mystbloom Phantom**, **Oni Phantom**, **Evori Dreamwings Vandal**, **Prime Vandal**, **Singularity Vandal**, **Prelude to Chaos Vandal**, **Solarstride Vandal**, **VCT 2025 Vandal & Karambit**, **Kuronami Sheriff**, **Kuronami Naru-Kami**, **Prime Kunai**, **Phaseguard Ghost & Splitter** cùng bộ vũ khí **Warden** và **Bandit**.
- **Nâng cấp Studio:** Hành vi bot **Hunter** (chủ động tìm đường quanh vật cản, wide swing, jiggle, crouch/jump peek, lùi về rồi peek lại), bot **Mirror** (phản chiếu chuyển động trực tiếp), **Auto trades**, điểm giữ tâm **Hold dot**, ảnh bìa 3D cho bài tập và trình xem **Standing Hitboxes** 3D (22 vùng trúng đạn).
- **Hình ảnh, gameplay và cập nhật:** Hiệu ứng **Máu (Blood)** kiểu VALORANT cho cú bắn đầu/thân/chân, **Bot ragdoll**, tùy chọn **Map textures (Flat)** và **Map lamps (2 nearest)** cho máy cấu hình yếu, **Toggle crouch**, **Hiện bot kế tiếp xuyên tường**, **Hồi giáp khi hạ gục bot** và cơ chế **Delta patch** giúp các lần cập nhật sau chỉ tải những tệp thay đổi.

## Tổng quan

Đi đúng các tuyến di chuyển thực tế và kiểm tra từng góc kê quen thuộc như trong trận đấu xếp hạng. Vaim tích hợp **119 bài tập** trên **12 bản đồ VALORANT** (**Abyss**, **Ascent**, **Bind**, **Corrode**, **Fracture**, **Haven**, **Icebox**, **Lotus**, **Pearl**, **Split**, **Summit**, **Sunset**), 3 đấu trường **Aim Rush / Aim Reflex** và **Trường bắn (Range)**. Bot có khả năng peek góc, tung flash, trade kill và bắn trả theo cấp độ.

- **Pre-aim:** Di chuyển theo tuyến và kê sẵn từng góc phổ biến trước khi chạm mặt đối thủ.
- **Retake và Giữ Site:** Tập phòng thủ site trước áp lực đẩy vào của bot, hoặc phối hợp chiếm lại site.
- **Chống Flash (Anti-flash):** Bot tung flash rồi swing ra đấu súng để rèn phản xạ quay né flash và dứt điểm.
- **Aim Rush & Aim Reflex:** Luyện phản xạ dọn nhiều bot tràn vào liên tục từ nhiều hướng với cấu hình số lượng bot tùy chọn.
- **Tracking & Đấu kỹ năng Đặc vụ:** Bám tâm mục tiêu chạy cắt ngang / nhảy liên hoàn (`Bot Tracking`, `Air Tracking`) hoặc thực chiến kèo **Iso Ult** và **Counter Raze Ult**.
- **Cơ bản (Target Workshop):** Luyện bắn mục tiêu lưới (gridshot), đa mục tiêu và tracking chuẩn 103 deg FOV.
- **10 bậc Rank bot:** Chọn từ `Off` và **Iron đến Radiant** cho từng bài tập. Mỗi bậc rank lưu kỷ lục riêng biệt; ở các bậc rank cao, bị hạ gục sẽ kết thúc lượt tập ngay lập tức.

## Sảnh Match Lobby và Playlists

- **Match Lobby:** Chọn nhanh từng bản đồ hoặc chế độ qua bảng chọn nghiêng (Slanted Map Picker), xem trước vị trí đặt bot cùng điểm xuất phát trên bản đồ 2D, chỉnh ngay độ khó Rank, thời lượng vòng đấu (`30s` đến `5 phút`), chế độ **Chỉ tính Headshot** (cho Aim Rush / Aim Reflex) hoặc số lượng bot ngay ở hàng dưới trước khi bấm Bắt đầu.
- **Playlists:** Tạo nhiều danh sách tập riêng, thêm bài tập với số vòng mong muốn, kéo thả sắp xếp hoặc bật **Xáo trộn**, chạy nối tiếp cả danh sách khởi động với bộ đếm giờ cá nhân ngay trên máy. Hỗ trợ xuất và nhập mã playlist offline `PL1...`.

## Tự tạo bài tập

Chọn một trong 12 bản đồ có sẵn hoặc tự dựng khu tập từ đầu trong **Studio (Creator)**:

![Chế độ 3D chi tiết trong Studio: đặt bot quanh bậc thang và cửa trên bản đồ Sunset](docs/images/studio-sunset.png)

| Tinh chỉnh bot                                                                                        | Xây dựng vật cản                                                                                   |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ![Điều chỉnh nhảy, ngồi, làm chậm khi trúng đạn và flash của bot](docs/images/studio-bot-options.png) | ![Dựng tường, thùng gỗ, cầu thang, dốc và tường cửa sổ trong Studio](docs/images/studio-build.png) |
| Tùy chỉnh nhảy, ngồi, hiệu ứng chậm khi trúng đạn, flash và hành vi Hunter / Mirror / Auto trades.    | Tự dựng vị trí che chắn bằng tường, thùng, cầu thang, dốc và ô cửa sổ.                             |

- Chuyển đổi linh hoạt giữa góc nhìn **2D**, **3D gọn** và **3D chi tiết (Detailed)** của bản đồ gốc để đặt bot chính xác trên thùng gỗ, bậc thang hay mép tường.
- Kết hợp nhiều hành vi bot: **Holder**, **Strafer**, **Peeker**, **Runner**, **Rusher** và **Hunter** (chủ động chọn góc peek mới, đẩy góc hoặc lùi lại sau phát bắn); cấu hình **Waves**, vạch kích hoạt, **Auto trades** và điểm giữ tâm **Hold dot**.
- **Copycat & Mirror bots:** Ghi lại chuyển động thật của bạn (strafe, ngồi, nhảy, nhịp bắn) vào **Runs library**, hoặc bật **Mirror** để bot phản chiếu tức thì mọi chuyển động của bạn.
- **Standing Hitboxes 3D:** Kiểm tra trực quan toàn bộ 22 khối va chạm đầu, thân và chân trên từng ngoại hình đặc vụ ngay trong Studio.

![Bot Copycat kèm lộ trình di chuyển đã ghi, điều khiển phát lại và lưu vào Runs library](docs/images/studio-copycat.png)

## Đặc vụ, Skin và Ngắm bắn

- Nhấn **N** trong lúc tập để đổi nhanh 6 đặc vụ: **Jett** (Tailwind, Updraft, Cloudburst, Blade Storm), **Neon** (High Gear, Slide), **Chamber** (Headhunter, Tour de Force), **Reyna** (Devour, Dismiss), **Iso** (Double Tap) và **Raze** (Blast Pack, Showstopper).
- Chọn skin vũ khí và cận chiến trong mục **Collection** (`Ghost`, `Sheriff`, `Vandal`, `Phantom`, `Guardian`, `Operator`, `Melee` gồm các bộ Champions, Kuronami, Primordium, RGX, Gaia, Oni, Mystbloom, Ayakashi, Aemondir, Holo Meridian, Black Market, Evori Dreamwings, Prime, Reaver, Kogitsune, Holoflare, Singularity, Prelude to Chaos, VCT 2025/2026 và nhiều cận chiến) kèm hiệu ứng kiểm tra vũ khí, âm thanh bắn và hiệu ứng hạ gục.
- Hỗ trợ vũ khí **Warden**, **Bandit**, hoạt ảnh ADS trên súng trường/SMG/súng nặng và ống ngắm Sniper cho Marshal, Outlaw, Operator.

| Ngắm ADS                                                                             | Ống ngắm Sniper                                                                    |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| ![Ngắm qua tâm điểm phát sáng trên RGX Vandal tại Sunset](docs/images/rifle-ads.png) | ![Hai mục tiêu trên Sunset nhìn qua ống ngắm Sniper](docs/images/sniper-scope.png) |
| Hoạt ảnh ngắm ADS cho súng trường, SMG và súng nặng.                                 | Ống ngắm Sniper cho Marshal, Outlaw và Operator.                                   |

| Gaia White Vandal                                | BlastX Phantom                            | Damascus Steel Karambit                                       |
| ------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------- |
| ![Gaia White Vandal](docs/images/gaia-white.png) | ![BlastX Phantom](docs/images/blastx.png) | ![Kiểm tra Damascus Steel Karambit](docs/images/karambit.png) |

## Hiệu năng và Phân tích lượt tập

- Mô phỏng 128-tick và dựng hình WebGL 2 chạy trên luồng Web Worker độc lập (`OffscreenCanvas`), tách khỏi luồng giao diện và hỗ trợ nhập chuột độ trễ thấp qua `SharedArrayBuffer`.
- Tích hợp **Smooth aim**, **Map culling**, **Map textures (Flat)**, **Map lamps (2 nearest)**, **Anti-aliasing (SMAA / MSAA / Off)**, **Bot ragdoll** và **Hiệu ứng Máu (Blood)** trong _Cài đặt > Hình ảnh_.
- **Biểu đồ độ lệch đạn (Shooting-error graph):** Hiển thị sai lệch từng phát bắn (vàng cho giật súng, xanh cho sai lệch di chuyển).
- Xem lại toàn bộ lượt tập qua **Replay 2D** cùng lịch sử luyện tập và thống kê thời gian đã tập chi tiết trên máy.

## Tiếng Việt mặc định và Cấu hình VALORANT

- **Giao diện Tiếng Việt mặc định:** Đặt Tiếng Việt làm ngôn ngữ khởi đầu và ưu tiên ở vị trí đầu tiên trong _Cài đặt > Ngôn ngữ_ (hỗ trợ Tiếng Việt, English, 한국어, 日本語, 中文 với hơn 4.530 chuỗi đã Việt hóa).
- **Nhập cài đặt từ VALORANT:** Đọc trực tiếp file cấu hình để nhập độ nhạy (hipfire, ADS, Scope), tâm ngắm (crosshair), phím tắt và VSync, có xem trước, sao lưu và Hoàn tác.
- **Sens tools:** Tính eDPI, cm/360 và quy đổi độ nhạy từ CS2, Apex Legends, Overwatch 2, Call of Duty, Destiny 2.
- **Tùy chỉnh hiển thị:** Giới hạn FPS theo màn hình, Không giới hạn hoặc 30–1000 FPS; chuyển đổi Toàn màn hình / Cửa sổ bằng `F11` (phím `Esc` không làm thoát toàn màn hình).
- **Hoạt động Offline 100% và Sao lưu tự động:** Toàn bộ dữ liệu, cài đặt, playlist và bài tập lưu cục bộ tại `%APPDATA%\Vaim` và tự động sao lưu mỗi lần khởi động sang `%APPDATA%\Vaim-Backups`. Tab Community Workshop và đăng nhập tài khoản được tắt mặc định để không phát sinh kết nối mạng ngoài ý muốn.

![Sens tools: tính eDPI, cm/360 và quy đổi độ nhạy từ game khác](docs/images/sens-tools.png)

_Quy đổi nhanh độ nhạy từ CS2, Apex Legends, Overwatch 2, Call of Duty hoặc Destiny 2._

## Tải và cài đặt (Windows 10 / 11)

1. Tải và chạy [Vaim-Setup.exe](https://github.com/trchicuong/vaim/releases/latest/download/Vaim-Setup.exe) (yêu cầu Windows 10/11 và GPU hỗ trợ WebGL 2).
2. Nhập cấu hình VALORANT của bạn hoặc thiết lập độ nhạy qua **Sens tools**.
3. Chọn bài tập có sẵn, gom thành **Playlist**, hoặc mở **Studio** để tự dựng bài tập mới.

Ứng dụng chạy máy chủ HTTP cục bộ trên cổng `8000`. Nếu cổng bị trùng, khởi chạy Vaim kèm tham số `--port=8001` (trong khoảng `1024` đến `65535`) hoặc đặt biến môi trường `AIM_PORT`. Dữ liệu trình duyệt được lưu theo từng cổng, nên hãy giữ nguyên cổng giữa các lần sử dụng.

## Chạy từ mã nguồn

Yêu cầu [Node.js](https://nodejs.org) phiên bản 20 trở lên. Toàn bộ tài nguyên game và kịch bản đã được tích hợp sẵn trong `base/` và `app/site/`.

```bash
git clone https://github.com/trchicuong/vaim.git
cd vaim/app
npm install
npm start
```

| Lệnh / Script                           | Thư mục chạy | Chức năng                                                                              |
| --------------------------------------- | ------------ | -------------------------------------------------------------------------------------- |
| `npm start`                             | `app/`       | Biên dịch `training-set.json` và chạy bản dev (profile `test-data/Vaim`, cổng `8137`). |
| `npm run check`                         | `app/`       | Kiểm tra tính hợp lệ của toàn bộ 119 file trong `scenarios/`.                          |
| `npm run verify`                        | `app/`       | Kiểm tra cú pháp, unit test, chuỗi neo Worker và cấu hình thương hiệu/offline Vaim.    |
| `npm run build`                         | `app/`       | Đóng gói bản Portable (`Vaim.exe`) và trình cài đặt (`Vaim-Setup.exe`).                |
| `npm run build:pack`                    | `app/`       | Tạo `Vaim-manifest.json` và `Vaim-pack-*.bin` cho cơ chế cập nhật Delta Patch.         |
| `node scripts/test-release-updates.cjs` | Gốc repo     | Chạy 13 unit test cho module tự động cập nhật.                                         |
| `node scripts/test-valorant-import.cjs` | Gốc repo     | Chạy 6 unit test cho bộ đọc cấu hình VALORANT.                                         |

Xem đặc tả kiến trúc chi tiết tại [docs/SOURCE_CODE_ANALYSIS.md](docs/SOURCE_CODE_ANALYSIS.md) và quy trình đồng bộ tài nguyên từ upstream tại [docs/UPSTREAM_SYNC.md](docs/UPSTREAM_SYNC.md).

## Cộng đồng

- Discord cộng đồng Vaim: [https://discord.gg/DGK4tCvVWy](https://discord.gg/DGK4tCvVWy)

## Nguồn gốc

- Kế thừa và phát triển tiếp từ dự án mã nguồn mở [unkwsr/open-aim](https://github.com/unkwsr/open-aim) (openVaim, giấy phép MIT) cho nền tảng desktop Electron, trình dựng bài tập Studio, bộ bản đồ 3D và hệ thống kịch bản lõi.
- Tri ân [ishoutu.cn/aim](https://ishoutu.cn/aim) cho ý tưởng gốc, lõi ứng dụng web nền và phương pháp nén dữ liệu bản đồ.

## Giấy phép và lưu ý

- Mã nguồn và các kịch bản tùy chỉnh trong kho lưu trữ này được phát hành theo giấy phép MIT ([LICENSE](LICENSE)).
- Xây dựng trên nền tảng [Electron](https://www.electronjs.org) và [three.js](https://threejs.org).
- Đây là dự án phi thương mại phục vụ mục đích luyện tập kỹ năng cá nhân, không liên kết và không được bảo trợ bởi Riot Games. VALORANT cùng tài nguyên bản đồ và vũ khí thuộc bản quyền của Riot Games.
