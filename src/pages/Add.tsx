import { useState } from "react";
import type { Data } from "../hooks/useData";
import type { Notify } from "../App";
import { CATS, PAY, dkey } from "../lib/utils";
import Import from "./Import";

const blank = () => ({ title: "", amount: "", category: CATS[0], pay: "UPI", spent_on: dkey(new Date()), spent_time: new Date().toTimeString().slice(0, 5), note: "" });

export default function Add({ d, notify, editId, go, setMonth, shared }: { d: Data; notify: Notify; editId?: string; go: (p: string) => void; setMonth: (m: string) => void; shared?: File[] }) {
  const editing = editId ? d.expenses.find((e) => e.id === editId) : undefined;
  const [tab, setTab] = useState<"manual" | "paytm">(shared?.length ? "paytm" : "manual");
  const [f, setF] = useState(() => editing ? { title: editing.title, amount: String(editing.amount_paise / 100), category: editing.category, pay: editing.pay, spent_on: editing.spent_on, spent_time: editing.spent_time.slice(0, 5), note: editing.note ?? "" } : blank());
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(parseFloat(f.amount) * 100);
    if (!(amt > 0)) return notify("Enter a valid amount", "err");
    if (!f.title.trim()) return notify("Enter a title", "err");
    await d.save({ title: f.title.trim(), amount_paise: amt, category: f.category, pay: f.pay, spent_on: f.spent_on, spent_time: f.spent_time || "00:00", note: f.note.trim() || null }, editId);
    notify(editId ? "Expense updated" : "Expense added");
    if (editId) go("tx"); else { setMonth(f.spent_on.slice(0, 7)); setF({ ...blank(), category: f.category, pay: f.pay }); }
  };
  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold">{editing ? "Edit expense" : "Add expense"}</h1>
      {!editing && (
        <div className="pill inline-flex" role="tablist">
          {([["manual", "Type it in"], ["paytm", "From UPI screenshot"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer ${tab === k ? "navon" : "mu"}`}>{l}</button>
          ))}
        </div>
      )}
      {tab === "paytm" && !editing ? <Import d={d} notify={notify} initial={shared} done={(m) => { setMonth(m); go("home"); }} /> : (
        <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="a">Amount (₹)</label><input id="a" className="inp text-lg" type="number" step="0.01" min="0" inputMode="decimal" autoFocus value={f.amount} onChange={(e) => set("amount", e.target.value)} /></div>
          <div><label htmlFor="t">What was it for?</label><input id="t" className="inp" maxLength={80} placeholder="e.g. Lunch, Uber, Swiggy" value={f.title} onChange={(e) => set("title", e.target.value)} /></div>
          <div><label htmlFor="c">Category</label><select id="c" className="inp" value={f.category} onChange={(e) => set("category", e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label htmlFor="p">Payment method</label><select id="p" className="inp" value={f.pay} onChange={(e) => set("pay", e.target.value)}>{PAY.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label htmlFor="d">Date</label><input id="d" className="inp" type="date" required value={f.spent_on} onChange={(e) => set("spent_on", e.target.value)} /></div>
          <div><label htmlFor="h">Time</label><input id="h" className="inp" type="time" value={f.spent_time} onChange={(e) => set("spent_time", e.target.value)} /></div>
          <div className="sm:col-span-2"><label htmlFor="n">Notes (optional)</label><input id="n" className="inp" maxLength={300} value={f.note} onChange={(e) => set("note", e.target.value)} /></div>
          <div className="sm:col-span-2 flex gap-2"><button className="btn">{editing ? "Save changes" : "Add expense"}</button>{editing && <button type="button" className="btn g" onClick={() => go("tx")}>Cancel</button>}</div>
        </form>
      )}
    </div>
  );
}
