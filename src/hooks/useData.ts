import { useState } from "react";
import { CATS, PAY, type Budgets, type Expense, type NewExpense } from "../lib/utils";

const KEY = "spendwise-data-v1";
type Store = { expenses: Expense[]; budgets: Budgets };
const uid = () => (typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const sortEx = (a: Expense[]) => [...a].sort((x, y) => (y.spent_on + y.spent_time).localeCompare(x.spent_on + x.spent_time));

function read(): Store {
  try {
    const r = localStorage.getItem(KEY);
    if (r) {
      const p = JSON.parse(r);
      return { expenses: Array.isArray(p.expenses) ? p.expenses : [], budgets: p.budgets && typeof p.budgets === "object" ? p.budgets : {} };
    }
  } catch { /* ignore broken data */ }
  return { expenses: [], budgets: {} };
}

export function useData() {
  const [s, setS] = useState<Store>(read);
  const [error, setError] = useState("");
  const commit = (n: Store) => {
    try { localStorage.setItem(KEY, JSON.stringify(n)); setError(""); }
    catch { setError("Browser storage is full or blocked, so your latest change was not saved."); }
    setS(n);
  };
  const save = async (x: NewExpense, id?: string) => {
    const list = id ? s.expenses.map((e) => (e.id === id ? { ...x, id } : e)) : [...s.expenses, { ...x, id: uid() }];
    commit({ ...s, expenses: sortEx(list) });
  };
  const saveMany = async (xs: NewExpense[]) => commit({ ...s, expenses: sortEx([...s.expenses, ...xs.map((x) => ({ ...x, id: uid() }))]) });
  const remove = async (id: string) => commit({ ...s, expenses: s.expenses.filter((e) => e.id !== id) });
  const setBudget = async (category: string, amount: number) => {
    const b = { ...s.budgets };
    if (amount > 0) b[category] = amount; else delete b[category];
    commit({ ...s, budgets: b });
  };
  const exportJson = () => JSON.stringify({ app: "spendwise", version: 1, ...s }, null, 2);
  const importJson = (text: string) => {
    let p: { expenses?: unknown; budgets?: unknown };
    try { p = JSON.parse(text); } catch { throw new Error("This file is not a valid backup."); }
    if (!p || !Array.isArray(p.expenses)) throw new Error("No expenses found in this backup.");
    const expenses: Expense[] = (p.expenses as Partial<Expense>[])
      .filter((e) => e && typeof e.title === "string" && Number.isFinite(e.amount_paise) && (e.amount_paise as number) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(e.spent_on)))
      .map((e) => ({ id: uid(), title: String(e.title).slice(0, 80), amount_paise: Math.round(e.amount_paise as number), category: CATS.includes(String(e.category)) ? String(e.category) : "Other", pay: PAY.includes(String(e.pay)) ? String(e.pay) : "Cash", spent_on: String(e.spent_on), spent_time: /^\d{2}:\d{2}/.test(String(e.spent_time)) ? String(e.spent_time).slice(0, 5) : "00:00", note: e.note ? String(e.note).slice(0, 300) : null }));
    const budgets: Budgets = {};
    Object.entries((p.budgets ?? {}) as Record<string, unknown>).forEach(([k, v]) => { if ((k === "ALL" || CATS.includes(k)) && Number(v) > 0) budgets[k] = Math.round(Number(v)); });
    commit({ expenses: sortEx(expenses), budgets });
  };
  const wipe = () => commit({ expenses: [], budgets: {} });
  return { expenses: s.expenses, budgets: s.budgets, loading: false, error, save, saveMany, remove, setBudget, exportJson, importJson, wipe };
}
export type Data = ReturnType<typeof useData>;
