import { Notes } from "@/components/notes";

export default function NotesPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-3xl font-bold">Ghi chú</h1>
      <Notes />
    </main>
  );
}
