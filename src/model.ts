export const hosted = location.protocol === "https:";
export type Kind = "A" | "K";
export type Pos = {
  currency?: "USD" | "IDR";
  id: string;
  kind: Kind;
  start: string;
  end: string | null;
  rank: number;
  labels: Record<string, string>;
};
export type Row = {
  usdText?: string;
  fxText?: string;
  currency?: "USD" | "IDR";
  cents?: string | null;
  fx?: string | null;
  id: string;
  kind: Kind;
  alias: string;
  value: string | null;
  skip: string;
  method: string;
};
export type Totals = {
  assets: string;
  debts: string;
  net: string;
  delta: string | null;
  rate: string | null;
  done: number;
  complete: boolean;
};
export type Snap = Totals & {
  note?: string;
  flow?: string | null;
  id: string;
  rows: Row[];
  saved: string;
  reason: string;
  n: number;
  confirmed: number;
};
export type Item = {
  flow?: string | null;
  draft?: Snap;
  final?: Snap;
  note: string;
  updated: string;
  versions: Snap[];
};
export type Data = {
  positions: Pos[];
  months: Record<string, Item>;
  settings: {
    target?: string;
    compact?: string;
    showFlow?: string;
    theme: string;
    timeout: number;
  };
  now: string;
  batches: { id: string; created: string; undone: number }[];
};
export type State = {
  linked: boolean;
  data: Data;
  rev: string;
  path: string;
  backups: string[];
  createdBackup?: string;
  stamps: Record<string, string>;
  drive?: {
    folder?: string;
    direct?: boolean;
    pending?: boolean;
    checked?: string;
    profile?: string;
    local?: string;
  } | null;
  notice?: string;
  recovery: boolean;
};
export type Run = (action: string, b?: object) => Promise<State>;
export const kinds = { A: "Aset", K: "Kewajiban" };
export const shift = (m: string, n: number) =>
  new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n))
    .toISOString()
    .slice(0, 7);
export const date = (m: string, short = false) =>
  new Date(m + "-01T00:00:00Z").toLocaleDateString("id-ID", {
    month: short ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  });
export const time = (s: string) =>
  new Date(s).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "medium",
    timeStyle: "short",
  });
export const num = (s?: string | null) =>
  s == null || s === "" ? "—" : BigInt(s).toLocaleString("id-ID");
export const rp = (s?: string | null) =>
  s == null || s === ""
    ? "—"
    : s.startsWith("-")
      ? "−Rp" + num(s.slice(1))
      : "Rp" + num(s);
export const pct = (s?: string | null) =>
  s == null ? "—" : s.replace(".", ",") + "%";
export const name = (p: Pos, m: string) =>
  Object.entries(p.labels)
    .filter(([k]) => k <= m)
    .at(-1)?.[1] ?? Object.values(p.labels)[0];
export const active = (p: Pos, m: string) =>
  p.start <= m && (!p.end || m <= p.end);
export const status = (i?: Item) =>
  i?.draft
    ? i.final
      ? "Koreksi"
      : "Belum selesai"
    : i?.final
      ? "Tersimpan"
      : i?.note || i?.flow != null
        ? "Catatan"
        : "Kosong";
export const invalid = (s: string) =>
  (!!s && !/^(?:[0-9]+|[0-9]{1,3}(?:\.[0-9]{3})+)$/.test(s)) ||
  s.replaceAll(".", "").length > 18;
export const digits = (s: string) => s.replaceAll(".", "");
export const lock = () => {
  new BroadcastChannel("larik").postMessage("lock");
  document.body.replaceChildren();
  location.reload();
};
export class Conflict extends Error {
  constructor(
    public latest: State,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T = State>(
  action: string,
  b: object = {},
): Promise<T> {
  const r = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Larik": "local" },
    body: JSON.stringify(b),
    cache: "no-store",
  });
  if (r.status === 401) lock();
  const out = await r.json();
  if (r.status === 409) throw new Conflict(out, out.error);
  if (!r.ok) throw Error(out.error || "Layanan tidak tersedia.");
  return out;
}
export const fileData = (file: File, max = 24) =>
  new Promise<string>((resolve, reject) => {
    if (file.size > max * 1024 ** 2)
      return reject(Error("Berkas terlalu besar."));
    const reader = new FileReader();
    reader.onerror = () => reject(Error("Gagal membaca berkas."));
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.readAsDataURL(file);
  });

export function fixed(v: string | undefined | null, n: number) {
  if (!v) return "";
  const p = v.padStart(n + 1, "0");
  return p.slice(0, -n) + "," + p.slice(-n);
}
export function units(raw: string, n: number) {
  const parts = raw.replace(",", ".").split(".");
  if (
    parts.length > 2 ||
    !/^\d+$/.test(parts[0]) ||
    !/^\d*$/.test(parts[1] ?? "") ||
    (parts[1]?.length ?? 0) > n ||
    parts[0].length + n > 18
  )
    return "";
  return BigInt(parts[0] + (parts[1] ?? "").padEnd(n, "0")).toString();
}
export function converted(cents: string, fx: string) {
  if (!cents || !fx || BigInt(fx) <= 0n || BigInt(fx) > 10000000000n) return "";
  const v = String((BigInt(cents) * BigInt(fx) + 500000n) / 1000000n);
  return v.length <= 18 ? v : "";
}
export const dollars = (r: Row) =>
  r.cents ? "US$" + fixed(r.cents, 2) + " × " + fixed(r.fx, 4) : "";
export const tone = (d: bigint, base: bigint) =>
  d === 0n || (d < 0n ? -d : d) * 1000n < (base < 0n ? -base : base)
    ? "neutral"
    : d > 0n
      ? "increase"
      : "decrease";
export function percentChange(a: string, b: string) {
  const base = BigInt(b);
  if (!base) return "—";
  const change = (BigInt(a) - base) * 10000n;
  const divisor = base < 0n ? -base : base;
  const magnitude = ((change < 0n ? -change : change) + divisor / 2n) / divisor;
  const sign = magnitude === 0n ? "" : change < 0n !== base < 0n ? "−" : "+";
  const fraction = String(magnitude % 100n)
    .padStart(2, "0")
    .replace(/0+$/, "");
  return (
    sign +
    num(String(magnitude / 100n)) +
    (fraction ? "," + fraction : "") +
    "%"
  );
}
export function pastedAmounts(text: string) {
  const values = text
    .replace(/\r\n?/g, "\n")
    .replace(/\n$/, "")
    .split(/\n|\t/)
    .map((v) => v.trim());
  if (values.length === 1 && !/[\r\n\t]/.test(text)) return null;
  return values.every((v) => v && !invalid(v))
    ? values.map((v) => num(digits(v)))
    : [];
}
export function sheetKeys(
  e: React.KeyboardEvent<HTMLInputElement>,
  selector: string,
) {
  const key = e.key;
  if (
    !["Enter", "ArrowUp", "ArrowDown", "ArrowRight", "ArrowLeft"].includes(key)
  )
    return;
  if (
    (key === "ArrowLeft" && e.currentTarget.selectionStart !== 0) ||
    (key === "ArrowRight" &&
      e.currentTarget.selectionEnd !== e.currentTarget.value.length)
  )
    return;
  e.preventDefault();
  const fields = Array.from(
    document.querySelectorAll<HTMLInputElement>(selector),
  );
  const next =
    fields.indexOf(e.currentTarget) +
    ((key === "Enter" && e.shiftKey) || key === "ArrowUp" || key === "ArrowLeft"
      ? -1
      : 1);
  if (next >= 0) (fields[next] ?? document.getElementById("note"))?.focus();
}
