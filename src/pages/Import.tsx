import { useEffect, useRef, useState } from "react";
import { Loader2, ScanText, Upload } from "lucide-react";
import type { Data } from "../hooks/useData";
import type { Notify } from "../App";
import { CATS, PAY, inr } from "../lib/utils";
import { type Draft, parseText, recognize } from "../lib/paytm";

export default function Import({ d, notify, done, initial }: { d: Data; notify: Notify; done: (month: string) => void; initial?: File[] }) {
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [raw, setRaw] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const run = async (files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) return notify("Please choose screenshot images", "err");
    setBusy(true); setProg(0);
    try {
      const texts = await recognize(imgs, setProg);
      setRaw((r) => (r ? r + "\n\n" : "") + texts.join("\n\n--- next image ---\n\n"));
      const found = texts.flatMap(parseText).map((x) => {
        const dup = d.expenses.some((e) => e.spent_on === x.date && e.amount_paise === Math.round(parseFloat(x.amount) * 100) && e.title.toLowerCase() === x.title.toLowerCase());
        return dup ? { ...x, on: false, flag: "Looks already added" } : x;
      });
      setDrafts((a) => [...a, ...found]);
      if (!found.length) notify("No amounts found. Try a clearer screenshot.", "err");
    } catch { notify("Could not read the image. The first scan needs internet to download the reader. Please try again.", "err"); }
    setBusy(false);
  };
  useEffect(() => {
    const h = (e: ClipboardEvent) => { const fs = Array.from(e.clipboardData?.files ?? []); if (fs.length) run(fs); };
    window.addEventListener("paste", h);
    return () => window.removeEventListener("paste", h);
  });
  const started = useRef(false);
  useEffect(() => { if (initial?.length && !started.current) { started.current = true; run(initial); } }, []);
  const up = (k: string, p: Partial<Draft>) => setDrafts((a) => a.map((x) => (x.key === k ? { ...x, ...p } : x)));
  const picked = drafts.filter((x) => x.on);
  const total = picked.reduce((t, x) => t + (parseFloat(x.amount) || 0), 0);
  const save = async () => {
    if (!picked.length) return notify("Select at least one payment", "err");
    if (picked.some((x) => !(parseFloat(x.amount) > 0) || !x.title.trim() || !x.date)) return notify("Please fix the amount, name and date in the selected rows", "err");
    await d.saveMany(picked.map((x) => ({ title: x.title.trim().slice(0, 80), amount_paise: Math.round(parseFloat(x.amount) * 100), category: x.category, pay: x.pay, spent_on: x.date, spent_time: x.time || "00:00", note: x.note || null })));
    notify(`${picked.length} expense${picked.length > 1 ? "s" : ""} added`);
    done(picked.map((x) => x.date).sort().reverse()[0].slice(0, 7));
  };

  return (
    <div className="space-y-4">
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); run(Array.from(e.dataTransfer.files)); }}
        className="card text-center py-8 border-dashed" style={drag ? { borderColor: "var(--pr)" } : undefined}>
        {busy ? (
          <div className="space-y-3"><Loader2 className="animate-spin mx-auto" style={{ color: "var(--pr)" }} /><div className="font-medium">Reading your screenshot… {Math.round(prog * 100)}%</div>
            <div className="h-2 max-w-xs mx-auto rounded-full overflow-hidden" style={{ background: "var(--bd)" }}><div className="h-full" style={{ width: `${prog * 100}%`, background: "var(--pr)" }} /></div>
            <p className="mu text-xs">First time can take a little longer.</p></div>
        ) : (
          <>
            <ScanText size={32} className="mx-auto mb-2" style={{ color: "var(--pr)" }} />
            <div className="font-semibold">Add from a UPI screenshot</div>
            <p className="mu text-sm mb-4">Works with Paytm, PhonePe, Google Pay, BHIM and other UPI apps.<br />Choose screenshots, drop them here, or paste with Ctrl+V.<br />Photos are read on your device and are never uploaded.</p>
            <button className="btn" onClick={() => input.current?.click()}><Upload size={16} />Choose screenshots</button>
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { run(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          </>
        )}
      </div>

      {drafts.length > 0 && (
        <>
          <div className="flex items-center justify-between"><h2 className="font-semibold">Check before saving ({picked.length} selected · {inr(Math.round(total * 100))})</h2>
            <button className="mu text-sm cursor-pointer" onClick={() => setDrafts([])}>Clear all</button></div>
          <p className="mu text-sm -mt-2">Text reading is not perfect. Please confirm each amount, especially if a ₹ was misread.</p>
          {drafts.map((x) => (
            <div key={x.key} className={`card ${x.on ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-3 mb-3">
                <input type="checkbox" className="w-5 h-5 cursor-pointer" checked={x.on} aria-label="Include this payment" onChange={(e) => up(x.key, { on: e.target.checked })} />
                <b className="flex-1 truncate">{x.title}</b>{x.flag && <span className="bdg">{x.flag}</span>}
                <button className="mu text-sm cursor-pointer" onClick={() => setDrafts((a) => a.filter((y) => y.key !== x.key))}>Remove</button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div><label>Amount (₹)</label><input className="inp" type="number" step="0.01" min="0" value={x.amount} onChange={(e) => up(x.key, { amount: e.target.value })} /></div>
                <div><label>Paid to / place</label><input className="inp" maxLength={80} value={x.title} onChange={(e) => up(x.key, { title: e.target.value })} /></div>
                <div><label>Category</label><select className="inp" value={x.category} onChange={(e) => up(x.key, { category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label>Date</label><input className="inp" type="date" value={x.date} onChange={(e) => up(x.key, { date: e.target.value })} /></div>
                <div><label>Payment</label><select className="inp" value={x.pay} onChange={(e) => up(x.key, { pay: e.target.value })}>{PAY.map((c) => <option key={c}>{c}</option>)}</select></div>
              </div>
            </div>
          ))}
          <button className="btn w-full justify-center py-3" onClick={save}>Add {picked.length} expense{picked.length === 1 ? "" : "s"}</button>
        </>
      )}
      {raw && <details className="mu text-xs"><summary className="cursor-pointer">Show text the reader found</summary><pre className="whitespace-pre-wrap mt-2">{raw}</pre></details>}
    </div>
  );
}
