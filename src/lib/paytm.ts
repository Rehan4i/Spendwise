import { CATS } from "./utils";

export type Draft = { key: string; on: boolean; amount: string; title: string; category: string; pay: string; date: string; time: string; note: string; flag?: string };
const MS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const p2 = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const rid = () => Math.random().toString(36).slice(2);

// Grayscale + upscale; invert dark screenshots so the OCR engine reads them better.
async function prep(f: File): Promise<Blob> {
  const bmp = await createImageBitmap(f);
  const s = bmp.width < 1200 ? 1200 / bmp.width : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const x = c.getContext("2d")!;
  x.drawImage(bmp, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height), px = im.data;
  let sum = 0;
  for (let j = 0; j < px.length; j += 4) { const g = 0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]; px[j] = px[j + 1] = px[j + 2] = g; sum += g; }
  if (sum / (px.length / 4) < 110) for (let j = 0; j < px.length; j += 4) { px[j] = 255 - px[j]; px[j + 1] = 255 - px[j + 1]; px[j + 2] = 255 - px[j + 2]; }
  x.putImageData(im, 0, 0);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/png"));
}

export async function recognize(files: File[], onProgress: (p: number) => void): Promise<string[]> {
  const { createWorker } = await import("tesseract.js");
  let i = 0;
  const worker = await createWorker("eng", 1, { logger: (m: { status: string; progress: number }) => { if (m.status === "recognizing text") onProgress((i + m.progress) / files.length); } });
  const out: string[] = [];
  try {
    for (i = 0; i < files.length; i++) {
      let img: Blob = files[i];
      try { img = await prep(files[i]); } catch { /* use original */ }
      out.push((await worker.recognize(img)).data.text);
    }
  } finally { await worker.terminate(); }
  onProgress(1);
  return out;
}

const KEYS: [RegExp, string][] = [
  [/swiggy|zomato|restaurant|cafe|coffee|food|dominos|pizza|burger|kitchen|biryani|bakery|hotel|dhaba|chai|mcdonald|kfc|starbucks/i, "Food & Dining"],
  [/bigbasket|blinkit|zepto|grocer|mart|kirana|supermarket|dmart|vegetable|fruit|dairy|milk/i, "Grocery"],
  [/amazon|flipkart|myntra|ajio|meesho|nykaa|store|fashion|mall|shop/i, "Shopping"],
  [/uber|ola|rapido|metro|fuel|petrol|diesel|indian oil|bharat petroleum|hp pay|fastag|parking|cab|auto|bus/i, "Transport"],
  [/electric|recharge|jio|airtel|vodafone|\bvi\b|bsnl|broadband|gas|water|bill|dth|tata play|insurance/i, "Bills & Utilities"],
  [/rent|landlord|pg\b/i, "Rent"],
  [/movie|bookmyshow|netflix|hotstar|spotify|prime|pvr|inox|gaming|steam|youtube/i, "Entertainment"],
  [/pharm|medic|apollo|hospital|clinic|1mg|netmeds|doctor|dental|lab|diagnostic/i, "Healthcare"],
  [/school|college|course|udemy|tuition|coaching|byju|unacademy|book|exam|fees/i, "Education"],
  [/irctc|makemytrip|goibibo|cleartrip|redbus|flight|airline|indigo|oyo|travel|train/i, "Travel"],
  [/salon|spa\b|parlour|parlor|beauty|barber|grooming|cosmetic/i, "Personal Care"],
];
const guess = (t: string) => KEYS.find(([r]) => r.test(t))?.[1] ?? "Other";

