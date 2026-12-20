import { useState } from "react";
import { Download, Table2, ChevronDown } from "lucide-react";
import {
  type Item,
  num,
  tone,
  type Row,
  type Totals,
  rp,
  pct,
  date,
  kinds,
} from "./model";
export type Balance = Omit<Totals, "assets" | "debts"> & {
  rows: Row[];
  assets: string | null;
  debts: string | null;
};
export type Period = {
  snapshot?: Balance | null;
  label: string;
  note: string;
  issues?: string[];
};
export type Ledger = Record<string, Period>;

function exportData(keys: string[], ledger: Ledger, source: boolean) {
  if (
    !confirm(
      "CSV berisi nominal tanpa enkripsi. Simpan hanya di lokasi pribadi yang tidak tersinkronisasi. Lanjutkan?",
    )
  )
    return;
  const rows = keys.map((m) => {
    const { snapshot, label } = ledger[m] ?? { label: "Kosong" };
    const s = snapshot?.rows.some((r) => r.value != null)
      ? snapshot
      : undefined;
    return [
      m,
      source ? "Excel" : "Larik",
      label,
      s?.assets,
      s?.debts,
      s?.net,
      s?.delta,
      s?.rate?.replace(".", ","),
    ].join(";");
  });
  const head =
    "Periode;Sumber;Status;Aset (Rp);Kewajiban (Rp);Kekayaan bersih (Rp);Perubahan (Rp);Perubahan (%)";
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + [head, ...rows].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "laporan-bulanan.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function DataReport({
  history,
  historyFilter,
  changeFilter,
  detail,
  draftView,
  keys,
  ledger,
  source,
  open,
}: {
  detail?: (m: string) => void;
  historyFilter?: string;
  changeFilter?: (value: string) => void;
  history?: true | Record<string, Item>;
  draftView: boolean;
  keys: string[];
  ledger: Ledger;
  source: boolean;
  open: (m: string) => void;
}) {
  const [expanded, expand] = useState(""),
    [localFilter, set] = useState("all");
  const filter = historyFilter ?? localFilter;
  const money = history ? num : rp;
  const list = keys.filter(
    (m) =>
      filter === "all" ||
      (filter === "notes" && ledger[m]?.note) ||
      (filter === "up" && BigInt(ledger[m]?.snapshot?.delta ?? 0) > 0n) ||
      (filter === "pending" &&
        history &&
        history !== true &&
        history[m]?.draft) ||
      (filter === "down" && BigInt(ledger[m]?.snapshot?.delta ?? 0) < 0n) ||
      (filter === "todo" &&
        !!ledger[m] &&
        !["Cocok", "Final", "Tersimpan"].includes(ledger[m]?.label)),
  );
  const filled = list.filter((m) =>
    ledger[m]?.snapshot?.rows.some((r) => r.value != null),
  );
  const first = ledger[filled[0]]?.snapshot,
    last = ledger[filled.at(-1) ?? ""]?.snapshot;
  const metric = (k: "assets" | "debts" | "net") =>
    first?.[k] != null && last?.[k] != null && filled.length > 1
      ? rp(String(BigInt(last[k]) - BigInt(first[k])))
      : "—";
  return (
    <section className="data-report">
      <div className="between">
        <h2>
          <Table2 />
          {history ? list.length + " bulan · Rp" : "Laporan bulanan"}
        </h2>
        <div className="line">
          <select
            aria-label="Filter laporan"
            value={filter}
            onChange={(e) => (changeFilter ?? set)(e.target.value)}
          >
            <option value="all">Semua bulan</option>
            <option value="up">Bersih meningkat</option>
            {history && history !== true && (
              <option value="pending">Belum selesai atau dikoreksi</option>
            )}
            <option value="down">Bersih menurun</option>
            {history && <option value="notes">Dengan catatan</option>}
            <option value="todo">Perlu ditinjau</option>
          </select>
          <button
            disabled={!list.length}
            onClick={() => exportData(list, ledger, source)}
          >
            <Download />
            Unduh CSV
          </button>
        </div>
      </div>
      {!history && filled.length > 1 && (
        <>
          <p>
            Selisih {date(filled[0], true)} hingga {date(filled.at(-1)!, true)}{" "}
            · {filled.length} bulan dengan saldo
          </p>
          <div className="reportSummary">
            {(
              [
                ["assets", "Aset"],
                ["debts", "Kewajiban"],
                ["net", "Kekayaan bersih"],
              ] as const
            ).map(([k, title]) => (
              <div key={k}>
                <small>{title}</small>
                <strong>{metric(k)}</strong>
              </div>
            ))}
          </div>
        </>
      )}
      <small>
        {source
          ? "Pratinjau Excel menghitung sel yang terisi. Angka parsial belum final."
          : history
            ? "Saldo yang belum selesai masih sementara. Saat ada koreksi, versi tersimpan tetap berlaku."
            : draftView
              ? "Saldo sementara hanya menghitung pos yang sudah terisi."
              : "Nominal dari versi tersimpan. Saat ada koreksi, angka lama tetap berlaku."}{" "}
        Pilih bulan untuk membuka rincian.
      </small>
      {!list.length && <p>Tidak ada bulan yang cocok.</p>}
      <div className="reportGrid">
        <div className="reportLine reportHead">
          {[
            "Bulan",
            "Status",
            "Aset",
            "Kewajiban",
            "Bersih",
            "Selisih",
            "Perubahan",
          ].map((x) => (
            <b key={x}>{x}</b>
          ))}
        </div>
        {list
          .slice()
          .reverse()
          .map((m) => {
            const r = ledger[m],
              s = r?.snapshot,
              visible = expanded === m;
            const empty = !s?.rows.some((row) => row.value != null);
            return (
              <div key={m} className="reportMonth">
                <button
                  className="reportLine"

                  aria-expanded={detail ? undefined : visible}
                  aria-label={history ? undefined : "Rincian " + date(m)}
                  onClick={() =>
                    detail ? detail(m) : expand(visible ? "" : m)
                  }
                >
                  <span>
                    <ChevronDown className={detail ? "toDetail" : ""} />
                    {date(m, true)}
                  </span>
                  <span>
                    {r?.label ?? "Kosong"}
                    {history && r?.note && r.label !== "Catatan" && (
                      <small>Catatan</small>
                    )}
                  </span>
                  <span data-col="Aset">{empty ? "—" : money(s?.assets)}</span>
                  <span data-col="Kewajiban">
                    {empty ? "—" : money(s?.debts)}
                  </span>
                  <b data-col="Bersih">{empty ? "—" : money(s?.net)}</b>
                  <span
                    data-col="Selisih"
                    className={
                      s?.delta == null
                        ? ""
                        : tone(BigInt(s.delta), BigInt(s.net) - BigInt(s.delta))
                    }
                  >
                    {money(s?.delta)}
                  </span>
                  <span
                    data-col="Perubahan"
                    className={
                      s?.delta == null
                        ? ""
                        : tone(BigInt(s.delta), BigInt(s.net) - BigInt(s.delta))
                    }
                  >
                    {pct(s?.rate)}
                  </span>
                </button>
                {visible && (
                  <div className="reportDetails">
                    {r?.issues?.length ? (
                      <p role="alert">{r.issues.join(" · ")}</p>
                    ) : null}
                    {s?.rows.map((row) => (
                      <div className="between" key={row.id}>
                        <span>
                          {kinds[row.kind]} · {row.alias}
                        </span>
                        <b>
                          {row.skip ||
                            (row.value === null
                              ? "Belum diisi"
                              : rp(row.value))}
                        </b>
                      </div>
                    ))}
                    {r?.note && <p className="note">{r.note}</p>}
                    {s?.delta != null &&
                      BigInt(s.net) - BigInt(s.delta) < 0n && (
                        <p>
                          Pembanding negatif. Lihat selisih rupiah untuk arah
                          perubahan.
                        </p>
                      )}
                    {!source && !history && (
                      <button onClick={() => open(m)}>Buka {date(m)}</button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </section>
  );
}
