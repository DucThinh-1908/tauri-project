import { invoke, isTauri } from "@tauri-apps/api/core";

/** Gọi lệnh Rust. Báo lỗi dễ hiểu khi trang được mở bằng trình duyệt thường. */
async function call<T>(command: string, args?: Record<string, unknown>) {
  if (!isTauri()) {
    throw new Error("Hãy mở bằng cửa sổ Tauri (npm run app:dev) để gọi Rust.");
  }
  return invoke<T>(command, args);
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

// Mỗi lệnh Rust có một hàm tương ứng ở đây.
export const api = {
  greet: (name: string) => call<string>("greet", { name }),
};
