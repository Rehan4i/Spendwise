import { useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { ScanText, Plus } from "lucide-react";
import type { Data } from "../hooks/useData";
import { MON, colorOf, fshort, inr, monthDays, monthLabel, shiftMonth, thisMonth, today } from "../lib/utils";
import { CatIcon, MonthPicker, TxRow } from "../ui";

export default function Home({ d, month, setMonth, go }: { d: Data; month: string; setMonth: (m: string) => void; go: (p: string) => void }) {
  const [allPlaces, setAllPlaces] = useState(false);
  const inM = (m: string) => d.expenses.filter((e) => e.spent_on.slice(0, 7) === m);
  const L = inM(month), pm = shiftMonth(month, -1), prev = inM(pm).reduce((t, e) => t + e.amount_paise, 0);
  const total = L.reduce((t, e) => t + e.amount_paise, 0);
  const days: Record<string, number> = {}, cats: Record<string, number> = {}, places: Record<string, { name: string; v: number; n: number }> = {};
  L.forEach((e) => {
    days[e.spent_on] = (days[e.spent_on] || 0) + e.amount_paise;
    cats[e.category] = (cats[e.category] || 0) + e.amount_paise;
    const k = e.title.trim().toLowerCase();
    if (!places[k]) places[k] = { name: e.title.trim(), v: 0, n: 0 };
    places[k].v += e.amount_paise; places[k].n++;
  });
  const hd = Object.keys(days).sort((a, b) => days[b] - days[a])[0];
  const elapsed = month === thisMonth() ? +today().slice(8) : monthDays(month);
  const catList = Object.keys(cats).sort((a, b) => cats[b] - cats[a]);
  const placeList = Object.values(places).sort((a, b) => b.v - a.v);
  const bud = d.budgets.ALL, u = bud ? (total / bud) * 100 : 0;
  const trend = Array.from({ length: 6 }, (_, i) => { const m = shiftMonth(thisMonth(), i - 5); return { m, l: MON[+m.slice(5) - 1], v: inM(m).reduce((t, e) => t + e.amount_paise, 0) / 100 }; });
  const chg = prev ? ((total - prev) / prev) * 100 : null;

  if (!d.expenses.length) return (
    <div className="card text-center py-14 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">Welcome to SpendWise</h1><p className="mu mb-5">Add your first expense, or import a Paytm payment screenshot.</p>
      <div className="flex gap-2 justify-center flex-wrap"><button className="btn" onClick={() => go("add")}><Plus size={16} />Add expense</button><button className="btn g" onClick={() => go("add")}><ScanText size={16} />Use Paytm screenshot</button></div>
    </div>
  );
  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between gap-2 flex-wrap"><h1 className="text-2xl font-bold">Home</h1><MonthPicker month={month} setMonth={setMonth} /></div>
      <div className="rounded-3xl p-5 text-white" style={{ background: "#0F8A5F" }}>
        <div className="text-sm opacity-90">Spent in {monthLabel(month)}</div>
        <div className="text-4xl font-bold my-1">{inr(total)}</div>
        {chg !== null && <div className="text-sm opacity-90">{chg > 0 ? "▲" : "▼"} {Math.abs(chg).toFixed(0)}% {chg > 0 ? "more" : "less"} than {monthLabel(pm)}</div>}
        <div className="grid grid-cols-3 gap-2 mt-4">
          {[["Transactions", String(L.length), ""], ["Daily average", inr(Math.round(total / elapsed)), ""], ["Highest day", hd ? inr(days[hd]) : "—", hd ? fshort(hd) : ""]].map(([l, v, s]) => (
            <div key={l} className="bg-white/15 rounded-xl p-2.5"><div className="text-xs opacity-90">{l}</div><div className="font-bold text-sm sm:text-base">{v}</div><div className="text-xs opacity-90 truncate min-h-4">{s}</div></div>
          ))}
        </div>
      </div>
      {bud ? (
        <div className="card"><div className="flex justify-between text-sm mb-1"><b>Monthly budget</b><span className="mu">{inr(total)} of {inr(bud)}</span></div>
          <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--bd)" }}><div className="h-full rounded-full" style={{ width: `${Math.min(u, 100)}%`, background: u >= 100 ? "#DC2626" : u >= 80 ? "#D97706" : "var(--pr)" }} /></div>
          <div className={`text-sm mt-1.5 ${u >= 100 ? "text-red-500" : u >= 80 ? "text-amber-600" : "mu"}`}>{u >= 100 ? `Over budget by ${inr(total - bud)}` : u >= 80 ? `${u.toFixed(0)}% used, ${inr(bud - total)} left` : `${inr(bud - total)} left`}</div></div>
      ) : <button className="card w-full text-left mu text-sm cursor-pointer" onClick={() => go("bud")}>Set a monthly budget to track how much is left →</button>}
      {!L.length ? <div className="card mu text-center py-8">No expenses in {monthLabel(month)}.</div> : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card"><h3 className="font-semibold mb-3">By category</h3><div className="space-y-3">{catList.map((c) => (
              <div key={c} className="flex items-center gap-3"><CatIcon cat={c} size={32} /><div className="flex-1 min-w-0"><div className="flex justify-between text-sm"><span className="truncate">{c}</span><b>{inr(cats[c])}</b></div>
                <div className="h-1.5 rounded-full mt-1 overflow-hidden" style={{ background: "var(--bd)" }}><div className="h-full" style={{ width: `${(cats[c] / total) * 100}%`, background: colorOf(c) }} /></div></div>
                <span className="mu text-xs w-10 text-right">{((cats[c] / total) * 100).toFixed(0)}%</span></div>))}</div></div>
            <div className="card"><h3 className="font-semibold mb-3">Where you spent</h3>
              {(allPlaces ? placeList : placeList.slice(0, 6)).map((p) => (
                <div key={p.name} className="flex items-center justify-between py-2 border-b last:border-0 text-sm" style={{ borderColor: "var(--bd)" }}><span className="truncate pr-2">{p.name}<span className="mu text-xs"> · {p.n}×</span></span><b>{inr(p.v)}</b></div>))}
              {placeList.length > 6 && <button className="text-sm mt-2 cursor-pointer" style={{ color: "var(--pr)" }} onClick={() => setAllPlaces(!allPlaces)}>{allPlaces ? "Show less" : `Show all ${placeList.length}`}</button>}</div>
          </div>
          <div className="card"><h3 className="font-semibold mb-2">Last 6 months <span className="mu text-xs font-normal">(tap a bar)</span></h3>
            <div style={{ height: 180 }}><ResponsiveContainer><BarChart data={trend}><XAxis dataKey="l" tick={{ fill: "var(--mu)", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={false} formatter={(v) => inr(Number(v) * 100)} contentStyle={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: 12 }} />
              <Bar dataKey="v" radius={[8, 8, 0, 0]} cursor="pointer" onClick={(e) => setMonth((e as unknown as { m: string }).m)}>{trend.map((t) => <Cell key={t.m} fill={t.m === month ? "#16A36A" : "#16A36A55"} />)}</Bar></BarChart></ResponsiveContainer></div></div>
          <div className="card"><div className="flex justify-between items-center mb-1"><h3 className="font-semibold">Recent</h3><button className="text-sm cursor-pointer" style={{ color: "var(--pr)" }} onClick={() => go("tx")}>View all →</button></div>
            <div className="divide-y divide-[var(--bd)]">{L.slice(0, 5).map((e) => <TxRow key={e.id} e={e} />)}</div></div>
        </>
      )}
    </div>
  );
}
