import { useEffect, useState } from "react";
import { FileText, House, List, Moon, Plus, Settings as Cog, Sun, Wallet } from "lucide-react";
import { useData } from "./hooks/useData";
import { thisMonth } from "./lib/utils";
import Home from "./pages/Home";
import Transactions from "./pages/Transactions";
import Add from "./pages/Add";
import Budget from "./pages/Budget";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

export type Notify = (m: string, t?: "ok" | "err") => void;
const NAV = [["home", "Home", House], ["tx", "Transactions", List], ["add", "Add", Plus], ["bud", "Budget", Wallet], ["rep", "Reports", FileText], ["set", "Settings", Cog]] as const;

export default function App() {
  const d = useData();
  const [page, setPage] = useState("home");
  const [month, setMonth] = useState(thisMonth());
  const [editId, setEditId] = useState<string>();
  const [shared, setShared] = useState<File[]>([]);
  const [inst, setInst] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); localStorage.setItem("theme", dark ? "dark" : "light"); }, [dark]);
  const notify: Notify = (m, t = "ok") => { setToast({ m, t }); setTimeout(() => setToast(null), 3500); };
  const go = (p: string, id?: string) => { if (p !== "add") setShared([]); setPage(p); setEditId(p === "add" ? id : undefined); window.scrollTo({ top: 0 }); };
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setInst(e as Event & { prompt: () => Promise<void> }); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  useEffect(() => {
    if (!new URLSearchParams(location.search).get("shared")) return;
    (async () => {
      try {
        const c = await caches.open("shared"), files: File[] = [];
        for (const k of await c.keys()) {
          const r = await c.match(k);
          if (r) { const b = await r.blob(); files.push(new File([b], decodeURIComponent(r.headers.get("X-Name") || "screenshot.png"), { type: b.type })); }
          await c.delete(k);
        }
        if (files.length) { setShared(files); setPage("add"); }
      } catch { /* ignore */ }
      history.replaceState({}, "", "/");
    })();
  }, []);
  return (
    <div className="min-h-screen md:pl-60">
      <aside className="side fixed z-10 bottom-0 inset-x-0 md:inset-y-0 md:right-auto md:w-60 flex md:flex-col gap-1 p-2 md:p-4 border-t md:border-t-0 md:border-r">
        <div className="hidden md:flex items-center gap-2 font-bold text-lg px-2 mb-4">
          <span className="w-8 h-8 rounded-xl grid place-items-center text-white" style={{ background: "var(--pr)" }}><Wallet size={18} /></span>SpendWise AI
        </div>
        {NAV.map(([id, label, Icon]) => (
          <button key={id} aria-label={label} aria-current={page === id ? "page" : undefined} onClick={() => go(id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium flex-1 md:flex-none justify-center md:justify-start cursor-pointer ${id === "add" ? "btn !rounded-xl md:my-1" : page === id ? "navon" : "mu"}`}>
            <Icon size={id === "add" ? 20 : 18} /><span className="hidden md:inline">{id === "add" ? "Add expense" : label}</span>
          </button>
        ))}
        <button onClick={() => setDark(!dark)} className="md:mt-auto mu flex items-center gap-2 px-3 py-2 rounded-xl text-sm cursor-pointer" aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}<span className="hidden md:inline">{dark ? "Light mode" : "Dark mode"}</span></button>
      </aside>
      <main className="p-4 md:p-8 pb-24 md:pb-8">
        {d.error && <div className="card text-red-500 mb-4">{d.error}</div>}
        {page === "home" ? <Home d={d} month={month} setMonth={setMonth} go={go} /> : page === "tx" ? <Transactions d={d} month={month} setMonth={setMonth} notify={notify} go={go} /> :
          page === "add" ? <Add key={editId ?? "new"} d={d} notify={notify} editId={editId} go={go} setMonth={setMonth} shared={shared} /> :
          page === "bud" ? <Budget d={d} notify={notify} /> : page === "rep" ? <Reports d={d} notify={notify} /> : <Settings d={d} notify={notify} onInstall={inst ? () => { inst.prompt(); setInst(null); } : undefined} />}
      </main>
      {toast && <div role="status" className={`fixed right-4 bottom-20 md:bottom-6 z-50 card shadow-lg border-l-4 ${toast.t === "err" ? "border-l-red-500" : "border-l-emerald-500"}`}>{toast.m}</div>}
    </div>
  );
}
