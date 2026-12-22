import type { Data } from "../hooks/useData";
import type { Notify } from "../App";
import { CATS, dkey, inr } from "../lib/utils";

export default function Budget({ d, notify }: { d: Data; notify: Notify }) {
  const n = new Date(), MS = dkey(new Date(n.getFullYear(), n.getMonth(), 1)), T = dkey(n);
  const spent: Record<string, number> = { ALL: 0 };
  d.expenses.forEach((e) => { if (e.spent_on >= MS && e.spent_on <= T) { spent.ALL += e.amount_paise; spent[e.category] = (spent[e.category] || 0) + e.amount_paise; } });
  const onSave = (k: string, raw: string) => {
    const v = Math.max(0, Math.round((parseFloat(raw) || 0) * 100));
    if (v === (d.budgets[k] || 0)) return;
    d.setBudget(k, v).then(() => notify("Budget saved")).catch((e: Error) => notify(e.message, "err"));
  };
  const Row = ({ k, label }: { k: string; label: string }) => {
    const b = d.budgets[k], s = spent[k] || 0, u = b ? (s / b) * 100 : 0;
    return (
      <div className="py-3 border-t first:border-0" style={{ borderColor: "var(--bd)" }}>
        <div className="flex items-center gap-3 mb-2"><b className="flex-1">{label}</b>
          <input className="inp !w-40" type="number" min="0" step="1" placeholder="No limit" aria-label={`${label} budget`} defaultValue={b ? b / 100 : ""} onBlur={(e) => onSave(k, e.target.value)} /></div>
        {b ? (<><div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--bd)" }}><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(u, 100)}%`, background: u >= 100 ? "#DC2626" : u >= 80 ? "#D97706" : "var(--pr)" }} /></div>
          <div className="mu text-xs mt-1">{inr(s)} of {inr(b)} · {u.toFixed(0)}% used · {b >= s ? `${inr(b - s)} left` : `${inr(s - b)} over`}</div></>) : <div className="mu text-xs">Spent this month: {inr(s)}</div>}
      </div>
    );
  };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Budget</h1>
      <p className="mu text-sm">Type an amount and click outside the box to save. Clear the box to remove a budget. Warnings show on the dashboard at 80% and 100%.</p>
      <div className="card"><Row k="ALL" label="Monthly budget" /></div>
      <div className="card"><h3 className="font-semibold mb-1">Category budgets</h3>{CATS.map((c) => <Row key={c} k={c} label={c} />)}</div>
    </div>
  );
}
