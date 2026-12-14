"use client";

import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";

export function GreetForm() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      setMessage(await api.greet(name));
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          className="rounded border border-zinc-400 bg-transparent px-3 py-2"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nhập tên của bạn"
          aria-label="Tên của bạn"
        />
        <button
          type="submit"
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          Xin chào
        </button>
      </form>
      <p role="status" className="min-h-6">
        {error ? <span className="text-red-500">{error}</span> : message}
      </p>
    </div>
  );
}
