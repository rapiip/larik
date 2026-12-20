import { hosted } from "./model";
import { useDraft } from "./useDraft";
import { useEffect, useState, type MutableRefObject } from "react";
import {
  ArrowRight,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Wallet,
  CreditCard,
  NotebookPen,
  MinusCircle,
  Save,
} from "lucide-react";
import {
  api,
  fixed,
  converted,
  units,
  dollars,
  sheetKeys,
  percentChange,
  pastedAmounts,
  date,
  time,
  name,
  active,
  num,
  rp,
  pct,
  shift,
  status,
  invalid,
  digits,
  kinds,
  type Data,
  type Row,
  type Run,
  type Snap,
} from "./model";
import { PositionForm, Modal, type Editor } from "./common";
type Props = {
  m: string;
  data: Data;
  go: (s: string, m?: string) => void;
  run: Run;
  guard: MutableRefObject<() => Promise<boolean>>;
};
const display = (r?: Row) =>
  r?.skip
    ? "Tidak berlaku · " + r.skip
    : rp(r?.value) + (r?.cents ? " · " + dollars(r) : "");
function Review({
  snap,
  base,
  back,
}: {
  snap: Snap;
  base?: Snap;
  back?: (id: string) => void;
}) {
  return (
    <>
      {snap.rows.map((r) => {
        const old = base?.rows.find((x) => x.id === r.id);
        return (
          <div className="between ruled" key={r.id}>
            <div>
              {back ? (
                <button className="link" onClick={() => back(r.id)}>
                  {r.alias}
                </button>
              ) : (
                r.alias
              )}
              <small>{old ? display(old) : "Pos baru"}</small>
            </div>
            <div className="right">
              <b>{display(r)}</b>
              {old?.value != null && r.value != null && (
                <small>
                  Δ {rp(String(BigInt(r.value) - BigInt(old.value)))}
                </small>
              )}
            </div>
          </div>
        );
      })}
      <p>
        Kekayaan bersih <b>{rp(snap.net)}</b> · {rp(snap.delta)} /{" "}
        {pct(snap.rate)}
      </p>
    </>
  );
}
export function Monthly({ m, data, go, run, guard }: Props) {
  const item = data.months[m],
    snap = item?.draft ?? item?.final,
    readonly = !!item?.final && !item.draft;
  const last = shift(m, -1),
    base = data.months[last]?.final;
  const from = Object.keys(data.months)
    .sort()
    .reverse()
    .find((k) => k < m && data.months[k].final);
  const prior = from ? data.months[from].final : undefined;
  const initial =
    snap?.rows ??
    data.positions
      .filter((p) => active(p, m))
      .map((p): Row => {
        const old = prior?.rows.find((r) => r.id === p.id);
        return {
          id: p.id,
          alias: name(p, m),
          kind: p.kind,
          currency: p.currency,
          usdText:
            p.currency === "USD" && old?.cents
              ? fixed(old.cents, 2)
              : undefined,
          cents: null,
          value: p.currency === "USD" ? null : (old?.value ?? null),
          skip: "",
          method: old?.value != null ? "salin" : "ketik",
        };
      });
  const copied = !snap && initial.some((r) => r.method === "salin");
  const [review, show] = useState<Snap>(),
    [editor, edit] = useState<Editor>();
  const {
    rows,
    setRows,
    undo,
    flow,
    note,
    confirmed,
    msg,
    error,
    fail,
    conflict,
    compare,
    dirty,
    latest,
    bad,
    missing,
    done,
    hasDebt,
    a,
    k,
    focus,
    flush,
    change,
    patch,
  } = useDraft(
    m,
    initial,
    item?.note ?? "",
    item?.flow ?? "",
    !!(snap ?? prior)?.confirmed,
    readonly,
    run,
    guard,
  );
  const [quote, showQuote] = useState("");
  const [attempt, retry] = useState(0);
  function usdRow(r: Row, usdText: string, fxText: string): Row {
    const cents = units(usdText, 2),
      fx = units(fxText, 4);
    const v = converted(cents, fx);
    return {
      ...r,
      usdText,
      fxText,
      cents: cents || null,
      fx: fx || null,
      value: v ? num(v) : usdText ? "?" : null,
    };
  }
  useEffect(() => {
    if (
      readonly ||
      !latest.current.rows.some(
        (r) => r.currency === "USD" && !r.fx && !r.skip,
      ) ||
      m > data.now
    )
      return;
    let active = true;
    showQuote("Mengambil kurs…");
    api<{ fx: string; date: string }>("rate", { m })
      .then((q) => {
        if (!active) return;
        showQuote("Kurs USD/IDR · Frankfurter · " + q.date + " · dapat diubah");
        latest.current.rows = latest.current.rows.map((r) =>
          r.currency === "USD" &&
          !r.fx &&
          !r.skip &&
          (r.fxText === undefined || r.fxText === "")
            ? usdRow(r, r.usdText ?? fixed(r.cents, 2), fixed(q.fx, 4))
            : r,
        );
        setRows(latest.current.rows);
        if (dirty.current.rows) void flush();
      })
      .catch((e) => {
        if (active) showQuote(e.message);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  async function saveDraft() {
    if (!snap && rows.length) dirty.current.rows = true;
    return flush();
  }
  function paste(e: React.ClipboardEvent<HTMLInputElement>, id: string) {
    const parts = pastedAmounts(e.clipboardData.getData("text"));
    if (parts === null) return;
    e.preventDefault();
    // The sheet groups assets before debts even if their creation order was interleaved.
    const visual = [
      ...rows.filter((r) => r.kind === "A"),
      ...rows.filter((r) => r.kind === "K"),
    ];
    const index = visual.findIndex((r) => r.id === id);
    const targets = visual.slice(index, index + parts.length);
    if (
      !parts.length ||
      targets.length !== parts.length ||
      targets.some((r) => r.skip || r.currency === "USD")
    ) {
      fail("Tempel satu nominal rupiah per pos tanpa baris kosong atau USD.");
      return;
    }
    const byId = new Map(targets.map((r, i) => [r.id, parts[i]]));
    change({
      rows: rows.map((r) =>
        byId.has(r.id) ? { ...r, value: byId.get(r.id)!, method: "ketik" } : r,
      ),
    });
  }
  async function act(action: string, b: object = {}) {
    if (!(await flush())) return;
    try {
      await run(action, { m, ...b });
      show(undefined);
    } catch (e) {
      fail((e as Error).message);
      show(undefined);
    }
  }
  const other = Object.keys(data.months)
    .reverse()
    .find((x) => x !== m && data.months[x].draft);
  const complete =
    !missing &&
    !bad &&
    rows.some((r) => r.kind === "A" && r.value) &&
    (hasDebt || confirmed);
  const local = conflict?.data.months[m];
  return (
    <>
      <div className="between heading">
        <div className="line period">
          <button
            aria-label="Bulan sebelumnya"
            disabled={m === "1000-01"}
            onClick={() => go("Isi bulan", last)}
          >
            <ChevronLeft />
          </button>
          <h1>
            {date(m)}
            <CalendarDays />
            <input
              aria-label="Periode"
              type="month"
              min="1000-01"
              max="2999-12"
              value={m}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid)
                  go("Isi bulan", e.target.value);
              }}
            />
          </h1>
          <button
            aria-label="Bulan berikutnya"
            disabled={m === "2999-12"}
            onClick={() => go("Isi bulan", shift(m, 1))}
          >
            <ChevronRight />
          </button>
          <span className="tag">{copied ? "Belum selesai" : status(item)}</span>
        </div>
        {other && (
          <button className="link" onClick={() => go("Isi bulan", other)}>
            Lanjutkan {date(other)}
          </button>
        )}
      </div>
      {copied && prior && (
        <p role="status">
          Saldo disalin dari {date(from!)}.{" "}
          {from !== last ? "Bulan sebelumnya belum tersedia. " : ""}Simpan
          sementara atau tinjau untuk menyelesaikan bulan.
        </p>
      )}
      {quote && (
        <p role="status">
          {quote}{" "}
          {quote !== "Mengambil kurs…" &&
            rows.some((r) => r.currency === "USD" && !r.fx && !r.skip) && (
              <button className="link" onClick={() => retry(attempt + 1)}>
                Ambil kurs lagi
              </button>
            )}
        </p>
      )}
      <button
        className="jump"
        onClick={() =>
          document
            .getElementById("summary")
            ?.scrollIntoView({
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            })
        }
      >
        Ringkasan · {done} dari {rows.length} pos ↓
      </button>
      <div className="layout">
        <div>
          <section className="sheet">
            {(["A", "K"] as const).map((kind) => {
              const group = rows.filter((r) => r.kind === kind);
              return (
                <div key={kind}>
                  <div className="between group">
                    <h2>
                      {kind === "A" ? <Wallet /> : <CreditCard />}
                      {kinds[kind]}
                    </h2>
                    {!readonly && (
                      <button
                        className="link"
                        onClick={async () => {
                          if (await flush()) edit({ kind });
                        }}
                      >
                        <Plus />
                        Tambah {kinds[kind].toLowerCase()}
                      </button>
                    )}
                  </div>
                  {group.length > 0 && (
                    <div className="ledger labels">
                      <span>Nama pos</span>
                      <span>{date(base ? last : (from ?? last), true)}</span>
                      <span>{date(m, true)}</span>
                      <span>{readonly ? "" : "Aksi"}</span>
                    </div>
                  )}
                  {group.map((r) => {
                    const original = (base ?? prior)?.rows.find(
                      (x) => x.id === r.id,
                    );
                    const old = original?.value;
                    const wrong = invalid(r.value ?? "");
                    return (
                      <div className="ledger" key={r.id}>
                        <b>
                          {r.alias}
                          {r.currency === "USD" && (
                            <small>{dollars(r) || "USD"}</small>
                          )}
                          {r.method === "salin" && <small>Disalin</small>}
                        </b>
                        <span className="prior">
                          <span className="mobile">
                            {date(base ? last : (from ?? last), true)} ·{" "}
                          </span>
                          {num(old)}
                        </span>
                        {readonly || r.skip ? (
                          <strong>{r.skip ? display(r) : rp(r.value)}</strong>
                        ) : (
                          <div>
                            {r.currency === "USD" ? (
                              <div className="usdFields">
                                <label>
                                  Saldo USD
                                  <input
                                    id={r.id}
                                    aria-label={"USD " + r.alias}
                                    inputMode="decimal"
                                    onKeyDown={(e) =>
                                      sheetKeys(
                                        e,
                                        ".money input,.usdFields input",
                                      )
                                    }
                                    value={r.usdText ?? fixed(r.cents, 2)}
                                    onChange={(e) =>
                                      patch(r.id, {
                                        ...usdRow(
                                          r,
                                          e.target.value,
                                          r.fxText ?? fixed(r.fx, 4),
                                        ),
                                        method: "ketik",
                                      })
                                    }
                                  />
                                </label>
                                <label>
                                  Kurs IDR
                                  <input
                                    aria-label={"Kurs " + r.alias}
                                    inputMode="decimal"
                                    onKeyDown={(e) =>
                                      sheetKeys(
                                        e,
                                        ".money input,.usdFields input",
                                      )
                                    }
                                    value={r.fxText ?? fixed(r.fx, 4)}
                                    onChange={(e) =>
                                      patch(
                                        r.id,
                                        usdRow(
                                          r,
                                          r.usdText ?? fixed(r.cents, 2),
                                          e.target.value,
                                        ),
                                      )
                                    }
                                  />
                                </label>
                                <small>
                                  {wrong
                                    ? "Periksa saldo USD dan kurs."
                                    : r.value
                                      ? "Rp" + r.value
                                      : "Gunakan koma untuk desimal"}
                                </small>
                              </div>
                            ) : (
                              <label className="money">
                                <span>Rp</span>
                                <input
                                  id={r.id}
                                  onPaste={(e) => paste(e, r.id)}
                                  autoComplete="off"
                                  inputMode="numeric"
                                  aria-label={r.alias}
                                  aria-invalid={wrong}
                                  placeholder="Belum diisi"
                                  value={r.value ?? ""}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) =>
                                    patch(r.id, {
                                      value: e.target.value || null,
                                      method: "ketik",
                                    })
                                  }
                                  onBlur={() => {
                                    if (r.value && !wrong) {
                                      latest.current.rows =
                                        latest.current.rows.map((x) =>
                                          x.id === r.id
                                            ? {
                                                ...x,
                                                value: num(digits(r.value!)),
                                              }
                                            : x,
                                        );
                                      setRows(latest.current.rows);
                                    }
                                  }}
                                  onKeyDown={(e) =>
                                    sheetKeys(
                                      e,
                                      ".money input,.usdFields input",
                                    )
                                  }
                                />
                              </label>
                            )}
                            {wrong && r.currency !== "USD" && (
                              <small role="alert">
                                Gunakan 0–9 atau 1.000, maksimal 18 digit.
                              </small>
                            )}
                          </div>
                        )}
                        <div className="actions">
                          {!readonly && (
                            <>
                              {!r.skip && (
                                <button
                                  className="link"
                                  disabled={old == null}
                                  onClick={() =>
                                    patch(r.id, {
                                      ...(r.currency === "USD"
                                        ? usdRow(
                                            r,
                                            fixed(original?.cents, 2),
                                            r.fxText ?? fixed(r.fx, 4),
                                          )
                                        : { value: num(old) }),
                                      method: "salin",
                                    })
                                  }
                                >
                                  Tetap sama
                                </button>
                              )}
                              <button
                                className="link"
                                title={
                                  r.skip
                                    ? "Isi kembali"
                                    : "Tidak berlaku bulan ini"
                                }
                                aria-label={
                                  (r.skip ? "Isi kembali " : "Tidak berlaku ") +
                                  r.alias
                                }
                                onClick={() => {
                                  if (r.skip) return patch(r.id, { skip: "" });
                                  const reason = prompt(
                                    "Tidak berlaku bulan ini. Tuliskan alasan singkat.",
                                  );
                                  if (
                                    reason?.trim() &&
                                    (!r.value ||
                                      confirm(
                                        "Ganti angka dengan pengecualian?",
                                      ))
                                  )
                                    patch(r.id, {
                                      value: null,
                                      cents: null,
                                      usdText: "",
                                      skip: reason.trim(),
                                      method: "ketik",
                                    });
                                }}
                              >
                                {r.skip ? "Isi kembali" : <MinusCircle />}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {!group.length && (
                    <div className="empty">
                      {kind === "A" ? (
                        <>
                          Tambahkan aset pertama untuk mulai mencatat.{" "}
                          <button className="link" onClick={() => go("Impor")}>
                            Impor Excel
                          </button>
                        </>
                      ) : (
                        <label className="line">
                          <input
                            id="noDebt"
                            type="checkbox"
                            disabled={readonly}
                            checked={confirmed}
                            onChange={(e) =>
                              change({ confirmed: e.target.checked })
                            }
                          />
                          Tidak ada kewajiban
                        </label>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
          <section>
            <h2>
              <NotebookPen />
              Catatan bulan ini
            </h2>
            {data.settings.showFlow === "yes" && (
              <label>
                Dana baru dari luar (Rp, opsional)
                <input
                  inputMode="numeric"
                  value={flow}
                  onChange={(e) => change({ flow: e.target.value })}
                  aria-invalid={invalid(flow)}
                />
              </label>
            )}
            <textarea
              id="note"
              spellCheck={false}
              autoComplete="off"
              maxLength={12000}
              aria-label="Catatan bulan ini"
              placeholder="Apa yang berubah bulan ini?"
              rows={3}
              value={note}
              onChange={(e) => change({ note: e.target.value })}
            />
            {item?.note && !snap && (
              <small>Catatan tersimpan. Saldo bulan ini belum dicatat.</small>
            )}
          </section>
          {item?.versions.map((v, i) => (
            <details key={v.id}>
              <summary>
                Versi {v.n} · {time(v.saved)} · {v.reason || "Pencatatan awal"}
              </summary>
              <Review snap={v} base={item.versions[i - 1] ?? base} />
            </details>
          ))}
        </div>
        <aside>
          <section id="summary" className="summary">
            <div className="hero">
              <div className="between">
                Kekayaan bersih {readonly ? "" : "sementara"}
              </div>
              <h1>
                {rows.some((r) => r.value != null) && !bad
                  ? rp(String(a - k))
                  : "—"}
              </h1>
              {!base ? (
                "Belum ada pembanding tersimpan bulan lalu."
              ) : !complete ? (
                "Lengkapi pos untuk melihat perubahan."
              ) : (
                <>
                  {rp(String(a - k - BigInt(base.net)))} ·{" "}
                  {percentChange(String(a - k), base.net)} dari{" "}
                  {date(base ? last : (from ?? last), true)}
                  {BigInt(base.net) <= 0 && (
                    <div>
                      {base.net === "0"
                        ? "Pembanding nol. Persentase tidak tersedia."
                        : "Pembanding negatif. Lihat selisih rupiah untuk arah perubahan."}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="pad">
              <div className="between">
                Total aset{" "}
                <b>
                  {rows.some((r) => r.kind === "A" && r.value) && !bad
                    ? rp(String(a))
                    : "—"}
                </b>
              </div>
              <div className="between">
                Total kewajiban{" "}
                <b>
                  {hasDebt
                    ? !bad &&
                      rows.some((r) => r.kind === "K" && (r.value || r.skip))
                      ? rp(String(k))
                      : "—"
                    : confirmed
                      ? "Rp0"
                      : "—"}
                </b>
              </div>
              <hr />
              <div className="between">
                Kelengkapan{" "}
                <b>
                  {done} dari {rows.length} pos
                </b>
              </div>
              <progress value={done} max={rows.length || 1} />
              {!complete && (
                <small>
                  {missing
                    ? "Isi 0 jika saldo memang nol."
                    : !hasDebt && !confirmed
                      ? "Konfirmasi kewajiban."
                      : "Isi minimal satu nilai aset yang sah."}
                </small>
              )}
              <p className="line" role="status">
                <CheckCheck />
                {bad
                  ? "Ada nilai tidak sah"
                  : msg ||
                    (copied
                      ? "Saldo salinan belum disimpan"
                      : snap || item?.updated
                        ? hosted
                          ? "Tersimpan di server"
                          : "Tersimpan di perangkat ini"
                        : "Belum ada perubahan")}
              </p>
              {!copied && !msg && (snap || item?.updated) && (
                <small>
                  {time(
                    [snap?.saved, item?.updated].filter(Boolean).sort().at(-1)!,
                  )}
                </small>
              )}
              {error && <p role="alert">{error}</p>}
              {!readonly && (
                <button className="link" onClick={undo}>
                  Urungkan perubahan
                </button>
              )}
              <button className="full" onClick={() => saveDraft()}>
                <Save />
                {error
                  ? "Coba lagi"
                  : readonly
                    ? "Simpan catatan"
                    : "Simpan sementara"}
              </button>
              {readonly ? (
                <button
                  className="primary full"
                  onClick={() => {
                    void act("correct", {
                      reason: "Perubahan melalui Isi bulan",
                    });
                  }}
                >
                  Mulai koreksi
                </button>
              ) : (
                <button
                  className="primary full"
                  onClick={async () => {
                    if (!complete) {
                      focus((bad ?? missing)?.id);
                      fail("Lengkapi pos dan konfirmasi kewajiban.");
                      return;
                    }
                    if (await saveDraft()) {
                      try {
                        const result = await run("status");
                        show(result.data.months[m].draft);
                      } catch (e) {
                        fail((e as Error).message);
                      }
                    }
                  }}
                >
                  Tinjau bulan <ArrowRight />
                </button>
              )}
              {item?.final && !readonly && (
                <button
                  className="full"
                  onClick={() =>
                    confirm("Buang draf koreksi?") && act("cancel")
                  }
                >
                  Batalkan koreksi
                </button>
              )}
            </div>
          </section>
        </aside>
      </div>
      {editor && (
        <PositionForm
          {...{ editor, m, run, count: data.positions.length }}
          close={() => edit(undefined)}
        />
      )}
      {review && (
        <Modal title={"Tinjau " + date(m)} close={() => show(undefined)}>
          <Review
            snap={review}
            base={item.final ?? base}
            back={(id) => {
              show(undefined);
              setTimeout(() => focus(id), 50);
            }}
          />
          <p className="note">{note}</p>
          {review.confirmed === 1 && <p>Tidak ada kewajiban</p>}
          {m > data.now ? (
            <p>Bulan belum berakhir.</p>
          ) : (
            <button
              className="primary full"
              onClick={() => {
                if (
                  m !== data.now ||
                  confirm("Bulan ini belum berakhir. Tetap selesaikan?")
                )
                  void act("final", { id: review.id, early: m === data.now });
              }}
            >
              Selesaikan bulan
            </button>
          )}
        </Modal>
      )}
      {conflict && (
        <Modal title="Versi lebih baru" close={() => compare(undefined)}>
          <p>Isian tab ini dibandingkan dengan versi tersimpan</p>
          {rows.map((r) => (
            <p key={r.id}>
              {r.alias} · {r.value || r.skip || "—"} /{" "}
              {display(
                (local?.draft ?? local?.final)?.rows.find((x) => x.id === r.id),
              )}
            </p>
          ))}
          <p>
            {note} / {local?.note}
          </p>
          <button
            onClick={() => {
              if (confirm("Buang isian lokal dan muat versi tersimpan?")) {
                dirty.current = { rows: false, note: false };
                location.reload();
              }
            }}
          >
            Muat versi tersimpan
          </button>
        </Modal>
      )}
    </>
  );
}
