import { hosted } from "./model";
import { useState } from "react";
import {
  api,
  fileData,
  date,
  status,
  invalid,
  digits,
  num,
  rp,
  time,
  type State,
  type Data,
  type Run,
} from "./model";
function CompareBackup({ current, archive }: { current: Data; archive: Data }) {
  const keys = [
    ...new Set([
      ...Object.keys(current.months),
      ...Object.keys(archive.months),
    ]),
  ]
    .sort()
    .reverse();
  const different = keys.filter(
    (k) =>
      JSON.stringify(current.months[k]) !== JSON.stringify(archive.months[k]),
  );
  const describe = (data: Data, k: string) => {
    const item = data.months[k],
      snap = item?.final ?? item?.draft;
    return item
      ? status(item) +
          (snap && snap.rows.some((r) => r.value != null)
            ? " · " + rp(snap.net)
            : "")
      : "Tidak ada";
  };
  return (
    <div className="compareBackup">
      <p>Aktif · {summary(current)}</p>
      <p>Cadangan · {summary(archive)}</p>
      <strong>{different.length} bulan berbeda</strong>
      <p>
        {JSON.stringify(current.positions) !== JSON.stringify(archive.positions)
          ? "Daftar, urutan atau rincian pos akan berubah."
          : "Daftar pos sama."}{" "}
        {JSON.stringify(current.settings) !== JSON.stringify(archive.settings)
          ? "Preferensi aplikasi akan berubah."
          : "Preferensi aplikasi sama."}
      </p>
      <p>
        {keys.filter((k) => current.months[k] && !archive.months[k]).length}{" "}
        bulan hanya ada di data aktif dan{" "}
        {keys.filter((k) => archive.months[k] && !current.months[k]).length}{" "}
        bulan hanya ada di cadangan.
      </p>
      {different.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Periode</th>
                <th>Sekarang</th>
                <th>Sesudah dipulihkan</th>
              </tr>
            </thead>
            <tbody>
              {different.map((k) => (
                <tr key={k}>
                  <th>{date(k, true)}</th>
                  <td>{describe(current, k)}</td>
                  <td>{describe(archive, k)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
function summary(d: Data) {
  const keys = Object.keys(d.months);
  const m = keys.filter((k) => d.months[k].final).at(-1);
  return (
    keys.length +
    " periode · " +
    d.positions.length +
    " pos" +
    (m ? " · " + m + " " + rp(d.months[m].final?.net) : "")
  );
}
export function Settings({
  state,
  run,
  hide,
  importFile,
}: {
  state: State;
  run: Run;
  hide: () => void;
  importFile: () => void;
}) {
  const { data, path, backups } = state;
  const [error, set] = useState(""),
    [backup, load] = useState<{
      file?: string;
      name?: string;
      hash?: string;
      password: string;
      data: Data;
    }>(),
    [success, notify] = useState("");
  const [selected, select] = useState("");
  async function excel(encrypted = false) {
    if (
      !encrypted &&
      !confirm(
        "Excel berisi semua saldo, versi dan catatan tanpa sandi. Simpan di lokasi pribadi?",
      )
    )
      return;
    try {
      const r = await fetch(encrypted ? "/api/download" : "/api/excel", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Larik": "local" },
        body: JSON.stringify({ rev: state.rev }),
      });
      if (!r.ok) throw Error("Ekspor gagal. Muat ulang dan coba lagi.");
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "Larik-" + data.now + (encrypted ? ".vault" : ".xlsx");
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      set((e as Error).message);
    }
  }
  async function perform(a: string, b?: object) {
    set("");
    notify("");
    try {
      const r = await run(a, b);
      load(undefined);
      if (a === "drive" && r.drive?.pending) return;
      notify(
        a === "restore"
          ? "Data cadangan berhasil dipulihkan."
          : a === "backup"
            ? "Cadangan terverifikasi · " + (r.createdBackup ?? r.backups[0])
            : "Perubahan tersimpan.",
      );
    } catch (e) {
      set((e as Error).message);
    }
  }
  return (
    <>
      <h1>Pengaturan</h1>
      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}
      <section>
        <div className="between">
          <h2>Tampilan dan privasi</h2>
          <button onClick={hide}>Samarkan layar</button>
        </div>
        <div className="pair">
          <label>
            Tema
            <select
              value={data.settings.theme}
              onChange={(e) =>
                perform("settings", { ...data.settings, theme: e.target.value })
              }
            >
              <option value="light">Terang</option>
              <option value="dark">Gelap</option>
            </select>
          </label>
          <label>
            Kunci otomatis
            <select
              value={data.settings.timeout}
              onChange={(e) =>
                perform("settings", {
                  ...data.settings,
                  timeout: +e.target.value,
                })
              }
            >
              {[5, 10, 15, 30].map((n) => (
                <option key={n} value={n}>
                  {n} menit
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section>
        <h2>Preferensi pencatatan</h2>
        <form
          key={JSON.stringify(data.settings)}
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            const raw = String(fields.get("target") ?? "");
            if (invalid(raw))
              return set("Gunakan nominal rupiah bulat untuk target.");
            void perform("settings", {
              ...data.settings,
              ...Object.fromEntries(fields),
              target: digits(raw),
            });
          }}
        >
          <div className="pair">
            <label>
              Target kekayaan (Rp)
              <input
                name="target"
                inputMode="numeric"
                onBlur={(e) => {
                  const value = e.currentTarget.value;
                  if (value && !invalid(value))
                    e.currentTarget.value = num(digits(value));
                }}
                placeholder="Tanpa target"
                defaultValue={
                  data.settings.target ? num(data.settings.target) : ""
                }
              />
            </label>
            <label>
              Kepadatan tabel
              <select
                name="compact"
                defaultValue={data.settings.compact ?? "no"}
              >
                <option value="no">Nyaman</option>
                <option value="yes">Ringkas</option>
              </select>
            </label>
            <label>
              Dana baru dari luar
              <select
                name="showFlow"
                defaultValue={data.settings.showFlow ?? "no"}
              >
                <option value="no">Sembunyikan</option>
                <option value="yes">Tampilkan input opsional</option>
              </select>
            </label>
          </div>
          <button>Simpan preferensi</button>
        </form>
      </section>
      <section>
        <h2>Data Excel</h2>
        <p>
          Ekspor mencakup seluruh bulan, rincian tiap versi, saldo USD, kurs dan
          catatan.
        </p>
        <div className="line">
          <button onClick={importFile}>Impor</button>
          <button onClick={() => excel()}>Ekspor Excel</button>
        </div>
      </section>
      {!hosted && (
        <section>
          <h2>Pemulihan sandi</h2>
          <p>
            Jika aktif, siapa pun yang memakai akun Windows ini di komputer ini
            bisa mengatur ulang sandi. Cadangan lama tetap memerlukan sandi saat
            dibuat.
          </p>
          {state.recovery ? (
            <button
              onClick={() => perform("enableRecovery", { enable: false })}
            >
              Nonaktifkan pemulihan Windows
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const password = new FormData(e.currentTarget).get("password");
                e.currentTarget.reset();
                void perform("enableRecovery", { enable: true, password });
              }}
            >
              <label>
                Sandi saat ini
                <input
                  type="password"
                  required
                  name="password"
                  autoComplete="off"
                />
              </label>
              <button>Aktifkan pemulihan Windows</button>
            </form>
          )}
        </section>
      )}
      <section>
        <h2>Cadangan terenkripsi</h2>
        <p>
          {path} · {backups.length} cadangan
        </p>
        <p>
          Salin berkas .vault ke media pribadi terpisah. Untuk memulihkan,
          gunakan frasa sandi saat cadangan dibuat.
        </p>
        <p>
          Larik menyimpan salinan terbaru dan satu arsip per bulan kalender saat
          Anda menyelesaikan atau mengoreksi bulan. Arsip bulan berjalan
          diperbarui hingga akhir bulan.
        </p>
        <p>
          Sebelum pembaruan, Larik memeriksa salinan terenkripsi di folder
          profil. Sepuluh cadangan pembaruan terakhir tersedia di Pulihkan
          cadangan. Salinan yang identik dengan cadangan terakhir digunakan
          kembali.
        </p>
        {hosted ? (
          <button onClick={() => excel(true)}>
            Unduh cadangan terenkripsi
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void perform("folder", {
                path: new FormData(e.currentTarget).get("path"),
              });
            }}
          >
            <label>
              Folder lokal untuk cadangan otomatis
              <input
                name="path"
                placeholder="Kosongkan untuk kembali ke folder bawaan"
              />
            </label>
            <small>
              Pilih dengan menempel jalur folder. Larik membuat subfolder
              Larik-Backup.
            </small>
            <button>Simpan lokasi</button>
          </form>
        )}
        <button onClick={() => perform("backup")}>Buat cadangan</button>
        {!hosted && (
          <div style={{ overflowWrap: "anywhere" }}>
            <h3>Salinan untuk Google Drive</h3>
            {state.drive ? (
              <>
                <p role="status">
                  {state.drive.checked
                    ? "Salinan di laptop diperiksa " + time(state.drive.checked)
                    : "Salinan tertunda. Larik mencoba lagi setiap 30 detik saat berjalan."}
                </p>
                {state.drive.direct ? (
                  <p>
                    Folder Google Drive untuk desktop{" "}
                    <strong>{state.drive.folder}</strong>. Periksa status
                    unggahan di aplikasi Google Drive.
                  </p>
                ) : (
                  state.drive.folder && (
                    <>
                      <p>
                        Di Google Drive untuk desktop, tambahkan folder{" "}
                        <strong>{state.drive.folder}</strong> dan pilih
                        Sinkronkan dengan Google Drive.
                      </p>
                      <p>
                        Periksa unggahan di Google Drive → Komputer. Larik hanya
                        memeriksa berkas di laptop.
                      </p>
                    </>
                  )
                )}
                {state.drive.profile && (
                  <small>
                    Untuk pemulihan, pilih {state.drive.profile} →
                    terbaru.vault. Riwayat lokal tersimpan di{" "}
                    {state.drive.local}.
                  </small>
                )}
                <div className="line">
                  <button onClick={() => perform("drive", { enable: true })}>
                    Periksa salinan
                  </button>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Hentikan salinan ganda? Arsip yang sudah dibuat tetap ada. Cadangan bulanan biasa tetap berjalan.",
                        )
                      )
                        void perform("drive", { enable: false });
                    }}
                  >
                    Hentikan salinan ganda
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>
                  Simpan setiap perubahan, termasuk draf, sebagai berkas
                  terenkripsi di dua folder. Hubungkan folder kedua ke Google
                  Drive untuk desktop. Jika pindah komputer, pulihkan data
                  sebelum mengaktifkan salinan ganda.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void perform("drive", {
                      enable: true,
                      parent: new FormData(e.currentTarget).get("parent"),
                    });
                  }}
                >
                  <label>
                    Folder Google Drive pribadi
                    <input
                      name="parent"
                      placeholder="Misalnya G:&#92;My Drive"
                    />
                  </label>
                  <small>
                    Tempel lokasi Drive Saya dari File Explorer. Jika
                    dikosongkan, tambahkan folder Larik-Drive di profil Windows
                    ke sinkronisasi Google Drive secara manual.
                  </small>
                  <button>Aktifkan salinan ganda</button>
                </form>
              </>
            )}
          </div>
        )}
        <details>
          <summary>Pulihkan cadangan</summary>
          <form
            autoComplete="off"
            onChange={() => load(undefined)}
            onSubmit={async (e) => {
              e.preventDefault();
              const b = new FormData(e.currentTarget);
              set("");
              try {
                const payload = {
                  ...(selected
                    ? { name: selected }
                    : { file: await fileData(b.get("file") as File) }),
                  password: String(b.get("password")),
                  rev: state.rev,
                };
                load({
                  ...payload,
                  ...(await api<{ data: Data }>("verify", payload)),
                });
              } catch (e) {
                set((e as Error).message);
              }
            }}
          >
            <label>
              {hosted ? "Arsip di server" : "Arsip di perangkat"}
              <select value={selected} onChange={(e) => select(e.target.value)}>
                <option value="">Buka berkas lain</option>
                {backups.map((b) => (
                  <option key={b} value={b}>
                    {time(state.stamps[b])} ·{" "}
                    {b.startsWith("sebelum-update-")
                      ? "Sebelum pembaruan"
                      : b.startsWith("larik-")
                        ? b
                        : "Manual " + b.slice(0, 6)}
                  </option>
                ))}
              </select>
            </label>
            {!selected && (
              <label>
                Pilih cadangan
                <input type="file" name="file" accept=".vault" required />
              </label>
            )}
            <label>
              Frasa sandi cadangan
              <input
                name="password"
                type="password"
                autoComplete="off"
                required
              />
            </label>
            <button>Periksa cadangan</button>
          </form>
          {backup && (
            <>
              <CompareBackup current={data} archive={backup.data} />
              <button
                onClick={() =>
                  confirm(
                    "Cadangkan kondisi sekarang dan ganti semua data? Kunci saat ini tetap berlaku.",
                  ) &&
                  perform("restore", {
                    file: backup.file,
                    name: backup.name,
                    hash: backup.hash,
                    password: backup.password,
                  })
                }
              >
                Pulihkan sekarang
              </button>
            </>
          )}
        </details>
      </section>
      <section>
        <h2>Riwayat impor</h2>
        {!data.batches.length && <p>Belum ada impor.</p>}
        {data.batches.map((b) => (
          <div className="between" key={b.id}>
            {time(b.created)}
            {b.undone ? (
              "Dibatalkan"
            ) : (
              <button
                onClick={() =>
                  confirm("Batalkan perubahan dari impor ini?") &&
                  perform("rollback", { id: b.id })
                }
              >
                Batalkan impor
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
