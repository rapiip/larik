import { hosted } from "./model";
import { Insights, Detail } from "./Insights";
import { MonthEdit } from "./MonthEdit";
import { DataReport, type Ledger, type Balance } from "./DataReport";
import { api, fileData, type Run } from "./model";
import { useState, useEffect, useRef } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  Cell,
} from "recharts";
import {
  ArrowRight,
  FileSpreadsheet,
  ChartSpline,
  ChartPie,
} from "lucide-react";
import {
  type Data,
  type Snap,
  tone,
  dollars,
  rp,
  num,
  pct,
  date,
  shift,
  status,
  name,
} from "./model";
type Props = { data: Data; open: (m: string) => void; m: string };
function useWorkbook(source: boolean, rev: string, version = 0) {
  const [book, load] = useState<{ months: Ledger; fingerprint: string }>(),
    [error, fail] = useState("");
  useEffect(() => {
    let stale = false;
    if (source) {
      fail("");
      load(undefined);
      api<{ months: Ledger; fingerprint: string }>("source", { rev })
        .then((x) => {
          if (!stale) load(x);
        })
        .catch((e) => {
          if (!stale) fail(e.message);
        });
    }
    return () => {
      stale = true;
    };
  }, [source, rev, version]);
  return { book, error, fail, load };
}
export function Dashboard({
  data,
  open,
  m,
  linked,
  run,
  rev,
  review,
}: Props & {
  run: Run;
  linked: boolean;
  rev: string;
  review: (hash: string) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [version, bump] = useState(0);
  const [reading, wait] = useState(false);
  const hasDrafts = Object.values(data.months).some((v) => v.draft);
  const [draftView, includeDrafts] = useState(
    hasDrafts && !Object.values(data.months).some((v) => v.final),
  );
  const [metric, metricSet] = useState("all");
  const [limit, set] = useState(12),
    [year, pick] = useState(""),
    [source, toggle] = useState(
      linked && !hasDrafts && !Object.values(data.months).some((r) => r.final),
    );
  const { book, error, fail, load } = useWorkbook(source, rev, version);
  const ledger: Ledger = source
    ? (book?.months ?? {})
    : Object.fromEntries(
        Object.entries(data.months).map(([k, v]) => [
          k,
          {
            snapshot: v.final ?? (draftView ? v.draft : undefined),
            label:
              !v.final && v.draft && !v.draft.complete
                ? "Belum selesai"
                : status(v),
            note: v.note,
          },
        ]),
      );
  const all = Object.keys(ledger).sort();
  const latest =
    all
      .filter((k) => ledger[k].snapshot?.rows.some((r) => r.value !== null))
      .at(-1) ??
    all.at(-1) ??
    m;
  const years = Array.from(new Set(all.map((k) => k.slice(0, 4)))).reverse();
  const count =
    limit === -1 && all.length
      ? Math.max(
          1,
          (+latest.slice(0, 4) - Number(all[0].slice(0, 4))) * 12 +
            Number(latest.slice(5)) -
            Number(all[0].slice(5)) +
            1,
        )
      : limit === 0
        ? Number(latest.slice(5))
        : Math.max(1, limit);
  const keys = Array.from({ length: year ? 12 : count }, (_, i) =>
    year ? shift(year + "-01", i) : shift(latest, i - count + 1),
  );
  const last = keys
    .filter((k) => ledger[k]?.snapshot?.rows.some((r) => r.value != null))
    .at(-1);
  const f = last ? ledger[last].snapshot : null;
  const heading = (
    <>
      <div className="between heading">
        <h1>Ringkasan</h1>
        <div className="line">
          <input
            ref={picker}
            hidden
            type="file"
            accept=".xlsx"
            aria-label="Excel untuk laporan"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              wait(true);
              load(undefined);
              fail("");
              try {
                await run("link", { file: await fileData(file, 5) });
                pick("");
                toggle(true);
                bump((v) => v + 1);
              } catch (e) {
                fail((e as Error).message);
              } finally {
                wait(false);
              }
            }}
          />
          <button disabled={reading} onClick={() => picker.current?.click()}>
            <FileSpreadsheet />
            {reading ? "Membaca…" : "Pilih Excel"}
          </button>
          {(linked || hasDrafts) && (
            <select
              aria-label="Sumber laporan"
              value={source ? "excel" : draftView ? "drafts" : "local"}
              onChange={(e) => {
                toggle(e.target.value === "excel");
                includeDrafts(e.target.value === "drafts");
                pick("");
              }}
            >
              <option value="local">Hanya tersimpan</option>
              {hasDrafts && (
                <option value="drafts">Termasuk belum selesai</option>
              )}
              {linked && <option value="excel">Pratinjau Excel</option>}
            </select>
          )}
          <select
            aria-label="Tahun laporan"
            value={year}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Periode terbaru</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          {source ? (
            <button
              className="primary"
              disabled={!book || reading}
              onClick={() => review(book!.fingerprint)}
            >
              Tinjau impor
              <ArrowRight />
            </button>
          ) : (
            <button className="primary" onClick={() => open(m)}>
              {data.months[m]?.draft ? "Lanjutkan" : "Buka"} {date(m)}
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
      {!source &&
        all.length > 0 &&
        !data.months[shift(data.now, -1)]?.final && (
          <div className="reminder between">
            <span>{date(shift(data.now, -1))} belum selesai.</span>
            <button onClick={() => open(shift(data.now, -1))}>
              Perbarui saldo
            </button>
          </div>
        )}
      {error && <p role="alert">{error}</p>}
      {draftView && !source && (
        <p>
          Saldo bulan yang belum selesai masih sementara. Kolom kosong belum
          diputuskan. Perubahan bulanan memerlukan pembanding tersimpan.
        </p>
      )}
      {source && (
        <p>
          Excel asli · Hanya baca. Data belum disimpan ke Larik melalui tampilan
          ini. Sel kosong tetap kosong.
        </p>
      )}
    </>
  );
  const report = (
    <DataReport
      key={String(source) + year}
      {...{ keys, ledger, source, open }}
      draftView={draftView && !source}
    />
  );
  if (source && !book)
    return (
      <>
        {heading}
        {!error && (
          <p role="status">
            {hosted
              ? "Membaca Excel di server…"
              : "Membaca Excel di perangkat ini…"}
          </p>
        )}
      </>
    );
  if (!f || !last)
    return (
      <>
        {heading}
        <section
          className={
            !source && !all.length ? "hero overview welcome" : undefined
          }
        >
          {!source && !all.length ? (
            <>
              <h2>Mulai catatan pertama</h2>
              <p>
                Tambahkan aset dan isi saldo. Setelah bulan ini selesai, Larik
                menyalin saldo untuk bulan berikutnya.
              </p>
              <button className="primary" onClick={() => open(m)}>
                Isi {date(m)}
              </button>
            </>
          ) : (
            <p>
              Belum ada saldo {source ? "Excel" : "tersimpan"} pada periode ini.
            </p>
          )}
        </section>
        {all.length > 0 && report}
      </>
    );
  const series = keys.map((k) => {
    const candidate = ledger[k]?.snapshot;
    const s = candidate?.rows.some((r) => r.value != null)
      ? candidate
      : undefined;
    return {
      month: date(k, true),
      assets: s?.assets != null ? +s.assets : null,
      debts: s?.debts != null ? +s.debts : null,
      net: s ? +s.net : null,
      delta: s?.delta != null ? +s.delta : null,
      s,
    };
  });
  return (
    <>
      {heading}
      <section className="hero overview">
        <div className="balanceLabel">
          Kekayaan bersih
          <span>{date(last)}</span>
          <span>
            {source
              ? "Excel " + ledger[last].label
              : data.months[last]?.final
                ? "Tersimpan"
                : ledger[last].label + " sementara"}
          </span>
        </div>
        <h1>{rp(f.net)}</h1>
        {f.delta !== null && (
          <>
            Perubahan {rp(f.delta)} · {pct(f.rate)} dibanding{" "}
            {date(shift(last, -1))}
          </>
        )}
        {f.delta !== null && BigInt(f.net) - BigInt(f.delta) < 0n && (
          <div>
            Pembanding negatif. Lihat selisih rupiah untuk arah perubahan.
          </div>
        )}
        {f.delta === null && <div>Belum ada pembanding tersimpan.</div>}
        <div className="totals">
          <div>
            Aset<strong>{rp(f.assets)}</strong>
          </div>
          <div>
            Kewajiban<strong>{rp(f.debts)}</strong>
          </div>
        </div>
        {!source &&
          data.settings.target &&
          BigInt(data.settings.target) > 0n && (
            <div className="goal">
              <div className="between">
                <b>Target {rp(data.settings.target)}</b>
                <span>
                  {(
                    (Number(f.net) * 100) /
                    Number(data.settings.target)
                  ).toLocaleString("id-ID", { maximumFractionDigits: 1 })}
                  %
                </span>
              </div>
              <progress
                value={Math.max(0, Number(f.net))}
                max={Number(data.settings.target)}
              />
              <span>
                {BigInt(f.net) >= BigInt(data.settings.target)
                  ? "Target tercapai"
                  : "Tersisa " +
                    rp(String(BigInt(data.settings.target) - BigInt(f.net)))}
              </span>
            </div>
          )}
      </section>
      <div className="layout">
        <section>
          <div className="between">
            <h2>
              <ChartSpline />
              Perkembangan bulanan
            </h2>
            <select
              aria-label="Grafik"
              value={metric}
              onChange={(e) => metricSet(e.target.value)}
            >
              {Object.entries({
                all: "Semua seri",
                net: "Kekayaan bersih",
                assets: "Aset",
                debts: "Kewajiban",
                delta: "Perubahan bulanan",
              }).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              aria-label="Rentang"
              disabled={!!year}
              value={year ? 12 : limit}
              onChange={(e) => set(+e.target.value)}
            >
              <option value="0">Sejak Januari</option>
              <option value="-1">Seluruh waktu</option>
              {[6, 12, 24, 60].map((x) => (
                <option key={x} value={x}>
                  {x} bulan
                </option>
              ))}
            </select>
          </div>
          <ResponsiveContainer width="100%" height={330}>
            <ComposedChart data={series}>
              <CartesianGrid
                strokeDasharray="4 5"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                stroke="var(--muted)"
                dataKey="month"
                fontSize={11}
                minTickGap={20}
              />
              <YAxis
                stroke="var(--muted)"
                width={54}
                tickFormatter={(x) =>
                  x.toLocaleString("id-ID", { notation: "compact" })
                }
                fontSize={11}
              />
              <Tooltip
                content={({ payload }) => {
                  const s: Balance = payload?.[0]?.payload.s;
                  return s ? (
                    <section>
                      <b>{payload![0].payload.month}</b>
                      <p>
                        Aset {rp(s.assets)}
                        <br />
                        Kewajiban {rp(s.debts)}
                        <br />
                        Bersih {rp(s.net)}
                        <br />Δ {rp(s.delta)} · {pct(s.rate)}
                      </p>
                    </section>
                  ) : null;
                }}
              />
              <Legend />
              {(metric === "all" || metric === "delta") && (
                <Bar
                  isAnimationActive={false}
                  dataKey="delta"
                  fill="var(--positive)"
                  name="Perubahan"
                >
                  {series.map((p, i) => (
                    <Cell
                      key={i}
                      fill={
                        p.s?.delta == null
                          ? "var(--muted)"
                          : {
                              increase: "var(--positive)",
                              decrease: "var(--danger)",
                              neutral: "var(--muted)",
                            }[
                              tone(
                                BigInt(p.s.delta),
                                BigInt(p.s.net) - BigInt(p.s.delta),
                              )
                            ]
                      }
                    />
                  ))}
                </Bar>
              )}
              {[
                ["assets", "Aset", "var(--ocean)"],
                ["debts", "Kewajiban", "var(--sunset)"],
                ["net", "Bersih", "var(--accent)"],
              ]
                .filter(([key]) => metric === "all" || metric === key)
                .map(([key, label, color]) => (
                  <Line
                    key={key}
                    dataKey={key}
                    stroke={color}
                    strokeWidth={3}
                    dot={{ r: 3, fill: "var(--panel)" }}
                    activeDot={{ r: 6 }}
                    name={label}
                    isAnimationActive={false}
                  />
                ))}
            </ComposedChart>
          </ResponsiveContainer>
        </section>
        <section className="composition">
          <h2>
            <ChartPie />
            Komposisi aset
          </h2>
          {!Number(f.assets) && <p>Belum ada aset dengan saldo di atas nol.</p>}
          {f.rows
            .filter(
              (r) => r.kind === "A" && r.value != null && BigInt(r.value) > 0n,
            )
            .map((r) => {
              const ratio = Number(f.assets)
                ? Number(r.value) / Number(f.assets)
                : 0;
              return (
                <div key={r.id}>
                  <div className="between">
                    {r.alias}
                    <b>{rp(r.value)}</b>
                  </div>
                  <small>
                    {Number(f.assets)
                      ? (100 * ratio).toLocaleString("id-ID", {
                          maximumFractionDigits: 2,
                        }) + "%"
                      : "—"}
                  </small>
                  <progress value={ratio} max="1" />
                </div>
              );
            })}
        </section>
      </div>
      {!source && (
        <Insights data={data} until={last} includeDrafts={draftView} />
      )}
      {report}
    </>
  );
}
export function History({
  run,
  guard,
  data,
  m,
  open,
  linked,
  rev,
  dashboard,
  review,
}: Props & {
  linked: boolean;
  rev: string;
  run: Run;
  guard: React.MutableRefObject<() => Promise<boolean>>;
  dashboard: () => void;
  review: (hash: string) => void;
}) {
  const [source, choose] = useState(false);
  const [filter, setFilter] = useState("all");
  const [detail, show] = useState(""),
    [query, search] = useState(""),
    [allMonths, showAll] = useState(false);
  const [editing, edit] = useState("");
  const [saved, savedMonth] = useState("");
  const [selected, set] = useState(""),
    [matrix, toggle] = useState(false);
  const { book, error } = useWorkbook(source, rev);
  const ledger: Ledger = source
    ? (book?.months ?? {})
    : Object.fromEntries(
        Object.entries(data.months).map(([k, v]) => [
          k,
          {
            snapshot: v.final ?? v.draft,
            label:
              v.final && v.draft
                ? "Dalam koreksi"
                : v.draft && !v.draft.complete
                  ? "Belum selesai"
                  : status(v),
            note: v.note,
          },
        ]),
      );
  const periods = Object.keys(ledger)
    .filter(
      (k) =>
        !source ||
        ledger[k].snapshot ||
        ledger[k].note ||
        ledger[k].issues?.length,
    )
    .sort();
  const years = [...new Set(periods.map((k) => k.slice(0, 4)))].reverse();
  const year = Number(selected || years[0] || m.slice(0, 4));
  const list = source || !matrix;
  const term = query.trim().toLocaleLowerCase("id-ID");
  const matching = periods.filter(
    (k) =>
      (!selected || k.startsWith(selected + "-")) &&
      (!term ||
        [
          date(k),
          ledger[k].note,
          ...(ledger[k].snapshot?.rows.map((r) => r.alias) ?? []),
        ].some((v) => v?.toLocaleLowerCase("id-ID").includes(term))),
  );
  const visible =
    selected || allMonths || term || filter !== "all"
      ? matching
      : matching.slice(-12);
  const keys = Array.from({ length: 13 }, (_, i) => shift(year + "-01", i - 1));
  const scroll = useRef<HTMLElement>(null);
  useEffect(() => {
    const holder = scroll.current;
    if (holder && !list) {
      const cells = holder.querySelectorAll("thead th");
      const latest = Object.keys(data.months)
        .filter((k) => k.startsWith(year + "-"))
        .sort()
        .at(-1);
      const index =
        year === +m.slice(0, 4) && data.months[m]
          ? +m.slice(5)
          : Number(latest?.slice(5) ?? 12);
      const cell = cells[index + 1] as HTMLElement;
      if (cell) holder.scrollLeft = cell.offsetLeft - holder.clientWidth / 2;
    }
  }, [list, year, m, data.months, detail, editing]);
  const snaps = keys.map((k) => data.months[k]?.final ?? data.months[k]?.draft);
  function row(
    label: string,
    cell: (s: Snap, i: number) => string,
    highlight = false,
  ) {
    return (
      <tr className={highlight ? "highlight" : ""} key={label}>
        <th>{label}</th>
        {snaps.map((s, i) => (
          <td key={i}>{s ? cell(s, i) : "—"}</td>
        ))}
      </tr>
    );
  }
  function chooseMonth(k: string) {
    show(k);
    savedMonth("");
    window.scrollTo(0, 0);
  }
  if (editing)
    return (
      <MonthEdit
        month={editing}
        snap={data.months[editing].final!}
        showFlow={data.settings.showFlow === "yes"}
        run={run}
        guard={guard}
        matrix={matrix && !detail ? { keys, data } : undefined}
        close={(ok) => {
          edit("");
          if (ok) savedMonth(editing);
        }}
      />
    );
  if (detail && data.months[detail])
    return (
      <Detail
        key={detail}
        m={detail}
        data={data}
        run={run}
        open={open}
        choose={chooseMonth}
        back={() => chooseMonth("")}
        edit={() => {
          savedMonth("");
          edit(detail);
        }}
        saved={saved === detail}
      />
    );
  return (
    <>
      <div className="between heading">
        <h1>Riwayat</h1>
        <div className="line">
          {linked && (
            <select
              aria-label="Sumber riwayat"
              value={source ? "excel" : "local"}
              onChange={(e) => {
                savedMonth("");
                setFilter("all");
                search("");
                showAll(false);
                choose(e.target.value === "excel");
                set("");
                toggle(false);
              }}
            >
              <option value="local">
                {hosted ? "Data server" : "Data lokal"}
              </option>
              <option value="excel">Pratinjau Excel</option>
            </select>
          )}
          {years.length > 0 && (
            <>
              <select
                aria-label="Tahun riwayat"
                value={list ? selected : String(year)}
                onChange={(e) => set(e.target.value)}
              >
                {list && <option value="">Semua tahun</option>}
                {years.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
              {!source && (
                <button onClick={() => toggle(!matrix)}>
                  {list ? "Matriks" : "Daftar bulan"}
                </button>
              )}
            </>
          )}
          {source ? (
            <button disabled={!book} onClick={() => review(book!.fingerprint)}>
              Tinjau impor
            </button>
          ) : (
            periods.length > 0 && (
              <button onClick={() => open(m)}>
                {data.months[m]?.draft ? "Lanjutkan" : "Buka"} {date(m)}
              </button>
            )
          )}
        </div>
      </div>
      {list && periods.length > 0 && (
        <div className="historySearch">
          {!selected &&
            !term &&
            !allMonths &&
            filter === "all" &&
            periods.length > 12 && <small>12 bulan data terbaru</small>}
          {filter !== "all" && !selected && (
            <small>Filter mencakup semua tahun</small>
          )}
          <input
            aria-label="Cari riwayat"
            type="search"
            placeholder="Cari nama pos, bulan, atau catatan"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {!selected && !term && filter === "all" && periods.length > 12 && (
            <button onClick={() => showAll(!allMonths)}>
              {allMonths
                ? "12 bulan terakhir"
                : "Semua " + periods.length + " bulan"}
            </button>
          )}
        </div>
      )}
      {saved && !source && (
        <p role="status">
          Perubahan {date(saved)} tersimpan. Versi sebelumnya tetap tersedia.
        </p>
      )}
      {source && (
        <p>
          Excel hanya bisa dibaca. Pilih Tinjau impor untuk menyimpan bulan yang
          ingin diedit di Larik. File asli tetap utuh.
        </p>
      )}
      {source && error ? (
        <p role="alert">
          {error} <button onClick={dashboard}>Pilih Excel lain</button>
        </p>
      ) : source && !book ? (
        <p role="status">Membaca Excel…</p>
      ) : !periods.length ? (
        <section>
          <h2>
            {source
              ? "Tidak ada bulan yang bisa ditampilkan"
              : hosted
                ? "Belum ada riwayat di server"
                : "Belum ada riwayat lokal"}
          </h2>
          <p>
            Isi saldo pertama di aplikasi. Isian dan catatan akan muncul di sini
            setelah tersimpan. Setelah bulan selesai, pilih Edit bulan untuk
            memperbarui saldo dan catatan.
          </p>
          <div className="line">
            <button className="primary" onClick={() => open(m)}>
              Isi {date(m)}
            </button>
            {linked && (
              <button onClick={() => choose(true)}>
                Lihat Excel terhubung
              </button>
            )}
          </div>
        </section>
      ) : list ? (
        <DataReport
          key={String(source)}
          history={source ? true : data.months}
          historyFilter={filter}
          changeFilter={setFilter}
          detail={source ? undefined : chooseMonth}
          keys={visible}
          ledger={ledger}
          open={open}
          source={source}
          draftView={!source}
        />
      ) : (
        <section ref={scroll} className="scroll">
          <table>
            <thead>
              <tr>
                <th>Pos dalam rupiah</th>
                {keys.map((k) => (
                  <th key={k}>
                    <button
                      className="link"
                      onClick={() =>
                        data.months[k] ? chooseMonth(k) : open(k)
                      }
                    >
                      {date(k, true)}
                    </button>
                    {data.months[k]?.final && !data.months[k]?.draft && (
                      <div>
                        <button
                          aria-label={"Edit " + date(k)}
                          onClick={() => {
                            savedMonth("");
                            edit(k);
                          }}
                        >
                          Edit
                        </button>
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Status</th>
                {keys.map((k) => (
                  <td key={k}>
                    {status(data.months[k])}
                    {data.months[k]?.note ? " • Catatan" : ""}
                  </td>
                ))}
              </tr>
              {data.positions
                .filter((p) =>
                  snaps.some((s) => s?.rows.some((r) => r.id === p.id)),
                )
                .map((p) => (
                  <tr key={p.id}>
                    <th>{name(p, year + "-12")}</th>
                    {snaps.map((s, i) => {
                      const r = s?.rows.find((x) => x.id === p.id);
                      return (
                        <td key={i}>
                          {r
                            ? r.skip
                              ? "Tidak berlaku"
                              : r.value === null
                                ? "Belum diisi"
                                : num(r.value)
                            : "—"}
                          {r?.cents && <small>{dollars(r)}</small>}
                          {r && r.alias !== name(p, year + "-12") && (
                            <small>{r.alias}</small>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              {row("Total aset", (s) =>
                s.complete ? num(s.assets) : "Parsial",
              )}
              {row("Total kewajiban", (s) =>
                s.complete ? num(s.debts) : "Parsial",
              )}
              {row(
                "Kekayaan bersih",
                (s) =>
                  s.n
                    ? num(s.net)
                    : s.rows.some((r) => r.value != null)
                      ? num(s.net) + " (sementara)"
                      : "—",
                true,
              )}
              {row("Perubahan", (s) => (s.n ? num(s.delta) : "—"))}
              {row("Persentase", (s) => (s.n ? pct(s.rate) : "—"))}
            </tbody>
          </table>
        </section>
      )}
      {!source && periods.length > 0 && (
        <details>
          <summary>Lihat dasar hitung</summary>
          <p>
            Pilih bulan untuk melihat rincian, catatan dan versi. Saat ada
            koreksi, matriks memakai versi tersimpan terakhir. Perubahan memakai
            saldo tersimpan tepat satu bulan sebelumnya. Pembanding nol tidak
            memiliki persentase. Pembanding negatif bisa membalik tanda
            persentase. Perubahan kekayaan bersih bukan imbal hasil investasi.
          </p>
        </details>
      )}
    </>
  );
}
