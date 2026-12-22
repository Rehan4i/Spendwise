import { useState } from "react";
import { FileDown } from "lucide-react";
import type { Data } from "../hooks/useData";
import type { Notify } from "../App";
import { MON, colorOf, dkey, inr } from "../lib/utils";
import { Stat } from "../ui";

// The PDF's built-in font has no ₹ glyph, so the PDF uses "Rs." and plain Latin text.
const rs = (p: number) => "Rs. " + (p / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const safe = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");

export default function Reports({ d, notify }: { d: Data; notify: Notify }) {
  const [month, setMonth] = useState(dkey(new Date()).slice(0, 7));
  const L = d.expenses.filter((e) => e.spent_on.slice(0, 7) === month).sort((a, b) => (a.spent_on + a.spent_time).localeCompare(b.spent_on + b.spent_time));
  const total = L.reduce((t, e) => t + e.amount_paise, 0);
  const group = (k: "category" | "pay") => { const m: Record<string, number> = {}; L.forEach((e) => { m[e[k]] = (m[e[k]] || 0) + e.amount_paise; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const cats = group("category"), pays = group("pay");
  const [y, m] = month.split("-").map(Number), label = `${MON[m - 1]} ${y}`, budget = d.budgets.ALL;

  const pdf = async () => {
    if (!L.length) return notify("No expenses in this month", "err");
    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
      const doc = new jsPDF();
      const end = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
      const head = { fillColor: [22, 163, 106] as [number, number, number] };
      doc.setFontSize(18); doc.text(`SpendWise - Monthly Report (${label})`, 14, 18);
      doc.setFontSize(11);
      doc.text(`Total spent: ${rs(total)}    Transactions: ${L.length}`, 14, 27);
      doc.text(`Average per day: ${rs(Math.round(total / new Date(y, m, 0).getDate()))}${budget ? `    Budget: ${rs(budget)} (${budget >= total ? rs(budget - total) + " left" : rs(total - budget) + " over"})` : ""}`, 14, 34);
      autoTable(doc, { startY: 41, head: [["Category", "Amount", "Share"]], body: cats.map(([k, v]) => [safe(k), rs(v), ((v / total) * 100).toFixed(1) + "%"]), headStyles: head, columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } } });
      autoTable(doc, { startY: end() + 8, head: [["Payment method", "Amount", "Share"]], body: pays.map(([k, v]) => [safe(k), rs(v), ((v / total) * 100).toFixed(1) + "%"]), headStyles: head, columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } } });
      autoTable(doc, { startY: end() + 8, head: [["Date", "Time", "Title", "Category", "Payment", "Amount"]], body: L.map((e) => [e.spent_on, e.spent_time.slice(0, 5), safe(e.title), safe(e.category), safe(e.pay), rs(e.amount_paise)]), headStyles: head, styles: { fontSize: 9 }, columnStyles: { 5: { halign: "right" } } });
      const pages = doc.getNumberOfPages();
      for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(8); doc.text(`Page ${i} of ${pages}`, 105, 290, { align: "center" }); }
      doc.save(`spendwise-${month}.pdf`);
      notify("PDF downloaded");
    } catch { notify("Could not create the PDF", "err"); }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-bold">Reports</h1>
        <div className="flex gap-2 items-center"><input className="inp !w-44" type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          <button className="btn" onClick={pdf}><FileDown size={16} />Download PDF</button></div>
      </div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-3">
        <Stat l={`Total spent (${label})`} v={inr(total)} />
        <Stat l="Transactions" v={String(L.length)} />
        <Stat l="Top category" v={cats[0]?.[0] ?? "—"} s={cats[0] ? inr(cats[0][1]) : ""} />
      </div>
      <div className="card"><h3 className="font-semibold mb-3">By category</h3>
        {!cats.length ? <p className="mu text-center py-6">No expenses in {label}.</p> : cats.map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 py-1.5 text-sm"><span className="w-3 h-3 rounded-full" style={{ background: colorOf(k) }} /><span className="flex-1">{k}</span><span className="mu">{((v / total) * 100).toFixed(1)}%</span><b>{inr(v)}</b></div>
        ))}
      </div>
    </div>
  );
}
