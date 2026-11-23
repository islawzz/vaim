# Vaim

> Ứng dụng luyện tập ngắm bắn VALORANT trên bản đồ thực với độ giật súng và độ chính xác di chuyển thực tế, giao diện Tiếng Việt mặc định và hỗ trợ tự tạo bài tập.

[Tải cho Windows (v1.0.0)](https://github.com/trchicuong/vaim/releases/latest/download/Vaim-Setup.exe) | [Discord cộng đồng](https://discord.gg/DGK4tCvVWy) | [Tự tạo bài tập](#tự-tạo-bài-tập) | [Chạy từ mã nguồn](#chạy-từ-mã-nguồn) | [Tài liệu kỹ thuật](docs/SOURCE_CODE_ANALYSIS.md)

![Luyện tập đối đầu bot trên Sunset với RGX Vandal](docs/images/hero-sunset.png)

---

## Tổng quan

Đi đúng các tuyến di chuyển thực tế và kiểm tra từng góc kê quen thuộc như trong trận đấu xếp hạng. Vaim tích hợp **104 bài tập** trên **11 bản đồ VALORANT** (**Abyss**, **Ascent**, **Bind**, **Corrode**, **Haven**, **Icebox**, **Lotus**, **Pearl**, **Split**, **Summit**, **Sunset**) cùng **Trường bắn (Range)**. Bot có khả năng peek góc, tung flash, trade kill và bắn trả theo cấp độ.

- **Pre-aim:** Di chuyển theo tuyến và kê sẵn từng góc phổ biến trước khi chạm mặt đối thủ.
- **Retake và Giữ Site:** Tập phòng thủ site trước áp lực đẩy vào của bot, hoặc phối hợp chiếm lại site.
- **Chống Flash (Anti-flash):** Bot tung flash rồi swing ra đấu súng để rèn phản xạ quay né flash và dứt điểm.
- **Cơ bản (Target Workshop):** Luyện bắn mục tiêu lưới (gridshot), đa mục tiêu và tracking.
- **10 bậc Rank bot:** Chọn từ `Off` và **Iron đến Radiant** cho từng bài tập. Mỗi bậc rank lưu kỷ lục riêng biệt; ở các bậc rank cao, bị hạ gục sẽ kết thúc lượt tập ngay lập tức.

## Tự tạo bài tập

Chọn một bản đồ có sẵn hoặc tự dựng khu tập từ đầu trong **Studio (Creator)**:

![Chế độ 3D chi tiết trong Studio: đặt bot quanh bậc thang và cửa trên bản đồ Sunset](docs/images/studio-sunset.png)

| Tinh chỉnh bot                                                                                        | Xây dựng vật cản                                                                                   |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ![Điều chỉnh nhảy, ngồi, làm chậm khi trúng đạn và flash của bot](docs/images/studio-bot-options.png) | ![Dựng tường, thùng gỗ, cầu thang, dốc và tường cửa sổ trong Studio](docs/images/studio-build.png) |
| Tùy chỉnh nhảy, ngồi, hiệu ứng chậm khi trúng đạn và flash.                                           | Tự dựng vị trí che chắn bằng tường, thùng, cầu thang, dốc và ô cửa sổ.                             |

- Chuyển đổi linh hoạt giữa góc nhìn **2D**, **3D gọn** và **3D chi tiết (Detailed)** của bản đồ gốc để đặt bot chính xác trên thùng gỗ, bậc thang hay mép tường.
- Kết hợp nhiều hành vi bot: **Holder**, **Strafer**, **Peeker**, **Runner**, **Rusher**; cấu hình đợt bot theo **Waves**, vạch kích hoạt (trigger line), điều kiện sau khi hạ bot khác và ngẫu nhiên hóa điểm spawn.
- **Copycat bots:** Ghi lại chuyển động thật của bạn (strafe, ngồi, nhảy, nhịp bắn) và lưu vào **Runs library** để luyện đối đầu với chính lượt chạy của mình.

![Bot Copycat kèm lộ trình di chuyển đã ghi, điều khiển phát lại và lưu vào Runs library](docs/images/studio-copycat.png)

## Đặc vụ, Skin và Ngắm bắn

- Nhấn **N** trong lúc tập để đổi nhanh đặc vụ **Jett** (Dash, Updraft, Blade Storm), **Neon** hoặc **Chamber** (Headhunter, Tour de Force).
- Chọn skin vũ khí và cận chiến trong mục **Collection** (Champions, Kuronami, Primordium, RGX, Gaia Vandal; Recon, Helix, BlastX Phantom; Arcane, Singularity Sheriff và nhiều vũ khí cận chiến) kèm hiệu ứng kiểm tra vũ khí, âm thanh bắn và hiệu ứng hạ gục.
- Hỗ trợ hoạt ảnh ADS trên súng trường/SMG/súng nặng và ống ngắm Sniper cho Marshal, Outlaw, Operator.

| Ngắm ADS                                                                             | Ống ngắm Sniper                                                                    |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| ![Ngắm qua tâm điểm phát sáng trên RGX Vandal tại Sunset](docs/images/rifle-ads.png) | ![Hai mục tiêu trên Sunset nhìn qua ống ngắm Sniper](docs/images/sniper-scope.png) |
| Hoạt ảnh ngắm ADS cho súng trường, SMG và súng nặng.                                 | Ống ngắm Sniper cho Marshal, Outlaw và Operator.                                   |

| Gaia White Vandal                                | BlastX Phantom                            | Damascus Steel Karambit                                       |
| ------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------- |
| ![Gaia White Vandal](docs/images/gaia-white.png) | ![BlastX Phantom](docs/images/blastx.png) | ![Kiểm tra Damascus Steel Karambit](docs/images/karambit.png) |

## Hiệu năng và Phân tích lượt tập

- Mô phỏng 128-tick và dựng hình WebGL 2 chạy trên luồng Web Worker độc lập (`OffscreenCanvas`), tách khỏi luồng giao diện và hỗ trợ nhập chuột độ trễ thấp qua `SharedArrayBuffer`.
- Tích hợp **Smooth aim**, **Potato mode** và **Map culling** trong _Cài đặt > Hình ảnh_ để giữ khung hình ổn định trên nhiều cấu hình máy.
- **Biểu đồ độ lệch đạn (Shooting-error graph):** Hiển thị sai lệch từng phát bắn (vàng cho giật súng, xanh cho sai lệch di chuyển).
- Xem lại toàn bộ lượt tập qua **Replay 2D** cùng lịch sử luyện tập chi tiết.

## Tiếng Việt mặc định và Cấu hình VALORANT

- **Giao diện Tiếng Việt mặc định:** Đặt Tiếng Việt làm ngôn ngữ khởi đầu và ưu tiên ở vị trí đầu tiên trong _Cài đặt > Ngôn ngữ_ (hỗ trợ Tiếng Việt, English, 한국어, 日本語, 中文).
- **Nhập cài đặt từ VALORANT:** Đọc trực tiếp file cấu hình để nhập độ nhạy (hipfire, ADS, Scope), tâm ngắm (crosshair), phím tắt và VSync, có xem trước, sao lưu và Hoàn tác.
- **Sens tools:** Tính eDPI, cm/360 và quy đổi độ nhạy từ CS2, Apex Legends, Overwatch 2, Call of Duty, Destiny 2.
- **Tùy chỉnh hiển thị:** Giới hạn FPS theo màn hình, Không giới hạn hoặc 30–1000 FPS; chuyển đổi Toàn màn hình / Cửa sổ bằng `F11` (phím `Esc` không làm thoát toàn màn hình).
- **Hoạt động Offline và Sao lưu tự động:** Toàn bộ dữ liệu, cài đặt và bài tập lưu cục bộ tại `%APPDATA%\Vaim` và tự động sao lưu mỗi lần khởi động sang `%APPDATA%\Vaim-Backups`.

![Sens tools: tính eDPI, cm/360 và quy đổi độ nhạy từ game khác](docs/images/sens-tools.png)

_Quy đổi nhanh độ nhạy từ CS2, Apex Legends, Overwatch 2, Call of Duty hoặc Destiny 2._

## Tải và cài đặt (Windows 10 / 11)

1. Tải và chạy [Vaim-Setup.exe](https://github.com/trchicuong/vaim/releases/latest/download/Vaim-Setup.exe) (yêu cầu Windows 10/11 và GPU hỗ trợ WebGL 2).
2. Nhập cấu hình VALORANT của bạn hoặc thiết lập độ nhạy qua **Sens tools**.
3. Chọn bài tập có sẵn hoặc mở **Studio** để tự dựng bài tập mới.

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
| `npm run check`                         | `app/`       | Kiểm tra tính hợp lệ của toàn bộ 104 file trong `scenarios/`.                          |
| `npm run build`                         | `app/`       | Đóng gói bản Portable (`Vaim.exe`) và trình cài đặt (`Vaim-Setup.exe`).                |
| `node scripts/test-release-updates.cjs` | Gốc repo     | Chạy 13 unit test cho module tự động cập nhật.                                         |
| `node scripts/test-valorant-import.cjs` | Gốc repo     | Chạy 6 unit test cho bộ đọc cấu hình VALORANT.                                         |

Xem đặc tả kiến trúc chi tiết cho lập trình viên tại [docs/SOURCE_CODE_ANALYSIS.md](docs/SOURCE_CODE_ANALYSIS.md).

## Cộng đồng

- Discord cộng đồng Vaim: [https://discord.gg/DGK4tCvVWy](https://discord.gg/DGK4tCvVWy)

## Nguồn gốc

- Kế thừa và phát triển tiếp từ dự án mã nguồn mở [unkwsr/open-aim](https://github.com/unkwsr/open-aim) (openVaim, giấy phép MIT) cho nền tảng desktop Electron, trình dựng bài tập Studio, bộ bản đồ 3D và hệ thống kịch bản lõi.
- Tri ân [ishoutu.cn/aim](https://ishoutu.cn/aim) cho ý tưởng gốc, lõi ứng dụng web nền và phương pháp nén dữ liệu bản đồ.

## Giấy phép và lưu ý

- Mã nguồn và các kịch bản tùy chỉnh trong kho lưu trữ này được phát hành theo giấy phép MIT ([LICENSE](LICENSE)).
- Xây dựng trên nền tảng [Electron](https://www.electronjs.org) và [three.js](https://threejs.org).
- Đây là dự án phi thương mại phục vụ mục đích luyện tập kỹ năng cá nhân, không liên kết và không được bảo trợ bởi Riot Games. VALORANT cùng tài nguyên bản đồ và vũ khí thuộc bản quyền của Riot Games.
