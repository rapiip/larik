import { hosted } from "./model";
import { useEffect, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import {
  api,
  date,
  name,
  rp,
  pct,
  fileData,
  kinds,
  type Row,
  type Totals,
  type Kind,
  type State,
  type Run,
} from "./model";
type Metric = "assets" | "debts" | "net" | "delta" | "rate";
type Book = {
  sources: Record<string, { alias: string; kind: Kind; year: string }>;
  items: Record<
    string,
    {
      note: string;
      ongoing: boolean;
      controls: Partial<Record<Metric, string | null>>;
    }
  >;
  fingerprint: string;
};
type Report = Record<
  string,
  {
    issues: string[];
    ready: boolean;
    rows: Row[];
    total: Totals;
    diff: Book["items"][string]["controls"];
    collision: boolean;
    write: boolean;
    addnote: boolean;
    skip: boolean;
  }
>;
type NewPos = Record<string, { alias: string; start: string; end: string }>;
type MapText = Record<string, string>;
const metrics = {
  assets: "Aset",
  debts: "Kewajiban",
  net: "Bersih",
  delta: "Perubahan",
  rate: "Persentase",
};
export function Import({
  state,
  run,
  expected,
}: {
  state: State;
  run: Run;
  expected: string;
}) {
  const [book, load] = useState<Book>(),
    [mapping, map] = useState<MapText>({}),
    [added, add] = useState<NewPos>({}),
    [report, show] = useState<Report>(),
    [selected, select] = useState<MapText>({}),
    [notes, choose] = useState<MapText>({}),
    [keep, retain] = useState<string[]>([]),
    [noDebt, confirm] = useState(false);
  const [error, fail] = useState(""),
    [message, set] = useState(""),
    [busy, wait] = useState(false);
  useEffect(
    () => () => {
      void api("discard").catch(() => {});
    },
    [],
  );
  const targets = state.data.positions;
  const body = {
    mapping,
    new: added,
    fingerprint: book?.fingerprint,
    rev: state.rev,
    keep,
    noDebt,
    notes,
  };
  function read(file?: File) {
    void attempt(async () => {
      const { book, seen } = await api<{
        book: Book;
        seen: boolean;
      }>(file ? "inspect" : "source", {
        ...(file
          ? { file: await fileData(file, 5) }
          : { stage: true, expected }),
        rev: state.rev,
      });
      set(
        seen
          ? "Berkas pernah diimpor. Pasangkan ke pos lama untuk membandingkan."
          : "",
      );
      const latestYear = Object.values(book.sources)
        .map((s) => s.year)
        .sort()
        .at(-1);
      const defaults: MapText = {},
        fresh: NewPos = {};
      for (const [key, s] of Object.entries(book.sources)) {
        const matches = targets.filter(
          (p) =>
            p.kind === s.kind &&
            p.start <= s.year + "-12" &&
            (!p.end || p.end >= s.year + "-01") &&
            Object.values(p.labels).includes(s.alias),
        );
        defaults[key] = matches.length === 1 ? matches[0].id : key;
        fresh[key] = {
          alias: s.alias,
          start: s.year + "-01",
          end: !targets.length && s.year === latestYear ? "" : s.year + "-12",
        };
      }
      load(book);
      map(defaults);
      add(fresh);
      select({});
      choose({});
      retain([]);
      confirm(false);
    });
  }
  useEffect(() => {
    if (expected) read();
  }, [expected]);
  const count = Object.values(selected).filter(Boolean).length;
  function updateSelection(next: MapText) {
    void attempt(async () => {
      const { report: fresh } = await api<{ report: Report }>("preview", {
        ...body,
        selected: next,
      });
      for (const [m, r] of Object.entries(fresh)) {
        if (next[m] === "final" && !r.ready) next[m] = "";
      }
      select(next);
      show(fresh);
    });
  }
  async function attempt(fn: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail((e as Error).message);
      window.scrollTo(0, 0);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h1>Impor Excel</h1>
      <p>
        {!book
          ? "1. Pilih berkas"
          : !report
            ? "2. Pasangkan pos"
            : "3. Periksa dan simpan"}
      </p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!book ? (
        <section>
          <h2>
            <FileSpreadsheet />
            Buka arsip lokal
          </h2>
          <p>
            Pilih satu lembar XLSX dengan blok tahunan. Maksimal 5 MB. Berkas
            asli tetap utuh.
          </p>
          {state.linked && (
            <button disabled={busy} onClick={() => read()}>
              Buka Excel yang terhubung
            </button>
          )}
          <input
            type="file"
            aria-label="Workbook"
            accept=".xlsx"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) read(file);
            }}
          />
        </section>
      ) : !report ? (
        <section>
          <h2>Pos sumber dan tujuan</h2>
          <p>
            Periksa setiap pasangan. Untuk meneruskan pos lintas tahun, pilih
            pos yang sama dan perluas masa aktifnya. Kosongkan akhir untuk pos
            yang masih digunakan.
          </p>
          {Object.entries(book.sources).map(([key, s], i, all) => (
            <div key={key} className="ruled">
              <label>
                {key} · {kinds[s.kind]} · {s.alias}
                <select
                  value={mapping[key]}
                  onChange={(e) => map({ ...mapping, [key]: e.target.value })}
                >
                  <option value={key}>Buat pos baru</option>
                  {targets
                    .filter((p) => p.kind === s.kind)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {name(p, s.year + "-12")} · {p.start} –{" "}
                        {p.end || "aktif"} · {p.id.slice(0, 6)}
                      </option>
                    ))}
                  {all
                    .slice(0, i)
                    .filter(
                      ([id, a]) => a.kind === s.kind && mapping[id] === id,
                    )
                    .map(([id]) => (
                      <option key={id} value={id}>
                        Gabung dengan {id} · {added[id].alias}
                      </option>
                    ))}
                </select>
              </label>
              {mapping[key] === key && (
                <div className="pair">
                  {(["alias", "start", "end"] as const).map((f, j) => (
                    <label key={f}>
                      {["Alias", "Mulai", "Akhir"][j]}
                      <input
                        type={j ? "month" : "text"}
                        value={added[key][f]}
                        onChange={(e) =>
                          add({
                            ...added,
                            [key]: { ...added[key], [f]: e.target.value },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
          {Object.entries(book.items)
            .filter(([, v]) => v.note.trim() === "-")
            .map(([m]) => (
              <label className="line" key={m}>
                <input
                  type="checkbox"
                  checked={keep.includes(m)}
                  onChange={(e) =>
                    retain(
                      e.target.checked
                        ? [...keep, m]
                        : keep.filter((k) => k !== m),
                    )
                  }
                />
                Simpan tanda strip sebagai catatan {date(m)}
              </label>
            ))}
          <label className="line">
            <input
              type="checkbox"
              checked={noDebt}
              onChange={(e) => confirm(e.target.checked)}
            />
            Konfirmasi tidak ada kewajiban untuk bulan tanpa pos kewajiban
          </label>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              attempt(async () => {
                show((await api<{ report: Report }>("preview", body)).report);
                select({});
                window.scrollTo(0, 0);
              })
            }
          >
            Periksa pemetaan
          </button>
        </section>
      ) : (
        <>
          <p>
            {Object.keys(report).length} periode ·{" "}
            {Object.values(report).filter((r) => r.ready).length} siap final ·{" "}
            {
              Object.values(report).filter(
                (r) => r.write && !r.ready && !r.issues.length,
              ).length
            }{" "}
            draf · {Object.values(report).filter((r) => r.addnote).length}{" "}
            catatan ·{" "}
            {Object.values(report).filter((r) => r.issues.length).length}{" "}
            konflik
          </p>
          <div className="line">
            <button
              disabled={busy}
              onClick={() =>
                updateSelection(
                  Object.fromEntries(
                    Object.entries(report)
                      .filter(
                        ([, r]) => !r.issues.length && !r.skip && !r.collision,
                      )
                      .map(([k]) => [k, "draft"]),
                  ),
                )
              }
            >
              Pilih semua sebagai draf atau catatan
            </button>
            <button disabled={busy} onClick={() => updateSelection({})}>
              Kosongkan pilihan
            </button>
          </div>
          {Object.entries(report).map(([m, r]) => {
            const src = book.items[m],
              existing = state.data.months[m],
              old = existing?.final ?? existing?.draft;
            return (
              <section key={m}>
                <div className="between">
                  <h2>{date(m)}</h2>
                  {r.issues.length ? (
                    <span role="alert">{r.issues.join(", ")}</span>
                  ) : r.skip ? (
                    "Sama atau kosong · Dilewati"
                  ) : (
                    <select
                      aria-label={m}
                      disabled={busy}
                      value={selected[m] || ""}
                      onChange={(e) =>
                        updateSelection({ ...selected, [m]: e.target.value })
                      }
                    >
                      <option value="">Lewati</option>
                      <option value="draft">
                        {r.write
                          ? old
                            ? "Draf koreksi"
                            : "Draf"
                          : "Catatan saja"}
                      </option>
                      {r.ready && <option value="final">Final</option>}
                    </select>
                  )}
                </div>
                {r.write && !r.ready && (
                  <small>
                    Hanya draf. Periksa kelengkapan, pembanding, dan kontrol
                    sebelum finalisasi.
                  </small>
                )}
                {src.ongoing && (
                  <small>Header berketerangan · hanya draf</small>
                )}
                {r.rows.length > 0 && (
                  <details>
                    <summary>
                      Periksa nilai · {rp(r.total.net)}{" "}
                      {!r.total.complete && " (parsial)"}
                    </summary>
                    {r.rows.map((x) => (
                      <p key={x.id}>
                        {x.alias} · {rp(x.value)}{" "}
                        {old &&
                          " / lokal " +
                            rp(old.rows.find((y) => y.id === x.id)?.value)}
                      </p>
                    ))}
                    <div className="scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Kontrol</th>
                            <th>Excel</th>
                            <th>Aplikasi</th>
                            <th>Selisih</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(Object.keys(metrics) as Metric[]).map((k) => {
                            const fmt =
                              k === "rate"
                                ? pct
                                : (x?: string | null) =>
                                    x?.includes(".") ? x : rp(x);
                            return (
                              <tr key={k}>
                                <th>{metrics[k]}</th>
                                <td>{fmt(src.controls[k])}</td>
                                <td>{fmt(r.total[k])}</td>
                                <td>
                                  {r.diff[k] == null
                                    ? "Belum bisa dicocokkan"
                                    : k === "rate"
                                      ? pct(r.diff[k])
                                      : r.diff[k]?.includes(".")
                                        ? r.diff[k]
                                        : rp(r.diff[k])}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {m.endsWith("01") && (
                      <small>
                        Perubahan Januari dihitung lintas tahun bila Desember
                        final.
                      </small>
                    )}
                  </details>
                )}
                {src.note && <p className="note">{src.note}</p>}
                {r.collision && (
                  <label>
                    Catatan lokal · {existing.note}
                    <select
                      value={notes[m] || ""}
                      onChange={(e) =>
                        choose({ ...notes, [m]: e.target.value })
                      }
                    >
                      <option value="">Pilih catatan</option>
                      <option value="old">Pertahankan lokal</option>
                      <option value="new">Gunakan Excel</option>
                      <option value="both">Gabungkan</option>
                    </select>
                  </label>
                )}
              </section>
            );
          })}
          <button onClick={() => show(undefined)}>Ubah pemetaan</button>{" "}
          <button
            className="primary"
            disabled={!count || busy}
            onClick={() =>
              window.confirm(
                "Setujui pemetaan dan simpan periode terpilih setelah pencadangan?",
              ) &&
              attempt(async () => {
                await run("apply", { ...body, selected });
                load(undefined);
                show(undefined);
                set(
                  "Impor selesai · " +
                    count +
                    " periode dipilih. Periksa Riwayat.",
                );
                window.scrollTo(0, 0);
              })
            }
          >
            Simpan {count} periode
          </button>
        </>
      )}
      {book && (
        <button
          disabled={busy}
          onClick={() => {
            load(undefined);
            show(undefined);
            set("");
            fail("");
            void api("discard");
          }}
        >
          Batal
        </button>
      )}
      {busy && (
        <p role="status">
          {hosted ? "Memproses di server…" : "Memproses di perangkat ini…"}
        </p>
      )}
    </>
  );
}