const clean = (s: string) => s.replace(/\S+@\S+/g, "").replace(/(?:₹|rs\.?|inr|%)\s*[\d,.]+/gi, "").replace(/\b(?:upi|ref|txn|utr)\b.*$/i, "").replace(/[|•:–\-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
const okName = (t: string) => t.length >= 2 && /[a-z]/i.test(t) && !/^(successful|completed|payment|success|rs|inr|paytm|paid)$/i.test(t);
const MER = [/(?:paid|sent|transferred|payment)\s*(?:[₹%]\s*)?[\d,]*\.?\d*\s*(?:to|at)\s+(.+)/i, /^(?:paid to|paid at|sent to|payment to|transferred to|to)\b[:\-\s]*(.*)$/i, /^(?:money )?received from\b[:\-\s]*(.*)$/i, /^(?:merchant|payee|banking name|beneficiary|receiver)\b[:\-\s]+(.*)$/i];
function merchantFrom(lines: string[], j: number): string {
  const l = lines[j];
  for (const r of MER) {
    const m = l.match(r);
    if (!m) continue;
    let t = clean(m[1] ?? "");
    if (!t && /^(?:paid to|paid at|sent to|payment to|transferred to|to|received from|money received from)\s*:?$/i.test(l.trim())) t = clean(lines[j + 1] ?? "");
    if (okName(t)) return t;
  }
  return "";
}

function findDate(raw: string, today: string): { date: string; time: string } | null {
  const t = raw.replace(/(?:₹|rs\.?|inr|[%€$£¥])\s*[\d,.]+/gi, " "); // an amount right before a date must not be read as a day
  const MN = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";
  let d = 0, m = 0, y = 0, r: RegExpMatchArray | null;
  if ((r = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s,\\-]*(${MN})[a-z]*[\\s,\\-]*(\\d{4})?`, "i")))) { d = +r[1]; m = MS.indexOf(r[2].toLowerCase()) + 1; y = r[3] ? +r[3] : 0; }
  else if ((r = t.match(new RegExp(`\\b(${MN})[a-z]*\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?(?:[\\s,]+(\\d{4}))?`, "i")))) { m = MS.indexOf(r[1].toLowerCase()) + 1; d = +r[2]; y = r[3] ? +r[3] : 0; }
  else if ((r = t.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/))) { d = +r[1]; m = +r[2]; y = +r[3] < 100 ? 2000 + +r[3] : +r[3]; }
  if (!d || !m || m > 12 || d > 31) return null;
  const ty = +today.slice(0, 4);
  let date = `${y || ty}-${p2(m)}-${p2(d)}`;
  if (!y && date > today) date = `${ty - 1}-${p2(m)}-${p2(d)}`;
  let time = "";
  const tm = t.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (tm) { let h = +tm[1]; if (tm[3]) { const pm = tm[3].toLowerCase() === "pm"; h = (h % 12) + (pm ? 12 : 0); } if (h < 24) time = `${p2(h)}:${tm[2]}`; }
  return { date, time };
}

const AMT = /(?:₹|rs\.?|inr|[%€$£¥])\s*(\d[\d,]*(?:\.\d{1,2})?)/gi;
const SKIP = /balance|cashback|reward|limit|offer|scratch|coupon/i;

export function parseText(text: string): Draft[] {
  const today = iso(new Date());
  let lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const amt = (l: string) => [...l.matchAll(AMT)].map((m) => parseFloat(m[1].replace(/,/g, ""))).filter((n) => n > 0 && n < 1e7);
  if (!lines.some((l) => !SKIP.test(l) && amt(l).length)) {
    // Some apps draw the rupee sign as an image, so only the bare number is read.
    const yr = +today.slice(0, 4);
    lines = lines.map((l) => {
      const m = l.match(/^[^\w\s]{0,2}\s?(\d{1,7}(?:,\d{2,3})*(?:\.\d{1,2})?)$/);
      if (!m) return l;
      const n = parseFloat(m[1].replace(/,/g, ""));
      return n >= 1 && n < 1e6 && !(Number.isInteger(n) && n >= yr - 1 && n <= yr + 1 && !m[1].includes(",")) ? "₹" + m[1] : l;
    });
  }
  const A = lines.map((l, i) => (!SKIP.test(l) && amt(l).length ? i : -1)).filter((i) => i >= 0);
  // Work out which lines belong to which amount. Apps differ: some print the name above the amount, some below.
  const HDR = /^(?:paid (?:to|at)|sent to|payment to|transferred to|(?:money )?received from|to\b|merchant|payee|banking name)/i;
  const hasHdr = lines.some((l) => HDR.test(l));
  const headerFirst = hasHdr && lines.slice(0, A[0] ?? 0).some((l) => HDR.test(l));
  const LO: number[] = [0], HI: number[] = [];
  A.forEach((i, k) => {
    const n = A[k + 1];
    if (n === undefined) { HI[k] = lines.length - 1; return; }
    let cut = Math.floor((i + n) / 2) + 1; // no labels: split halfway
    if (hasHdr && !headerFirst) cut = n; // label comes after its amount: the next amount starts a new item
    if (headerFirst) for (let j = i + 1; j < n; j++) if (HDR.test(lines[j])) { cut = j; break; } // label comes before its amount
    HI[k] = cut - 1; LO[k + 1] = cut;
  });
  const out: Draft[] = [];
  A.forEach((i, k) => {
    // Each amount only looks at its own block of lines (halfway to the neighbouring amounts), so list screenshots do not mix up.
    const lo = LO[k], hi = HI[k];
    let title = "";
    for (const j of [i, i - 1, i + 1, i - 2, i + 2, i - 3, i + 3]) { if (j < lo || j > hi) continue; title = merchantFrom(lines, j); if (title) break; }
    if (!title && i - 1 >= lo) {
      // Fallback: a plain name on the line just above the amount (no "Paid to" label).
      const c = clean(lines[i - 1]);
      if (okName(c) && !/\d{2}|payment|status|success|paid|sent|received|upi|bank|ref|id\b|transaction/i.test(c)) title = c;
    }
    const near = lines.slice(lo, hi + 1).join(" ");
    const dt = findDate(near, today) ?? (A.length === 1 ? findDate(text, today) : null);
    const recv = /received from|money received|refund(?:ed)?|\bcredited\b/i.test(near) || /\bCREDIT\b(?!\s*card)/.test(near);
    const bad = /failed|declined|cancell?ed|reversed|pending/i.test(near);
    out.push({
      key: rid(), on: !recv && !bad, amount: String(amt(lines[i])[0]), title: title || "Paytm payment", category: guess(title),
      pay: /credit card/i.test(near) ? "Credit Card" : /debit card/i.test(near) ? "Debit Card" : "UPI",
      date: dt?.date ?? today, time: dt?.time ?? "", note: "Imported from UPI screenshot", flag: recv ? "Money received, not an expense" : bad ? "Payment may have failed" : undefined,
    });
  });
  const seen = new Set<string>();
  return out.filter((x) => { const s = `${x.amount}|${x.title.toLowerCase()}|${x.date}`; if (seen.has(s)) return false; seen.add(s); return true; });
}
export const CATEGORY_LIST = CATS;
