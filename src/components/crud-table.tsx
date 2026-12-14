"use client";

import { useEffect, useState, type FormEvent } from "react";
import { errorMessage, type CrudApi } from "@/lib/api";

export type Field<Item> = {
  name: Exclude<keyof Item, "id"> & string;
  label: string;
  type?: "text" | "number";
  /** Cách hiển thị trong bảng. Mặc định là hiện nguyên giá trị. */
  format?: (item: Item) => string;
};

type Props<Item, Input> = {
  /** Tên một dòng, viết thường. Ví dụ: "sản phẩm". */
  itemLabel: string;
  fields: Field<Item>[];
  api: CrudApi<Item, Input>;
};

const buttonClass =
  "rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50";

/** Bảng danh sách kèm form thêm, sửa và nút xóa, dùng chung cho mọi loại dữ liệu. */
export function CrudTable<
  Item extends { id: number },
  Input extends Omit<Item, "id">,
>({ itemLabel, fields, api }: Props<Item, Input>) {
  const emptyValues = Object.fromEntries(fields.map((f) => [f.name, ""]));

  const [items, setItems] = useState<Item[] | null>(null);
  const [values, setValues] = useState<Record<string, string>>(emptyValues);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .list()
      .then(setItems)
      .catch((cause) => setError(errorMessage(cause)));
  }, [api]);

  /** Chạy một thao tác rồi tải lại danh sách. Trả về true nếu thành công. */
  async function run(action: () => Promise<unknown>) {
    setError("");
    setBusy(true);
    try {
      await action();
      setItems(await api.list());
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function resetForm() {
    setEditingId(null);
    setValues(emptyValues);
  }

  function startEdit(item: Item) {
    setError("");
    setDeletingId(null);
    setEditingId(item.id);
    setValues(
      Object.fromEntries(fields.map((f) => [f.name, String(item[f.name])])),
    );
    window.scrollTo({ top: 0 });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // Ô nhập luôn trả về chuỗi, nên ô số phải đổi sang number trước khi gửi cho Rust.
    const input = Object.fromEntries(
      fields.map((f) => [
        f.name,
        f.type === "number" ? Number(values[f.name]) : values[f.name],
      ]),
    ) as unknown as Input;

    const saved = await run(() =>
      editingId === null ? api.create(input) : api.update(editingId, input),
    );
    if (saved) resetForm();
  }

  async function handleDelete(id: number) {
    const deleted = await run(() => api.remove(id));
    setDeletingId(null);
    if (deleted && editingId === id) resetForm();
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-3">
          {fields.map((field) => (
            <label key={field.name} className="flex flex-col gap-1 text-sm">
              {field.label}
              <input
                className="w-full rounded border border-zinc-400 bg-transparent px-3 py-2 text-base"
                value={values[field.name]}
                onChange={(event) =>
                  setValues({ ...values, [field.name]: event.target.value })
                }
                {...(field.type === "number" && {
                  type: "number",
                  required: true,
                  min: 0,
                  max: 999_999_999_999,
                  step: 1,
                })}
              />
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className={buttonClass}>
            {editingId === null ? `Thêm ${itemLabel}` : "Lưu thay đổi"}
          </button>
          {editingId !== null && (
            <button type="button" onClick={resetForm} className="px-4 py-2">
              Hủy
            </button>
          )}
        </div>
      </form>

      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}
      {!items && !error && <p>Đang tải...</p>}
      {items?.length === 0 && <p>Chưa có {itemLabel} nào.</p>}

      {items && items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-400">
                {fields.map((field) => (
                  <th
                    key={field.name}
                    className={`p-2 ${field.type === "number" ? "text-right" : ""}`}
                  >
                    {field.label}
                  </th>
                ))}
                <th className="p-2 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className={`border-b border-zinc-400/30 ${editingId === item.id ? "bg-blue-500/10" : ""}`}
                >
                  {fields.map((field) => (
                    <td
                      key={field.name}
                      className={`p-2 break-words ${field.type === "number" ? "text-right tabular-nums" : ""}`}
                    >
                      {field.format
                        ? field.format(item)
                        : String(item[field.name])}
                    </td>
                  ))}
                  <td className="p-2 text-right whitespace-nowrap">
                    {deletingId === item.id ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(item.id)}
                          className="font-medium text-red-500"
                        >
                          Xóa hẳn
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(null)}
                          className="ml-4"
                        >
                          Không
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={() => startEdit(item)}>
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(item.id)}
                          className="ml-4"
                        >
                          Xóa
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
