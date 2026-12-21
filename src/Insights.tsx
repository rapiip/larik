import { useState } from "react";
import { ChevronRight, CreditCard, Wallet } from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  type Data,
  type Snap,
  type Run,
  kinds,
  date,
  shift,
  num,
  rp,
  time,
  pct,
  tone,
  percentChange,
  dollars,
  status,
} from "./model";
import { Modal } from "./common";
function Change({ a, b }: { a?: string | null; b?: string | null }) {
  if (a == null || b == null) return <>—</>;
  const d = BigInt(a) - BigInt(b);
  return (
    <span className={tone(d, BigInt(b))}>
      {d > 0n ? "+" : ""}
      {num(String(d))} <small>{percentChange(a, b)}</small>
    </span>
  );
}
function Journey({
  id,
  data,
  close,
}: {
  id: string;
  data: Data;
  close: () => void;
}) {
  const periods = Object.keys(data.months).sort();
  const firstPeriod = periods[0],
    end = periods.at(-1)!;
  const length =
    (Number(end.slice(0, 4)) - Number(firstPeriod.slice(0, 4))) * 12 +
    Number(end.slice(5)) -
    Number(firstPeriod.slice(5)) +
    1;
  const series = Array.from({ length }, (_, i) => {
    const k = shift(firstPeriod, i);
    const row = (data.months[k]?.final ?? data.months[k]?.draft)?.rows.find(
      (r) => r.id === id,
    );
    return {
      k,
      row,
      label:
        date(k, true) + (row && !data.months[k]?.final ? " · sementara" : ""),
      value: row?.value != null ? Number(row.value) : null,
    };
  });
  const points = series.filter((x) => x.value !== null);
  if (!points.length)
    return (
      <Modal title="Riwayat pos" close={close}>
        <p>Belum ada saldo tersimpan untuk pos ini.</p>
      </Modal>
    );
  const temporary = points.some((p) => !data.months[p.k]?.final);
  const first = points[0],
    last = points.at(-1)!;
  const sorted = [...points].sort((a, b) =>
    Number(BigInt(a.row!.value!) - BigInt(b.row!.value!)),
  );
  return (
    <Modal title={last.row!.alias} close={close}>
      <p>
        Saldo sejak {first.label} · {points.length} bulan{" "}
        {temporary && "· Termasuk saldo sementara"}
      </p>
      <div className="reportSummary">
        <div>
          <small>Terendah · {sorted[0].label}</small>
          <b>{rp(sorted[0].row!.value)}</b>
        </div>
        <div>
          <small>Tertinggi · {sorted.at(-1)!.label}</small>
          <b>{rp(sorted.at(-1)!.row!.value)}</b>
        </div>
        <div>
          <small>Sejak awal</small>
          <Change a={last.row!.value} b={first.row!.value} />
        </div>
      </div>
      <ResponsiveContainer width="100%" height={230}>
        <ComposedChart data={series}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" fontSize={11} />
          <YAxis
            tickFormatter={(v) =>
              v.toLocaleString("id-ID", { notation: "compact" })
            }
          />
          <Tooltip />
          <Line
            dataKey="value"
            name="Saldo (Rp)"
            stroke="var(--accent)"
            strokeWidth={3}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
      {points.reverse().map((x) => (
        <div className="between ruled" key={x.k}>
          <div>
            {x.label}
            <small>{x.row!.alias}</small>
          </div>
          <b>
            {rp(x.row!.value)}
            <small>{dollars(x.row!)}</small>
          </b>
        </div>
      ))}
    </Modal>
  );
}
function Explain({ now, base }: { now: Snap; base?: Snap }) {
  if (!base) return <p>Belum ada saldo tersimpan untuk bulan sebelumnya.</p>;
  const ids = [...new Set([...now.rows, ...base.rows].map((r) => r.id))];
  const changes = ids
    .map((id) => {
      const a = now.rows.find((x) => x.id === id),
        b = base.rows.find((x) => x.id === id);
      const row = (a ?? b)!;
      return {
        id,
        alias: row.alias,
        delta:
          (BigInt(a?.value ?? 0) - BigInt(b?.value ?? 0)) *
          (row.kind === "K" ? -1n : 1n),
      };
    })
    .filter((x) => x.delta !== 0n)
    .sort((a, b) => Math.abs(Number(b.delta)) - Math.abs(Number(a.delta)));
  if (!changes.length) return <p>Saldo seluruh pos tetap.</p>;
  return (
    <div>
      <p>
        Kekayaan bersih{" "}
        {BigInt(now.net) === BigInt(base.net)
          ? "tetap"
          : (BigInt(now.net) > BigInt(base.net) ? "naik " : "turun ") +
            rp(
              String(
                BigInt(now.net) > BigInt(base.net)
                  ? BigInt(now.net) - BigInt(base.net)
                  : BigInt(base.net) - BigInt(now.net),
              ),
            )}
        . Kontribusi terbesar berasal dari {changes[0].alias}.
      </p>
      {changes.slice(0, 4).map((c) => (
        <div key={c.id} className="between ruled">
          <span>{c.alias}</span>
          <b className={tone(c.delta, BigInt(base.net))}>
            {c.delta > 0n ? "+" : ""}
            {rp(String(c.delta))}
          </b>
        </div>
      ))}
      <small>
        Utang yang turun menambah kekayaan bersih. Perpindahan dana bisa muncul
        di dua pos.
      </small>
    </div>
  );
}
export function Insights({
  data: original,
  until,
  includeDrafts,
}: {
  data: Data;
  until: string;
  includeDrafts: boolean;
}) {
  const data = {
    ...original,
    months: Object.fromEntries(
      Object.entries(original.months)
        .filter(([k]) => k <= until)
        .map(([k, v]) => [k, includeDrafts ? v : { ...v, draft: undefined }]),
    ),
  };
  const [id, pick] = useState("");
  const keys = Object.keys(data.months)
    .filter((k) => data.months[k].final)
    .sort();
  const last = keys.at(-1);
  const choices = (
    <div className="journeys">
      {data.positions
        .filter(
          (p) =>
            !last ||
            Object.values(data.months).some((item) =>
              (item.final ?? item.draft)?.rows.some(
                (r) => r.id === p.id && r.value != null,
              ),
            ),
        )
        .map((p) => {
          const Icon = p.kind === "A" ? Wallet : CreditCard;
          return (
            <button
              key={p.id}
              aria-haspopup="dialog"
              aria-expanded={id === p.id}
              aria-description={kinds[p.kind]}
              onClick={() => pick(p.id)}
            >
              <Icon
                className={p.kind === "A" ? "assetIcon" : "debtIcon"}
                aria-hidden="true"
              />
              <span>{Object.values(p.labels).at(-1)}</span>
              <ChevronRight aria-hidden="true" />
            </button>
          );
        })}
    </div>
  );
  if (!last)
    return (
      <section>
        <h2>Perjalanan pos</h2>
        <p>
          Grafik ini memakai saldo sementara. Statistik lengkap muncul setelah
          Anda menyelesaikan bulan pertama.
        </p>
        {choices}
        {id && <Journey id={id} data={data} close={() => pick("")} />}
      </section>
    );
  const snap = (k: string) => data.months[k].final!;
  const net = (k: string) => BigInt(snap(k).net);
  const now = snap(last),
    base = data.months[shift(last, -1)]?.final;
  const peak = keys.reduce((a, b) => (net(a) >= net(b) ? a : b));
  const deltas = keys
    .filter((k) => snap(k).delta != null)
    .sort((a, b) => Number(BigInt(snap(a).delta!) - BigInt(snap(b).delta!)));
  const mean = deltas.length
    ? String(
        deltas.reduce((sum, k) => sum + BigInt(snap(k).delta!), 0n) /
          BigInt(deltas.length),
      )
    : null;
  const ytd = data.months[shift(last.slice(0, 4) + "-01", -1)]?.final;
  const flow = data.months[last].flow;
  return (
    <>
      <section className="metrics">
        <div className="between">
          <h2>Rekam jejak</h2>
          <small>
            Seluruh saldo tersimpan hingga {date(last)}
            {last !== until && " · Saldo sementara tidak masuk statistik"}
          </small>
        </div>
        <div className="facts">
          {[
            ["Puncak · " + date(peak, true), rp(snap(peak).net)],
            [
              "Sejak " + date(keys[0], true),
              <Change a={now.net} b={snap(keys[0]).net} />,
            ],
            [
              "Sejak awal " + last.slice(0, 4),
              <Change a={now.net} b={ytd?.net} />,
            ],
            ["Rata-rata perubahan bulanan", rp(mean)],
            ...[deltas.at(-1), deltas[0]].map((k, i) => [
              (i ? "Perubahan terendah" : "Perubahan tertinggi") +
                (k ? " · " + date(k, true) : ""),
              k ? rp(snap(k).delta) : "—",
            ]),
          ].map(([label, value], i) => (
            <div key={i}>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <small>
          Statistik bulanan memakai pasangan bulan berurutan. Tanda — berarti
          pembanding belum tersedia.
        </small>
      </section>
      <div className="layout insightColumns">
        <section>
          <h2>Perubahan {date(last)}</h2>
          <Explain now={now} base={base} />
          {data.settings.showFlow === "yes" &&
            flow != null &&
            now.delta != null && (
              <p>
                Setelah dikurangi dana baru {rp(flow)}, perubahan tersisa{" "}
                {rp(String(BigInt(now.delta) - BigInt(flow)))}. Nilai ini dapat
                mencakup penarikan dan perubahan kurs.
              </p>
            )}
        </section>
        <section>
          <h2>Perjalanan pos</h2>
          <p>Pilih pos untuk melihat grafik dan saldo bulanannya.</p>
          {choices}
        </section>
      </div>
      {id && <Journey id={id} data={data} close={() => pick("")} />}
    </>
  );
}
export function Detail({
  m,
  data,
  back,
  choose,
  open,
  edit,
  run,
  saved,
}: {
  m: string;
  data: Data;
  back: () => void;
  choose: (k: string) => void;
  open: (k: string) => void;
  edit: () => void;
  run: Run;
  saved: boolean;
}) {
  const [id, pick] = useState(""),
    [error, fail] = useState("");
  const item = data.months[m],
    s = item.final ?? item.draft,
    base = data.months[shift(m, -1)]?.final;
  const periods = Object.keys(data.months).sort(),
    index = periods.indexOf(m);
  async function action(a: string, b: object) {
    try {
      await run(a, { m, ...b });
      if (a === "deleteMonth") back();
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <>
      <div className="between heading">
        <button onClick={back}>← Riwayat</button>
        <div className="line">
          {[index - 1, index + 1].map(
            (i) =>
              periods[i] && (
                <button key={i} onClick={() => choose(periods[i])}>
                  {date(periods[i], true)}
                </button>
              ),
          )}
        </div>
      </div>
      <div className="between heading">
        <h1>{date(m)}</h1>
        <div className="line">
          <span className="tag">{status(item)}</span>
          <button onClick={() => open(m)}>
            {item.draft
              ? item.final
                ? "Lanjutkan koreksi"
                : "Lanjutkan isian"
              : item.final
                ? "Buka bulan"
                : "Isi bulan"}
          </button>
          {item.final && !item.draft && (
            <button className="primary" onClick={edit}>
              Edit bulan
            </button>
          )}
        </div>
      </div>
      {saved && (
        <p role="status">
          Perubahan {date(m)} tersimpan. Versi sebelumnya tetap tersedia.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <section className="reportDetails detailPage">
        {s && (
          <>
            <div className="reportSummary">
              {[
                ["Aset", s.assets],
                ["Kewajiban", s.debts],
                ["Kekayaan bersih", s.net],
              ].map(([label, value]) => (
                <div key={label}>
                  <small>{label}</small>
                  <strong>
                    {s.rows.some((r) => r.value != null) ? rp(value) : "—"}
                  </strong>
                </div>
              ))}
            </div>
            <p>
              {item.final
                ? "Versi " + s.n + " · " + time(s.saved)
                : "Saldo sementara"}{" "}
              · Selisih {rp(s.delta)} · {pct(s.rate)}
            </p>
            {item.final && item.draft && (
              <p>
                Angka yang ditampilkan berasal dari versi tersimpan. Ada koreksi
                yang belum selesai.
              </p>
            )}
            <div className="scroll">
              <table className="detailLedger">
                <thead>
                  <tr>
                    <th>Pos dalam rupiah</th>
                    <th>{date(shift(m, -1), true)}</th>
                    <th>{date(m, true)}</th>
                    <th>Perubahan</th>
                  </tr>
                </thead>
                <tbody>
                  {s.rows.map((r) => {
                    const old = base?.rows.find((x) => x.id === r.id)?.value;
                    return (
                      <tr key={r.id}>
                        <th>
                          <button className="link" onClick={() => pick(r.id)}>
                            {r.alias}
                          </button>
                          <small>{r.kind === "K" ? "Kewajiban" : "Aset"}</small>
                        </th>
                        <td data-label={date(shift(m, -1), true)}>
                          {num(old)}
                        </td>
                        <td data-label={date(m, true)}>
                          <b>
                            {r.skip
                              ? "Tidak berlaku · " + r.skip
                              : r.value == null
                                ? "Belum diisi"
                                : num(r.value)}
                          </b>
                          <small>{dollars(r)}</small>
                        </td>
                        <td data-label="Perubahan">
                          <Change a={r.value} b={old} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {item.final && <Explain now={s} base={base} />}
          </>
        )}
        {item.note && (
          <>
            <h3>Catatan bulan</h3>
            <p className="note">{item.note}</p>
          </>
        )}
        {item.flow != null && <p>Dana masuk {rp(item.flow)}</p>}
      </section>
      {item.versions.length > 0 && (
        <section>
          <h2>Riwayat perubahan</h2>
          {item.versions
            .slice()
            .reverse()
            .map((v) => (
              <details key={v.id}>
                <summary>
                  Versi {v.n} · {time(v.saved)} ·{" "}
                  {v.reason || "Pencatatan awal"}
                </summary>
                {v.rows.map((r) => (
                  <div key={r.id} className="between ruled">
                    {r.alias}
                    <b>
                      {r.skip || rp(r.value)}
                      <small>{dollars(r)}</small>
                    </b>
                  </div>
                ))}
                {v.note === undefined ? (
                  <small>
                    Versi lama tanpa riwayat catatan dan dana masuk.
                  </small>
                ) : (
                  <>
                    <p className="note">{v.note || "Tanpa catatan"}</p>
                    {v.flow != null && <p>Dana masuk {rp(v.flow)}</p>}
                  </>
                )}
                {v.id !== item.final?.id && !item.draft && (
                  <button
                    onClick={() =>
                      confirm(
                        v.note === undefined
                          ? "Pulihkan saldo saja? Versi lama ini tidak menyimpan catatan atau dana masuk."
                          : "Pulihkan saldo, dana masuk, dan catatan sebagai versi baru?",
                      ) && action("recoverVersion", { id: v.id })
                    }
                  >
                    Pulihkan versi {v.n}
                  </button>
                )}
              </details>
            ))}
        </section>
      )}
      <button
        className="delete"
        onClick={() =>
          confirm(
            "Hapus " +
              date(m) +
              " beserta semua versi dan catatan dari data aktif? Cadangan sebelumnya tetap ada.",
          ) && action("deleteMonth", { confirm: m })
        }
      >
        Hapus bulan
      </button>
      {id && <Journey id={id} data={data} close={() => pick("")} />}
    </>
  );
}
