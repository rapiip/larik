import { hosted } from "./model";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  X,
  Plus,
  Pencil,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";
import {
  api,
  date,
  kinds,
  name,
  active,
  type Pos,
  type Kind,
  type Data,
  type Run,
  type State,
} from "./model";
export function Brand() {
  return (
    <strong className="brand">
      <img src="/mark.svg" alt="" />
      Larik
    </strong>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="between">
        <h2>{title}</h2>
        <button aria-label="Tutup" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Unlock({
  setup,
  open,
}: {
  setup: boolean;
  open: (s: State) => void;
}) {
  const [visible, reveal] = useState("");
  const [reset, toggle] = useState(false);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="gate">
      <section>
        <Brand />
        <h1>Aset pribadi</h1>
        <span className="line">
          <ShieldCheck />{" "}
          {hosted
            ? "Server pribadi terenkripsi"
            : "Penyimpanan lokal terenkripsi"}
        </span>
      </section>
      <form
        autoComplete="off"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            password = f.get("password");
          if ((setup || reset) && password !== f.get("repeat"))
            return setError("Frasa sandi belum sama.");
          setBusy(true);
          try {
            open(
              await api(reset ? "resetPassword" : "unlock", {
                password,
                setup,
              }),
            );
          } catch (e) {
            setError(String((e as Error).message));
            setBusy(false);
          }
        }}
      >
        <KeyRound className="keyIcon" />
        <h1>
          {reset
            ? "Atur ulang sandi"
            : setup
              ? hosted
                ? "Buat kunci server"
                : "Buat kunci lokal"
              : "Buka kunci"}
        </h1>
        <p>
          {hosted
            ? setup
              ? "Gunakan minimal 12 karakter. Simpan sandi secara terpisah. Tidak ada reset sandi di server."
              : "Masukkan frasa sandi untuk membuka catatan di server pribadi."
            : reset
              ? "Memerlukan pemulihan Windows yang telah diaktifkan. Masukkan sandi baru. Aktifkan kembali pemulihan sesudah masuk."
              : setup
                ? "Gunakan minimal 6 karakter. Sandi lebih panjang lebih sulit ditebak. Simpan frasa sandi di tempat aman. Sesudah masuk, Anda dapat mengaktifkan pemulihan Windows di Pengaturan."
                : "Masukkan frasa sandi untuk membuka catatan di perangkat ini."}
        </p>
        {(setup || reset ? ["password", "repeat"] : ["password"]).map((k) => (
          <div key={k}>
            <label htmlFor={k}>
              {k === "password" ? "Frasa sandi" : "Ulangi frasa sandi"}
            </label>
            <span className="secret">
              <input
                id={k}
                name={k}
                autoFocus={k === "password"}
                required
                type={visible === k ? "text" : "password"}
                minLength={hosted && setup ? 12 : 6}
                maxLength={256}
                autoComplete="off"
              />
              <button
                type="button"
                aria-label={
                  (visible === k ? "Sembunyikan " : "Tampilkan ") +
                  (k === "password" ? "sandi" : "pengulangan sandi")
                }
                onClick={() => reveal(visible === k ? "" : k)}
              >
                {visible === k ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </div>
        ))}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary full">
          {busy
            ? "Memeriksa…"
            : reset
              ? "Gunakan sandi baru"
              : setup
                ? "Buat dan mulai"
                : "Buka kunci"}{" "}
          <ArrowRight />
        </button>
        {!setup && !hosted && (
          <button
            type="button"
            className="link"
            onClick={() => {
              reveal("");
              toggle(!reset);
              setError("");
            }}
          >
            {reset ? "Kembali" : "Lupa sandi?"}
          </button>
        )}
      </form>
    </div>
  );
}
export type Editor = { kind: Kind; p?: Pos };
export function PositionForm({
  editor,
  m,
  run,
  close,
  count,
}: {
  editor: Editor;
  m: string;
  run: Run;
  close: () => void;
  count: number;
}) {
  const { p, kind } = editor;
  const [error, setError] = useState("");
  return (
    <Modal
      title={(p ? "Ubah " : "Tambah ") + kinds[kind].toLowerCase()}
      close={close}
    >
      <form
        autoComplete="off"
        onSubmit={async (e) => {
          e.preventDefault();
          const b = Object.fromEntries(new FormData(e.currentTarget));
          try {
            await run("position", {
              ...b,
              rank: Number(b.rank),
              kind,
              id: p?.id,
            });
            close();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <label>
          Alias
          <input
            required
            autoFocus
            name="alias"
            maxLength={100}
            defaultValue={p ? name(p, m) : ""}
          />
        </label>
        {!p && (
          <label>
            Mata uang
            <select name="currency">
              <option value="IDR">IDR · Rupiah</option>
              <option value="USD">USD · Dolar AS</option>
            </select>
          </label>
        )}
        {p && (
          <label>
            Alias berlaku mulai
            <input name="since" type="month" required defaultValue={m} />
          </label>
        )}
        <div className="pair">
          <label>
            Mulai aktif
            <input
              type="month"
              required
              name="start"
              defaultValue={p?.start ?? m}
            />
          </label>
          <label>
            Bulan aktif terakhir
            <input name="end" type="month" defaultValue={p?.end ?? ""} />
          </label>
        </div>
        <small>
          Kosongkan akhir bila pos masih aktif. Untuk menonaktifkan, isi bulan
          terakhir pos digunakan.
        </small>
        <label>
          Urutan
          <input
            name="rank"
            required
            type="number"
            min="0"
            max="99999"
            defaultValue={p?.rank ?? count + 1}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary full">Simpan pos</button>
      </form>
    </Modal>
  );
}
export function Positions({
  data,
  m,
  run,
}: {
  data: Data;
  m: string;
  run: Run;
}) {
  const [editor, edit] = useState<Editor>();
  async function move(moving: string, target: string) {
    const ids = data.positions.map((x) => x.id);
    const from = ids.indexOf(moving),
      to = ids.indexOf(target);
    if (
      from < 0 ||
      to < 0 ||
      from === to ||
      data.positions[from].kind !== data.positions[to].kind
    )
      return;
    ids.splice(from, 1);
    ids.splice(to, 0, moving);
    try {
      await run("order", { ids });
    } catch (error) {
      alert((error as Error).message);
    }
  }
  return (
    <>
      <h1>Daftar pos</h1>
      <small>Seret pos untuk mengubah urutan dalam kelompoknya.</small>
      <p>
        Status pada {date(m)} · Nama pada bulan yang sudah selesai tetap
        tersimpan.
      </p>
      {(["A", "K"] as const).map((kind) => (
        <section key={kind}>
          <div className="between">
            <h2>{kinds[kind]}</h2>
            <button onClick={() => edit({ kind })}>
              <Plus />
              Tambah {kinds[kind].toLowerCase()}
            </button>
          </div>
          {data.positions
            .filter((p) => p.kind === kind)
            .map((p, index, group) => (
              <div
                className="between ruled draggable"
                key={p.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void move(e.dataTransfer.getData("text/plain"), p.id);
                }}
              >
                <div>
                  <b>
                    ⠿ {index + 1}. {name(p, m)}{" "}
                    {p.currency === "USD" ? " · USD" : ""}
                  </b>
                  <small>
                    {date(p.start)} – {p.end ? date(p.end) : "seterusnya"} ·{" "}
                    {active(p, m) ? "Aktif" : "Nonaktif"}
                  </small>
                  {Object.keys(p.labels).length > 1 && (
                    <details>
                      <summary>Riwayat alias</summary>
                      {Object.entries(p.labels).map(([k, v]) => (
                        <small key={k}>
                          {date(k)} · {v}
                        </small>
                      ))}
                    </details>
                  )}
                </div>
                <div className="line">
                  <button
                    disabled={!index}
                    aria-label={"Naikkan " + name(p, m)}
                    onClick={() => move(p.id, group[index - 1].id)}
                  >
                    ↑
                  </button>
                  <button
                    disabled={index === group.length - 1}
                    aria-label={"Turunkan " + name(p, m)}
                    onClick={() => move(p.id, group[index + 1].id)}
                  >
                    ↓
                  </button>
                  <button onClick={() => edit({ p, kind })}>
                    <Pencil />
                    Ubah
                  </button>
                </div>
              </div>
            ))}
        </section>
      ))}
      {editor && (
        <PositionForm
          {...{ editor, m, run, count: data.positions.length }}
          close={() => edit(undefined)}
        />
      )}
    </>
  );
}
