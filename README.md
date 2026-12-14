# Hello Tauri

App desktop dùng **Tauri 2**, **Rust** và **Next.js** (static export), giao diện viết bằng React, TypeScript và Tailwind CSS.

## Yêu cầu

- Node.js 20.9 trở lên
- Rust (cài qua `rustup`)
- Microsoft C++ Build Tools kèm Windows SDK
- WebView2 (có sẵn trên Windows 11)

Kiểm tra máy đã đủ chưa: `npm run tauri info`

## Bắt đầu

```powershell
npm install
npm run app:dev
```

Nếu báo không tìm thấy `cargo`, hãy mở terminal mới. Riêng trên máy đặt Rust ở `D:\rust`, có thể chạy:

```powershell
pwsh -ExecutionPolicy Bypass -File .\dev.ps1
```

## Các lệnh

| Lệnh                | Công dụng                                                  |
| ------------------- | ---------------------------------------------------------- |
| `npm run app:dev`   | Mở app, tự cập nhật khi sửa code                           |
| `npm run app:exe`   | Tạo file `.exe`                                            |
| `npm run app:build` | Tạo bộ cài `.msi` và `.exe`                                |
| `npm run check`     | Chạy mọi kiểm tra: format, lint, kiểu dữ liệu, build, test |
| `npm run format`    | Tự format code TypeScript và Rust                          |
| `npm test`          | Chạy test Rust                                             |

File compile mặc định nằm ở `src-tauri/target`: file `.exe` trong `release/`, bộ cài trong `release/bundle/`. Muốn đặt ở ổ khác, tạo `.cargo/config.toml` (không đưa lên Git) với `target-dir` trong mục `[build]`.

## Cấu trúc

```
src/
  app/            Trang và layout của Next.js
  components/     Component React
  lib/api.ts      Nơi duy nhất gọi sang Rust
src-tauri/
  src/lib.rs      Khởi tạo app, khai báo các lệnh
  src/commands/   Các lệnh Rust, mỗi nhóm một file
  src/db.rs       Mở SQLite, tạo và nâng cấp bảng
  src/error.rs    Kiểu lỗi chung
  capabilities/   Quyền của cửa sổ app
  tauri.conf.json Tên app, cửa sổ, đóng gói
```

Giải thích các file cấu hình giao diện: [docs/giao-dien.md](docs/giao-dien.md).

## Dữ liệu

Sản phẩm, khách hàng và ghi chú lưu bằng SQLite tại `%APPDATA%\com.hellotauri.desktop\data.db`. Xóa file này là mất hết dữ liệu.

Muốn thêm bảng hoặc cột: thêm một câu SQL vào **cuối** mảng `MIGRATIONS` trong `src-tauri/src/db.rs`, không sửa câu đã có. App tự chạy phần còn thiếu khi mở.

## Thêm một danh sách mới

Làm theo mẫu sản phẩm, ví dụ với nhà cung cấp (`supplier`):

1. `src-tauri/src/db.rs`: thêm `CREATE TABLE suppliers (...)` vào cuối `MIGRATIONS`.
2. `src-tauri/src/commands/`: chép `products.rs` thành `suppliers.rs`, đổi tên và các cột, rồi thêm `pub mod suppliers;` vào `mod.rs`.
3. `src-tauri/src/lib.rs`: khai báo 4 lệnh `list_suppliers`, `create_supplier`, `update_supplier`, `delete_supplier`.
4. `src/lib/api.ts`: thêm type `Supplier` và dòng `suppliers: crud<Supplier>("supplier", "suppliers")`.
5. `src/components/suppliers.tsx`: chép `products.tsx`, sửa mảng `fields`.
6. `src/app/suppliers/page.tsx`: chép trang sản phẩm, rồi thêm link vào `src/components/nav.tsx`.

## Thêm một lệnh Rust mới

Ví dụ lệnh cộng hai số:

1. Tạo `src-tauri/src/commands/math.rs`:

   ```rust
   #[tauri::command]
   pub fn add(a: i32, b: i32) -> i32 {
       a + b
   }
   ```

2. Thêm `pub mod math;` vào `src-tauri/src/commands/mod.rs`.

3. Khai báo trong `src-tauri/src/lib.rs`:

   ```rust
   .invoke_handler(tauri::generate_handler![
       commands::greet::greet,
       commands::math::add,
   ])
   ```

4. Thêm vào object `api` trong `src/lib/api.ts`:

   ```ts
   add: (a: number, b: number) => call<number>("add", { a, b }),
   ```

5. Trong client component, gọi `await api.add(1, 2)`.

Tham số Rust viết `snake_case` (`user_name`) thì phía TypeScript truyền `camelCase` (`userName`).

## Lưu ý

- App không có server Node.js, nên không dùng được Server Actions, `cookies()`, rewrites, redirects hay ISR. Những việc đó viết bằng Rust.
- Route động như `/user/[id]` cần `generateStaticParams`. Với ID chỉ biết lúc chạy, dùng `/user?id=1`.
- Component gọi `api` phải có `"use client"`, và gọi trong event handler hoặc `useEffect`.
- Trước khi phát hành, đổi `identifier` và `productName` trong `src-tauri/tauri.conf.json`, rồi thay icon bằng `npm run tauri icon duong-dan-anh.png`.
