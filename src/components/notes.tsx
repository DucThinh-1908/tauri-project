"use client";

import { useEffect, useState } from "react";
import { NoteForm } from "@/components/note-form";
import { api, errorMessage, type Note } from "@/lib/api";

export function Notes() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .listNotes()
      .then(setNotes)
      .catch((cause) => setError(errorMessage(cause)));
  }, []);

  /** Chạy một thao tác rồi tải lại danh sách. Trả về true nếu thành công. */
  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      setNotes(await api.listNotes());
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <NoteForm onSave={(input) => run(() => api.createNote(input))} />

      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}
      {!notes && !error && <p>Đang tải...</p>}
      {notes?.length === 0 && <p>Chưa có ghi chú nào.</p>}

      <ul className="flex flex-col gap-3">
        {notes?.map((note) => (
          <li key={note.id} className="rounded border border-zinc-400/50 p-4">
            {editingId === note.id ? (
              <NoteForm
                note={note}
                onCancel={() => setEditingId(null)}
                onSave={async (input) => {
                  const saved = await run(() => api.updateNote(note.id, input));
                  if (saved) setEditingId(null);
                  return saved;
                }}
              />
            ) : (
              <>
                <h2 className="font-semibold break-words">{note.title}</h2>
                <p className="break-words whitespace-pre-wrap">
                  {note.content}
                </p>
                <div className="mt-2 flex items-center gap-4 text-sm">
                  <time className="mr-auto opacity-60">
                    {new Date(note.updatedAt * 1000).toLocaleString("vi-VN")}
                  </time>
                  {deletingId === note.id ? (
                    <>
                      <span>Xóa ghi chú này?</span>
                      <button
                        type="button"
                        className="font-medium text-red-500"
                        onClick={async () => {
                          await run(() => api.deleteNote(note.id));
                          setDeletingId(null);
                        }}
                      >
                        Xóa hẳn
                      </button>
                      <button type="button" onClick={() => setDeletingId(null)}>
                        Không
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditingId(note.id)}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingId(note.id)}
                      >
                        Xóa
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
