import { useRef, useEffect, useState, type MutableRefObject } from "react";
import {
  type Data,
  type Row,
  sheetKeys,
  pastedAmounts,
  fixed,
  converted,
  units,
  date,
  digits,
  invalid,
  kinds,
  num,
  rp,
  type Run,
  type Snap,
} from "./model";

export function MonthEdit({
  month,
  snap,
  run,
  guard,
  close,
  matrix,
  showFlow,
}: {
  month: string;
  snap: Snap;
  run: Run;
  guard: MutableRefObject<() => Promise<boolean>>;
  showFlow: boolean;
  matrix?: { keys: string[]; data: Data };
  close: (saved: boolean) => void;
}) {
  const [values, set] = useState<Record<string, string>>({}),
    [note, setNote] = useState(snap.note ?? ""),
    [flow, setFlow] = useState(snap.flow == null ? "" : num(snap.flow)),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const history = useRef<Record<string, string>[]>([]);
  const remember = (next: Record<string, string>) => {
    history.current.push(values);
    if (history.current.length > 100) history.current.shift();
    set(next);
    fail("");
  };
  const undo = () => {
    const prev = history.current.pop();
    if (prev) set(prev);
  };
  const changes: Record<string, string | { cents: string; fx: string }> = {};
  let net = BigInt(snap.net),
    bad = false;
  function field(row: Row) {
    const id = row.id,
      usd = row.currency === "USD",
      raw = values[id] ?? (usd ? fixed(row.cents, 2) : num(row.value)),
      rate = values[id + "-fx"] ?? fixed(row.fx, 4);
    const cents = units(raw, 2),
      fx = units(rate, 4);
    const amount = usd
      ? converted(cents, fx)
      : !raw || invalid(raw)
        ? ""
        : BigInt(digits(raw)).toString();
    return { id, usd, raw, rate, cents, fx, amount };
  }
  for (const row of snap.rows) {
    if (row.value === null) continue;
    const { id, usd, cents, fx, amount } = field(row);
    if (!amount) {
      bad = true;
      continue;
    }
    if (usd ? cents !== row.cents || fx !== row.fx : amount !== row.value) {
      changes[id] = usd ? { cents, fx } : amount;
      net +=
        (BigInt(amount) - BigInt(row.value)) * (row.kind === "A" ? 1n : -1n);
    }
  }
  const count = Object.keys(changes).length,
    dirty =
      bad ||
      count > 0 ||
      note !== (snap.note ?? "") ||
      digits(flow) !== (snap.flow ?? "");
  bad ||= invalid(flow);
  useEffect(() => {
    guard.current = async () =>
      !busy && (!dirty || confirm("Buang perubahan yang belum disimpan?"));
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    if (dirty) window.addEventListener("beforeunload", leave);
    return () => {
      guard.current = async () => true;
      window.removeEventListener("beforeunload", leave);
    };
  }, [dirty, busy, guard]);
  async function save() {
    if (bad || !dirty || busy) return;
    wait(true);
    try {
      await run("revise", {
        m: month,
        id: snap.id,
        changes,
        note,
        flow: digits(flow),
      });
      close(true);
    } catch (e) {
      fail((e as Error).message);
      wait(false);
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!e.ctrlKey || busy) return;
      if (
        e.key.toLowerCase() === "z" &&
        (e.target as Element)?.closest("table")
      ) {
        e.preventDefault();
        undo();
      }
      if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function input(row: Row) {
    if (row.value === null) return row.skip || "Tidak berlaku";
    const { id, usd, raw, rate, amount } = field(row);
    return (
      <div className="editable">
        <input
          aria-label={"Nilai baru " + row.alias}
          inputMode={usd ? "decimal" : "numeric"}
          disabled={busy}
          value={raw}
          aria-invalid={!amount}
          onFocus={(e) => e.target.select()}
          onChange={(e) => remember({ ...values, [id]: e.target.value })}
          onBlur={() => {
            if (amount && !usd) set((v) => ({ ...v, [id]: num(amount) }));
          }}
          onKeyDown={(e) => sheetKeys(e, ".editable input")}
          onPaste={(e) => {
            const parts = pastedAmounts(e.clipboardData.getData("text"));
            if (parts === null) return;
            e.preventDefault();
            const start = snap.rows.indexOf(row),
              targets = snap.rows.slice(start, start + parts.length);
            if (
              !parts.length ||
              parts.length !== targets.length ||
              targets.some((t) => t.currency === "USD" || t.skip)
            ) {
              fail("Periksa jumlah dan format nominal rupiah yang ditempel.");
              return;
            }
            remember({
              ...values,
              ...Object.fromEntries(targets.map((t, i) => [t.id, parts[i]])),
            });
          }}
        />
        {usd && (
          <>
            <label>
              Kurs USD/IDR
              <input
                aria-label={"Kurs baru " + row.alias}
                value={rate}
                disabled={busy}
                onChange={(e) =>
                  remember({ ...values, [id + "-fx"]: e.target.value })
                }
                onKeyDown={(e) => sheetKeys(e, ".editable input")}
              />
            </label>
            {amount && <small>{rp(amount)}</small>}
          </>
        )}
        {!amount && (
          <small role="alert">
            Periksa nominal{usd ? " USD dan kurs" : ""}. Gunakan 0 untuk saldo
            nol.
          </small>
        )}
      </div>
    );
  }
  useEffect(() => {
    if (!matrix) return;
    const holder = document.querySelector<HTMLElement>(".monthEdit .scroll");
    const cell = holder?.querySelector<HTMLElement>(".activeColumn");
    if (!holder || !cell) return;
    const align = () => {
      const first = holder.querySelector("th")?.clientWidth ?? 0;
      holder.scrollLeft =
        cell.offsetLeft -
        first -
        Math.max(0, (holder.clientWidth - first - cell.offsetWidth) / 2);
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(holder);
    return () => observer.disconnect();
  }, []);
  const columns = matrix?.keys ?? [];
  return (
    <section className="monthEdit">
      <h2>Edit bulan · {date(month)}</h2>
      <p>
        Versi {snap.n} tetap tersedia. Simpan semua perubahan bulan ini
        sekaligus.
      </p>
      <div className="scroll">
        <table className={matrix ? "matrixEdit" : ""}>
          <thead>
            <tr>
              <th>Pos</th>
              {matrix ? (
                columns.map((k) => (
                  <th className={k === month ? "currentHeading" : ""} key={k}>
                    {date(k, true)}
                  </th>
                ))
              ) : (
                <>
                  <th>Sebelumnya</th>
                  <th>Nilai baru</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {snap.rows.map((row) => (
              <tr className={changes[row.id] ? "highlight" : ""} key={row.id}>
                <th scope="row">
                  <small>
                    {kinds[row.kind]} · {row.currency}
                  </small>
                  {row.alias}
                </th>
                {matrix ? (
                  columns.map((k) => {
                    const item = matrix.data.months[k];
                    return (
                      <td key={k} className={k === month ? "activeColumn" : ""}>
                        {k === month ? (
                          <>
                            <small>Sebelumnya {num(row.value)}</small>
                            {input(row)}
                          </>
                        ) : (
                          num(
                            (item?.final ?? item?.draft)?.rows.find(
                              (r) => r.id === row.id,
                            )?.value,
                          )
                        )}
                      </td>
                    );
                  })
                ) : (
                  <>
                    <td>
                      {rp(row.value)}
                      {row.cents && <small>US$ {fixed(row.cents, 2)}</small>}
                    </td>
                    <td>{input(row)}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showFlow && (
        <label>
          Dana baru dari luar (Rp, opsional)
          <input
            disabled={busy}
            inputMode="numeric"
            value={flow}
            aria-invalid={invalid(flow)}
            onChange={(e) => setFlow(e.target.value)}
          />
          {invalid(flow) && <small>Periksa nominal dana masuk.</small>}
        </label>
      )}
      <label>
        Catatan bulan ini
        <textarea
          disabled={busy}
          maxLength={12000}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <div className="between">
        <div aria-live="polite">
          <small>Kekayaan bersih · {count} pos berubah</small>
          <b>
            {rp(snap.net)} → {bad ? "—" : rp(String(net))}
          </b>
        </div>
        <div className="line">
          <button disabled={busy || !history.current.length} onClick={undo}>
            Urungkan
          </button>
          <button
            disabled={busy}
            onClick={() => {
              if (!dirty || confirm("Buang perubahan yang belum disimpan?"))
                close(false);
            }}
          >
            Batal
          </button>
          <button
            className="primary"
            disabled={busy || bad || !dirty}
            onClick={save}
          >
            {busy ? "Menyimpan…" : "Simpan perubahan"}
          </button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
