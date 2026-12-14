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

// Khớp với struct Note và NoteInput trong src-tauri/src/commands/notes.rs.
export type Note = {
  id: number;
  title: string;
  content: string;
  /** Số giây tính từ 1/1/1970 (UTC). */
  updatedAt: number;
};

export type NoteInput = Pick<Note, "title" | "content">;

// Khớp với src-tauri/src/commands/products.rs.
export type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
};

// Khớp với src-tauri/src/commands/customers.rs.
export type Customer = {
  id: number;
  name: string;
  phone: string;
  email: string;
};

export type CrudApi<Item, Input> = {
  list: () => Promise<Item[]>;
  create: (input: Input) => Promise<Item>;
  update: (id: number, input: Input) => Promise<Item>;
  remove: (id: number) => Promise<void>;
};

/** Tạo 4 hàm gọi các lệnh list_<many>, create_<one>, update_<one>, delete_<one>. */
function crud<Item extends { id: number }>(
  one: string,
  many: string,
): CrudApi<Item, Omit<Item, "id">> {
  return {
    list: () => call(`list_${many}`),
    create: (input) => call(`create_${one}`, { input }),
    update: (id, input) => call(`update_${one}`, { id, input }),
    remove: (id) => call(`delete_${one}`, { id }),
  };
}

// Mỗi lệnh Rust có một hàm tương ứng ở đây.
export const api = {
  greet: (name: string) => call<string>("greet", { name }),

  listNotes: () => call<Note[]>("list_notes"),
  createNote: (input: NoteInput) => call<Note>("create_note", { input }),
  updateNote: (id: number, input: NoteInput) =>
    call<Note>("update_note", { id, input }),
  deleteNote: (id: number) => call<void>("delete_note", { id }),

  products: crud<Product>("product", "products"),
  customers: crud<Customer>("customer", "customers"),
};
