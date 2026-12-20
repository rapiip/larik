import { useEffect, useState, useRef, type MutableRefObject } from "react";
import {
  type Row,
  type State,
  type Run,
  digits,
  invalid,
  num,
  Conflict,
} from "./model";

// One queue per mounted period. Keep invalid edits visible, persisting the last
// acknowledged value for those rows while saving valid neighbours and notes.
export function useDraft(
  m: string,
  initial: Row[],
  initialNote: string,
  initialFlow: string,
  initialConfirmation: boolean,
  readonly: boolean,
  run: Run,
  guard: MutableRefObject<() => Promise<boolean>>,
) {
  const [rows, setRows] = useState<Row[]>(() =>
      initial.map((r) => ({
        ...r,
        value: r.value && !readonly ? num(r.value) : r.value,
      })),
    ),
    [flow, setFlow] = useState(initialFlow),
    [note, setNote] = useState(initialNote),
    [confirmed, confirmDebt] = useState(initialConfirmation);
  const [msg, message] = useState(""),
    [error, fail] = useState(""),
    [conflict, compare] = useState<State>();
  const dirty = useRef({ note: false, rows: false }),
    pending = useRef<Promise<boolean> | null>(null),
    timer = useRef(0);
  const latest = useRef({ rows, note, confirmed, flow });
  const undoRows = useRef<Row[][]>([]);
  const acknowledged = useRef(initial);
  const bad = rows.find((r) => invalid(r.value ?? ""));
  const missing = rows.find((r) => !r.value && !r.skip);
  const done = rows.filter(
    (r) => r.skip || (r.value && !invalid(r.value)),
  ).length;
  const hasDebt = rows.some((r) => r.kind === "K");
  const sum = (kind: string) =>
    rows.reduce(
      (s, r) =>
        s +
        (r.kind === kind && r.value && !invalid(r.value)
          ? BigInt(digits(r.value))
          : 0n),
      0n,
    );
  const a = sum("A"),
    k = sum("K");
  const focus = (id?: string) =>
    document.getElementById(id ?? "noDebt")?.focus();
  async function flush(): Promise<boolean> {
    clearTimeout(timer.current);
    if (pending.current) {
      if (!(await pending.current)) return false;
      return flush();
    }
    const f = dirty.current,
      l = latest.current;
    const valid = !l.rows.some(
      (r) => invalid(r.value ?? "") || (!!r.usdText && !r.value),
    );
    if (invalid(l.flow)) {
      fail("Periksa nominal dana masuk.");
      return false;
    }
    if (!f.note && !f.rows) return valid;
    const safeRows = l.rows.map((r) =>
      invalid(r.value ?? "")
        ? acknowledged.current.find((x) => x.id === r.id)!
        : r,
    );
    if (
      !valid &&
      !f.note &&
      safeRows.every((r) => {
        const old = acknowledged.current.find((x) => x.id === r.id);
        return (
          old &&
          old.value === (r.value ? digits(r.value) : null) &&
          old.cents === r.cents &&
          old.fx === r.fx &&
          old.skip === r.skip
        );
      }) &&
      l.confirmed === initialConfirmation
    )
      return false;
    const payload = {
      m,
      op: crypto.randomUUID(),
      ...(f.note ? { note: l.note, flow: digits(l.flow) } : {}),
      ...(f.rows
        ? {
            rows: Object.fromEntries(
              safeRows.map((r) => [
                r.id,
                { ...r, value: r.value ? digits(r.value) : null },
              ]),
            ),
            confirmed: l.confirmed,
          }
        : {}),
    };
    dirty.current = { note: false, rows: f.rows && !valid };
    message("Menyimpan…");
    pending.current = run("save", payload)
      .then((result) => {
        acknowledged.current =
          result.data.months[m]?.draft?.rows ?? acknowledged.current;
        message(
          dirty.current.rows || dirty.current.note ? "Belum tersimpan" : "",
        );
        fail("");
        return true;
      })
      .catch((e) => {
        dirty.current.note ||= f.note;
        dirty.current.rows ||= f.rows;
        message("Gagal menyimpan");
        fail(e.message);
        if (e instanceof Conflict) compare(e.latest);
        return false;
      })
      .finally(() => (pending.current = null));
    const ok = await pending.current;
    if (
      ok &&
      (valid || latest.current !== l) &&
      (dirty.current.rows || dirty.current.note)
    )
      return flush();
    return ok && valid;
  }
  function change(next: Partial<typeof latest.current>, record = true) {
    if (record && next.rows) {
      undoRows.current.push(latest.current.rows);
      if (undoRows.current.length > 100) undoRows.current.shift();
    }
    latest.current = { ...latest.current, ...next };
    if (next.flow !== undefined) {
      dirty.current.note = true;
      setFlow(next.flow);
    } else if (next.note !== undefined) {
      dirty.current.note = true;
      setNote(next.note);
    } else {
      dirty.current.rows = true;
      setRows(latest.current.rows);
      confirmDebt(latest.current.confirmed);
    }
    message("Belum tersimpan");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 600);
  }
  function undo() {
    const prev = undoRows.current.pop();
    if (prev) change({ rows: prev }, false);
  }
  function patch(id: string, part: Partial<Row>) {
    change({ rows: rows.map((r) => (r.id === id ? { ...r, ...part } : r)) });
  }
  useEffect(() => {
    guard.current = flush;
    function warn(e: BeforeUnloadEvent) {
      if (
        document.body.childElementCount &&
        (pending.current || dirty.current.rows || dirty.current.note)
      )
        e.preventDefault();
    }
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey &&
        e.key.toLowerCase() === "z" &&
        (e.target as Element)?.closest(".sheet")
      ) {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!readonly && latest.current.rows.length) dirty.current.rows = true;
        void flush();
      }
    }
    window.addEventListener("beforeunload", warn);
    window.addEventListener("keydown", key);
    if (!readonly && missing)
      document.getElementById(missing.id)?.focus({ preventScroll: true });
    return () => {
      guard.current = async () => true;
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("keydown", key);
      clearTimeout(timer.current);
    };
  }, []);
  return {
    rows,
    flow,
    undo,
    setRows,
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
  };
}
