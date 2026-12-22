import { useRef } from "react";
import { Download, Trash2, Upload } from "lucide-react";
import type { Data } from "../hooks/useData";
import type { Notify } from "../App";
import { dkey } from "../lib/utils";

export default function Settings({ d, notify, onInstall }: { d: Data; notify: Notify; onInstall?: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const backup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([d.exportJson()], { type: "application/json" }));
    a.download = `spendwise-backup-${dkey(new Date())}.json`;
    a.click();
  };
  const restore = async (f?: File) => {
    if (!f) return;
    if (window.confirm("Restore this backup? It will replace your current data.")) {
      try { d.importJson(await f.text()); notify("Backup restored"); } catch (e) { notify((e as Error).message, "err"); }
    }
    if (file.current) file.current.value = "";
  };
  const wipe = () => { if (window.confirm("Delete ALL expenses and budgets? This cannot be undone.")) { d.wipe(); notify("All data deleted"); } };
  return (
    <div className="space-y-4 max-w-xl">
      <h1 className="text-2xl font-bold">Settings</h1>
      <div className="card space-y-3">
        <h3 className="font-semibold">Use it like a real app (Android)</h3>
        <ol className="mu text-sm list-decimal pl-5 space-y-1">
          <li>Open the live link in Chrome and tap <b>Install app</b> (or menu → Add to Home screen).</li>
          <li>After paying in PhonePe, Google Pay or Paytm, take a screenshot and tap <b>Share</b>.</li>
          <li>Choose <b>SpendWise</b>. The payment is read and shown to you to confirm.</li>
        </ol>
        {onInstall && <button className="btn" onClick={onInstall}>Install app</button>}
      </div>
      <div className="card space-y-3">
        <h3 className="font-semibold">Backup &amp; restore</h3>
        <p className="mu text-sm">Your data lives only in this browser on this device. Download a backup regularly and keep it safe.</p>
        <div className="flex gap-2 flex-wrap">
          <button className="btn" onClick={backup}><Download size={16} />Download backup</button>
          <button className="btn g" onClick={() => file.current?.click()}><Upload size={16} />Restore from file</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
        </div>
        <p className="mu text-xs">{d.expenses.length} expenses stored.</p>
      </div>
      <div className="card space-y-3"><h3 className="font-semibold">Danger zone</h3><button className="btn r" onClick={wipe}><Trash2 size={16} />Delete all data</button></div>
    </div>
  );
}
