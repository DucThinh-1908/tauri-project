# Các file cấu hình tạo nên giao diện

Giao diện được tạo qua ba lớp: **Tauri mở cửa sổ → Next.js tạo trang → Tailwind tô kiểu**.

```
tauri.conf.json            mở cửa sổ, nạp trang web vào
└─ next.config.ts          quy định cách build trang
   └─ layout.tsx           khung HTML chung, nạp globals.css
      └─ page.tsx          nội dung trang chủ
         └─ greet-form.tsx ô nhập tên và nút bấm
```

## Muốn sửa gì thì vào đâu

| Muốn đổi                           | Sửa file                                                            |
| ---------------------------------- | ------------------------------------------------------------------- |
| Kích thước, tiêu đề cửa sổ         | [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json)         |
| Màu nền, font chung                | [`src/app/globals.css`](../src/app/globals.css)                     |
| Phần chung cho mọi trang, như menu | [`src/app/layout.tsx`](../src/app/layout.tsx)                       |
| Nội dung trang chủ                 | [`src/app/page.tsx`](../src/app/page.tsx)                           |
| Ô nhập, nút bấm                    | [`src/components/greet-form.tsx`](../src/components/greet-form.tsx) |
| Thêm trang mới                     | Tạo `src/app/ten-trang/page.tsx`, trang có đường dẫn `/ten-trang`   |

## 1. Cửa sổ app: `src-tauri/tauri.conf.json`

```json
"build": {
  "frontendDist": "../out",
  "devUrl": "http://localhost:1420",
  "beforeDevCommand": "npm run dev",
  "beforeBuildCommand": "npm run build"
},
"app": {
  "windows": [
    { "title": "Hello Tauri", "width": 800, "height": 600, "resizable": true, "fullscreen": false }
  ]
}
```

| Mục                        | Ý nghĩa                                                |
| -------------------------- | ------------------------------------------------------ |
| `app.windows`              | Tiêu đề, kích thước, cho phép kéo giãn, toàn màn hình  |
| `build.devUrl`             | Khi phát triển, cửa sổ nạp trang từ địa chỉ này        |
| `build.frontendDist`       | Khi đóng gói, cửa sổ nạp file tĩnh trong thư mục `out` |
| `build.beforeDevCommand`   | Lệnh tự chạy trước khi mở app ở chế độ phát triển      |
| `build.beforeBuildCommand` | Lệnh tự chạy trước khi đóng gói                        |
| `bundle.icon`              | Icon của app                                           |

> Cổng 1420 có ở cả `devUrl` và lệnh `dev` trong `package.json`. Nếu đổi thì phải đổi cả hai.

## 2. Cách build trang: `next.config.ts`

- **`output: "export"`**: xuất trang thành HTML, CSS và JS tĩnh vào thư mục `out`. Dòng này bắt buộc, vì app không có server Node.js.
- **`images.unoptimized`**: tắt tính năng tối ưu ảnh, vì tính năng này cần server.
- **`turbopack.rules`**: cho mọi file `.css` đi qua Tailwind. Thiếu phần này thì các class như `bg-blue-600` không có tác dụng.

## 3. Màu sắc và font: `src/app/globals.css`

- **`@import "tailwindcss"`**: nạp Tailwind.
- **`:root`**: khai báo màu nền và màu chữ.
- **`@media (prefers-color-scheme: dark)`**: đổi màu khi Windows ở chế độ tối.
- **`@theme inline`**: biến các màu trên thành class Tailwind, ví dụ `bg-background`, `text-foreground`.
- **`body`**: áp dụng màu và font cho toàn trang.

Tailwind được cấu hình ngay trong file CSS này, nên project không có `tailwind.config.js`.

### Ví dụ: thêm một màu riêng

Thêm một dòng vào `@theme inline`:

```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-brand: #7c3aed;
}
```

Sau đó dùng được ngay `bg-brand`, `text-brand`, `border-brand` trong component.

## 4. Khung trang và nội dung

- **`src/app/layout.tsx`**: khung HTML bao quanh mọi trang. File này nạp `globals.css` và khai báo `metadata` của trang. Tiêu đề cửa sổ thì nằm ở `tauri.conf.json`.
- **`src/app/page.tsx`**: trang chủ, chỉ sắp xếp các component.
- **`src/components/`**: các component. Component có tương tác (bấm nút, nhập chữ) cần dòng `"use client"` ở đầu file.

## 5. Các file hỗ trợ

| File                                                                            | Vai trò                                                                          |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [`package.json`](../package.json)                                               | Danh sách thư viện và các lệnh `npm run ...`                                     |
| [`tsconfig.json`](../tsconfig.json)                                             | Cấu hình TypeScript, quy định `@/` là thư mục `src/`                             |
| [`src-tauri/capabilities/default.json`](../src-tauri/capabilities/default.json) | Quyền Tauri mà giao diện được dùng. Thêm plugin thì thường phải thêm quyền ở đây |

`eslint.config.mjs`, `.prettierrc.json` và `.editorconfig` chỉ để kiểm tra và format code, không ảnh hưởng đến giao diện.

## Thử nhanh

1. Chạy `npm run app:dev`.
2. Trong `src/components/greet-form.tsx`, đổi `bg-blue-600` thành `bg-green-600`.
3. Lưu file. Nút đổi màu ngay, không cần mở lại app.

Sửa `tauri.conf.json` hoặc code Rust thì app sẽ tự khởi động lại.
