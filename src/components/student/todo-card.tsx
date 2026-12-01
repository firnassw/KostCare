"use client";

import React, { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { StudentBootstrapData } from "./types";

interface TodoCardProps {
  todos: StudentBootstrapData["todos"];
  onUpdated: () => Promise<void>;
}

export function TodoCard({ todos, onUpdated }: TodoCardProps) {
  const [task, setTask] = useState("");
  const [adding, setAdding] = useState(false);

  const doneCount = todos.filter((t) => t.isDone).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = task.trim();
    if (!trimmed) return;
    setAdding(true);
    try {
      const res = await fetch("/api/student/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: trimmed }),
      });
      if (res.ok) {
        setTask("");
        await onUpdated();
      }
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (id: number, isDone: boolean) => {
    const res = await fetch(`/api/student/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDone }),
    });
    if (res.ok) await onUpdated();
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/student/todos/${id}`, { method: "DELETE" });
    if (res.ok) await onUpdated();
  };

  return (
    <div className="kos-card h-full flex flex-col">
      <div className="kos-card-head">
        <span className="kos-card-title">Tugas hari ini</span>
        {todos.length > 0 && (
          <span className="kos-meta font-mono tabular-nums">
            {doneCount}/{todos.length} selesai
          </span>
        )}
      </div>

      <div className="p-6 flex-1 flex flex-col gap-4">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            aria-label="Tugas baru"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Tugas baru"
            className="kos-input"
            required
          />
          <button
            type="submit"
            disabled={adding}
            aria-label="Tambah tugas"
            className="btn btn-secondary btn-icon h-10 w-10 flex-shrink-0"
          >
            {adding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </form>

        {todos.length === 0 ? (
          <p className="text-center text-[13px] text-[var(--c-muted)] py-8">
            Belum ada tugas untuk hari ini
          </p>
        ) : (
          <ul className="divide-y divide-[var(--c-border)]">
            {todos.map((item) => (
              <li key={item.id} className="group h-11 flex items-center gap-3">
                <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.isDone}
                    onChange={(e) => handleToggle(item.id, e.target.checked)}
                    className="w-4 h-4 accent-teal cursor-pointer flex-shrink-0"
                  />
                  <span
                    className={`text-sm truncate ${
                      item.isDone ? "line-through text-[var(--c-muted)]" : ""
                    }`}
                  >
                    {item.task}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Hapus tugas ${item.task}`}
                  className="btn btn-ghost btn-icon w-8 h-8 opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
