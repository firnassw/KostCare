"use client";

import React, { useState } from "react";
import { Check, Loader2, Plus, Receipt, Trash2 } from "lucide-react";
import { formatNumberDots, formatRupiah, parseNumberDots } from "@/lib/utils";
import type { StudentBootstrapData } from "./types";

interface TodoCardProps {
  todos: StudentBootstrapData["todos"];
  bills: StudentBootstrapData["finances"]["bills"];
  onUpdated: () => Promise<void>;
  onNotify?: (msg: string) => void;
}

export function TodoCard({ todos, bills, onUpdated, onNotify }: TodoCardProps) {
  const [view, setView] = useState<"bills" | "todos">("bills");

  const [billTitle, setBillTitle] = useState("");
  const [billAmountText, setBillAmountText] = useState("");
  const [billDueDay, setBillDueDay] = useState("1");
  const [addingBill, setAddingBill] = useState(false);
  const [payingId, setPayingId] = useState<number | null>(null);

  const [task, setTask] = useState("");
  const [addingTodo, setAddingTodo] = useState(false);

  const unpaidCount = bills.filter((b) => !b.isPaidThisMonth).length;
  const doneCount = todos.filter((t) => t.isDone).length;

  const handleAddBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseNumberDots(billAmountText);
    if (!billTitle.trim() || amount <= 0) return;
    setAddingBill(true);
    try {
      const res = await fetch("/api/student/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: billTitle.trim(),
          amount,
          dueDay: Number(billDueDay) || 1,
          isRecurring: true,
        }),
      });
      if (res.ok) {
        setBillTitle("");
        setBillAmountText("");
        setBillDueDay("1");
        await onUpdated();
      }
    } finally {
      setAddingBill(false);
    }
  };

  const handlePayBill = async (id: number) => {
    setPayingId(id);
    try {
      const res = await fetch(`/api/student/bills/${id}/pay`, { method: "POST" });
      if (res.ok) {
        await onUpdated();
        onNotify?.("Tagihan ditandai lunas & saldo otomatis terpotong.");
      }
    } finally {
      setPayingId(null);
    }
  };

  const handleDeleteBill = async (id: number) => {
    const res = await fetch(`/api/student/bills/${id}`, { method: "DELETE" });
    if (res.ok) await onUpdated();
  };

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = task.trim();
    if (!trimmed) return;
    setAddingTodo(true);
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
      setAddingTodo(false);
    }
  };

  const handleToggleTodo = async (id: number, isDone: boolean) => {
    const res = await fetch(`/api/student/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDone }),
    });
    if (res.ok) await onUpdated();
  };

  const handleDeleteTodo = async (id: number) => {
    const res = await fetch(`/api/student/todos/${id}`, { method: "DELETE" });
    if (res.ok) await onUpdated();
  };

  return (
    <div className="kos-card h-full flex flex-col">
      <div className="kos-card-head">
        <span className="font-display text-base font-bold text-kos-text">Tagihan &amp; Tugas Kos</span>
        <span className="text-xs text-[var(--color-muted)]">
          {view === "bills" ? (
            <>
              <span className="dose-register-label font-medium text-kos-text">{unpaidCount}</span> belum lunas
            </>
          ) : (
            <>
              <span className="dose-register-label font-medium text-kos-text">{doneCount}/{todos.length}</span> selesai
            </>
          )}
        </span>
      </div>

      <div className="p-6 flex-1 flex flex-col gap-4">
        <div className="seg grid-cols-2">
          <button
            type="button"
            data-active={view === "bills"}
            onClick={() => setView("bills")}
            className="seg-item"
          >
            Tagihan kos ({bills.length})
          </button>
          <button
            type="button"
            data-active={view === "todos"}
            onClick={() => setView("todos")}
            className="seg-item"
          >
            Tugas ({todos.length})
          </button>
        </div>

        {view === "bills" ? (
          <>
            <form onSubmit={handleAddBill} className="space-y-2.5">
              <input
                type="text"
                aria-label="Nama tagihan"
                value={billTitle}
                onChange={(e) => setBillTitle(e.target.value)}
                placeholder="Nama tagihan (Sewa kos, WiFi, Listrik)"
                className="kos-input"
                required
              />
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-muted)]">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Nominal tagihan"
                    value={billAmountText}
                    onChange={(e) => setBillAmountText(formatNumberDots(e.target.value))}
                    placeholder="Nominal"
                    className="kos-input pl-9 dose-register-label"
                    required
                  />
                </div>
                <input
                  type="number"
                  min={1}
                  max={31}
                  aria-label="Tanggal jatuh tempo"
                  value={billDueDay}
                  onChange={(e) => setBillDueDay(e.target.value)}
                  title="Tanggal jatuh tempo per bulan"
                  className="kos-input w-20 dose-register-label text-center"
                  required
                />
                <button
                  type="submit"
                  disabled={addingBill}
                  aria-label="Tambah tagihan"
                  className="btn btn-primary btn-icon h-11 w-11 flex-shrink-0"
                >
                  {addingBill ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" strokeWidth={2} />
                  )}
                </button>
              </div>
            </form>

            {bills.length === 0 ? (
              <div className="rounded-[10px] border border-dashed border-[var(--color-rule-strong)] p-6 text-center my-auto">
                <Receipt className="w-5 h-5 text-[var(--color-muted)] mx-auto mb-2" />
                <p className="text-sm text-[var(--color-ink-2)]">
                  Tambahkan sewa kos, listrik, atau WiFi agar Jatah Aman Harian otomatis menyisihkannya.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-rule)] max-h-60 overflow-y-auto">
                {bills.map((bill) => (
                  <li key={bill.id} className="py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-kos-text truncate">{bill.title}</div>
                      <div className="text-xs text-[var(--color-muted)]">
                        <span className="dose-register-label">{formatRupiah(bill.amount)}</span>, jatuh tempo tanggal <span className="dose-register-label">{bill.dueDay}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {bill.isPaidThisMonth ? (
                        <span className="tag tag-ok">
                          <Check className="w-3 h-3" /> Lunas
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={payingId === bill.id}
                          onClick={() => handlePayBill(bill.id)}
                          className="btn btn-secondary btn-sm text-xs"
                        >
                          {payingId === bill.id ? "..." : "Bayar"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteBill(bill.id)}
                        aria-label={`Hapus tagihan ${bill.title}`}
                        className="btn btn-ghost btn-icon w-9 h-9"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <form onSubmit={handleAddTodo} className="flex gap-2">
              <input
                type="text"
                aria-label="Tugas baru"
                value={task}
                onChange={(e) => setTask(e.target.value)}
                placeholder="Tugas kuliah atau urusan kos..."
                className="kos-input"
                required
              />
              <button
                type="submit"
                disabled={addingTodo}
                aria-label="Tambah tugas"
                className="btn btn-secondary btn-icon h-11 w-11 flex-shrink-0"
              >
                {addingTodo ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" strokeWidth={1.75} />
                )}
              </button>
            </form>

            {todos.length === 0 ? (
              <p className="text-center text-sm text-[var(--color-muted)] py-8">
                Belum ada tugas untuk hari ini
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-rule)] max-h-60 overflow-y-auto">
                {todos.map((item) => (
                  <li key={item.id} className="group h-11 flex items-center gap-3">
                    <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.isDone}
                        onChange={(e) => handleToggleTodo(item.id, e.target.checked)}
                        className="w-4 h-4 accent-[var(--color-accent)] cursor-pointer flex-shrink-0"
                      />
                      <span
                        className={`text-sm truncate ${
                          item.isDone ? "line-through text-[var(--color-muted)]" : "text-kos-text"
                        }`}
                      >
                        {item.task}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeleteTodo(item.id)}
                      aria-label={`Hapus tugas ${item.task}`}
                      className="btn btn-ghost btn-icon w-9 h-9 opacity-65 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
