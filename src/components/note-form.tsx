"use client";

import { useState, type FormEvent } from "react";
import type { Note, NoteInput } from "@/lib/api";

type Props = {
  /** Có giá trị: đang sửa ghi chú này. Không có: đang thêm mới. */
  note?: Note;
  /** Trả về true khi lưu thành công. */
  onSave: (input: NoteInput) => Promise<boolean>;
  onCancel?: () => void;
};

const fieldClass =
  "w-full rounded border border-zinc-400 bg-transparent px-3 py-2";

export function NoteForm({ note, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const saved = await onSave({ title, content });
    setSaving(false);
    if (saved && !note) {
      setTitle("");
      setContent("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        className={fieldClass}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Tiêu đề"
        aria-label="Tiêu đề"
      />
      <textarea
        className={fieldClass}
        rows={3}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Nội dung"
        aria-label="Nội dung"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {note ? "Lưu" : "Thêm"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-4 py-2">
            Hủy
          </button>
        )}
      </div>
    </form>
  );
}
