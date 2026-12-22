import { useState } from "react";
import { Download, Search } from "lucide-react";
import type { Data } from "../hooks/useData";
import type { Notify } from "../App";
import { CATS, fshort, inr, monthLabel, type Expense } from "../lib/utils";
import { MonthPicker, TxRow } from "../ui";

const q = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" : "") + v.replace(/"/g, '""')}"`;
function exportCsv(L: Expense[], name: string) {
  const rows = ["Date,Time,Title,Category,Payment,Amount (INR),Notes", ...L.map((e) => [e.spent_on, e.spent_time.slice(0, 5), e.title, e.category, e.pay, (e.amount_paise / 100).toFixed(2), e.note ?? ""].map(q).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows], { type: "text/csv" }));
  a.download = name;
  a.click();
}

export default function Transactions({ d, month, setMonth, notify, go }: { d: Data; month: string; setMonth: (m: string) => void; notify: Notify; go: (p: string, id?: string) => void }) {
  const [s, setS] = useState(""), [cat, setCat] = useState(""), [del, setDel] = useState<Expense>();
  const M = d.expenses.filter((e) => e.spent_on.slice(0, 7) === month);
  const days: Record<string, number> = {};
  M.forEach((e) => { days[e.spent_on] = (days[e.spent_on] || 0) + e.amount_paise; });
  const hd = Object.keys(days).sort((a, b) => days[b] - days[a])[0], t = s.toLowerCase();
  const L = M.filter((e) => (!cat || e.category === cat) && (!t || (e.title + " " + (e.note ?? "")).toLowerCase().includes(t)));
  const dates = [...new Set(L.map((e) => e.spent_on))].sort().reverse();
  const confirmDel = async () => { if (del) { await d.remove(del.id); notify("Expense deleted"); setDel(undefined); } };
  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between gap-2 flex-wrap"><h1 className="text-2xl font-bold">Transactions</h1><MonthPicker month={month} setMonth={setMonth} /></div>
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-40"><Search size={16} className="absolute left-3 top-3 mu" /><input className="inp !pl-9" placeholder="Search…" aria-label="Search" value={s} onChange={(e) => setS(e.target.value)} /></div>
        <select className="inp !w-auto" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <button className="btn g" onClick={() => L.length ? exportCsv(L, `expenses-${month}.csv`) : notify("Nothing to export", "err")}><Download size={16} />CSV</button>
      </div>
      <div className="mu text-sm">{L.length} transactions · {inr(L.reduce((x, e) => x + e.amount_paise, 0))} in {monthLabel(month)}</div>
      {!dates.length ? <div className="card mu text-center py-10">No transactions found.</div> : dates.map((k) => (
        <div key={k}>
          <div className="flex justify-between items-center py-1 text-sm font-semibold"><span>{fshort(k)} {k === hd && <span className="bdg">Highest day</span>}</span><span className="mu">{inr(days[k])}</span></div>
          <div className="card !py-1 divide-y divide-[var(--bd)]">{L.filter((e) => e.spent_on === k).map((e) => <TxRow key={e.id} e={e} onEdit={() => go("add", e.id)} onDel={() => setDel(e)} />)}</div>
        </div>
      ))}
      {del && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/45" onClick={() => setDel(undefined)}>
          <div className="card max-w-sm w-full" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3 className="font-semibold mb-1">Delete this expense?</h3><p className="mu text-sm mb-4">“{del.title}” ({inr(del.amount_paise)}) will be removed permanently.</p>
            <div className="flex gap-2"><button className="btn r" onClick={confirmDel}>Delete</button><button className="btn g" onClick={() => setDel(undefined)}>Cancel</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
