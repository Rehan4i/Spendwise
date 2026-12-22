import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Car, ChevronLeft, ChevronRight, Clapperboard, Ellipsis, GraduationCap, HeartPulse, House, Pencil, Plane, ShoppingBag, ShoppingBasket, Sparkles, Trash2, Utensils, Zap } from "lucide-react";
import { CATS, colorOf, inr, monthLabel, pct, shiftMonth, thisMonth, type Expense } from "./lib/utils";

const ICONS = [Utensils, ShoppingBasket, ShoppingBag, Car, Zap, House, Clapperboard, HeartPulse, GraduationCap, Plane, Sparkles, Ellipsis];
export const CatIcon = ({ cat, size = 38 }: { cat: string; size?: number }) => {
  const I = ICONS[Math.max(0, CATS.indexOf(cat))];
  return <span className="grid place-items-center rounded-xl text-white shrink-0" style={{ width: size, height: size, background: colorOf(cat) }}><I size={Math.round(size * 0.5)} /></span>;
};
export const MonthPicker = ({ month, setMonth }: { month: string; setMonth: (m: string) => void }) => (
  <div className="pill inline-flex items-center">
    <button aria-label="Previous month" className="p-2 rounded-full cursor-pointer" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={18} /></button>
    <span className="font-semibold min-w-36 text-center text-sm">{monthLabel(month)}</span>
    <button aria-label="Next month" disabled={month >= thisMonth()} className="p-2 rounded-full cursor-pointer disabled:opacity-30" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={18} /></button>
  </div>
);
export const Delta = ({ a, b }: { a: number; b: number }) => {
  const p = pct(a, b);
  if (p === null) return null;
  const up = p > 0;
  return (
    <span className={`text-xs font-semibold rounded-full px-2 py-0.5 inline-flex items-center gap-0.5 ${up ? "bg-red-500/10 text-red-500" : "bg-emerald-500/10 text-emerald-600"}`}>
      {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(p).toFixed(1)}%
    </span>
  );
};
export const Stat = ({ l, v, s }: { l: string; v: string; s?: ReactNode }) => (
  <div className="card"><div className="mu text-sm">{l}</div><div className="text-2xl font-bold my-0.5">{v}</div><div className="mu text-xs min-h-4">{s}</div></div>
);
export const TxRow = ({ e, onEdit, onDel }: { e: Expense; onEdit?: () => void; onDel?: () => void }) => (
  <div className="flex items-center gap-3 py-2.5">
    <CatIcon cat={e.category} />
    <div className="flex-1 min-w-0"><div className="font-medium truncate">{e.title}</div><div className="mu text-xs truncate">{e.category} · {e.pay}{e.spent_time && e.spent_time !== "00:00" ? ` · ${e.spent_time.slice(0, 5)}` : ""}</div></div>
    <b className="whitespace-nowrap">{inr(e.amount_paise)}</b>
    {onEdit && <button className="mu p-1.5 cursor-pointer" aria-label={`Edit ${e.title}`} onClick={onEdit}><Pencil size={16} /></button>}
    {onDel && <button className="mu p-1.5 cursor-pointer" aria-label={`Delete ${e.title}`} onClick={onDel}><Trash2 size={16} /></button>}
  </div>
);
