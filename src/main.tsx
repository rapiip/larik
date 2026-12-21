import { hosted } from "./model";
import { createRoot } from "react-dom/client";
import { lazy, Suspense, useState, useEffect, useRef } from "react";
import {
  Lock,
  EyeOff,
  Settings as Gear,
  Eye,
  LayoutDashboard,
  CalendarPlus,
  History as ClockHistory,
  Wallet,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { Brand, Unlock, Positions } from "./common";
import { api, lock, shift, type State, type Run } from "./model";
import { Monthly } from "./Monthly";
const Dashboard = lazy(() =>
  import("./Reports").then((m) => ({ default: m.Dashboard })),
);
const History = lazy(() =>
  import("./Reports").then((m) => ({ default: m.History })),
);
import { Settings } from "./Settings";
import { Import } from "./Import";
function App() {
  const [s, set] = useState<State>(),
    [setup, init] = useState<boolean>(),
    [error, fail] = useState("");
  useEffect(() => {
    api<State | { setup: boolean }>("status")
      .then((r) => ("data" in r ? set(r) : init(r.setup)))
      .catch(() =>
        fail(
          hosted
            ? "Periksa koneksi Tailscale dan akses server."
            : "Layanan lokal tidak tersedia. Jalankan kembali aplikasi.",
        ),
      );
  }, []);
  return s ? (
    <Workspace initial={s} />
  ) : setup !== undefined ? (
    <Unlock setup={setup} open={set} />
  ) : (
    <main>{error || "Membuka Larik…"}</main>
  );
}
const routes = [
  ["Ringkasan", LayoutDashboard],
  ["Isi bulan", CalendarPlus],
  ["Riwayat", ClockHistory],
  ["Pos", Wallet],
] as const;
function Workspace({ initial }: { initial: State }) {
  const [state, set] = useState(initial),
    ref = useRef(initial),
    guard = useRef(async () => true);
  const [historyKey, resetHistory] = useState(0);
  const [sourceHash, stage] = useState("");
  const [page, view] = useState("Ringkasan"),
    [m, month] = useState(shift(initial.data.now, -1)),
    [hidden, hide] = useState(false),
    [warning, warn] = useState(""),
    [key, reset] = useState(0);
  const { data } = state;
  const run: Run = async (action, b = {}) => {
    if (action === "status") return ref.current;
    const next = await api(action, { ...b, rev: ref.current.rev });
    ref.current = next;
    set(next);
    if (!["save", "backup", "settings"].includes(action)) reset((x) => x + 1);
    return next;
  };
  async function go(dest: string, period = m) {
    if (dest === page && period === m) {
      if (dest === "Riwayat" && (await guard.current())) {
        resetHistory((x) => x + 1);
      } else if (dest === "Riwayat") return;
      window.scrollTo({
        top: 0,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      return;
    }
    if (!(await guard.current())) return;
    if (dest !== "Impor") stage("");
    month(period);
    view(dest);
    window.scrollTo(0, 0);
  }
  const open = (k: string) => go("Isi bulan", k);
  async function mask() {
    if (
      (await guard.current()) ||
      confirm("Isian belum tersimpan akan hilang. Tetap samarkan?")
    )
      hide(true);
  }
  useEffect(() => {
    const channel = new BroadcastChannel("larik");
    channel.onmessage = () => {
      document.body.replaceChildren();
      location.reload();
    };
    let activity = false,
      last = Date.now();
    function touch() {
      activity = true;
      last = Date.now();
    }
    function back(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    function leave() {
      document.body.style.visibility = "hidden";
    }
    const timer = setInterval(async () => {
      try {
        if (activity) {
          activity = false;
          await api("touch");
        }
        const r = await api<{
          left: number;
          drive: State["drive"];
          rev: string;
        }>("ping");
        if (
          ref.current.drive?.pending &&
          r.drive?.checked &&
          ref.current.rev === r.rev
        ) {
          ref.current = { ...ref.current, drive: r.drive };
          set(ref.current);
        }
        warn(
          r.left <= 60
            ? "Akan terkunci dalam " +
                r.left +
                " detik. Isian tidak sah akan hilang."
            : "",
        );
      } catch {
        warn("Koneksi terputus. Periksa layanan.");
        if (Date.now() - last >= ref.current.data.settings.timeout * 60000) {
          document.body.replaceChildren();
          location.reload();
        }
      }
    }, 3000);
    window.addEventListener("keydown", touch);
    window.addEventListener("pointerdown", touch);
    window.addEventListener("pageshow", back);
    window.addEventListener("pagehide", leave);
    return () => {
      clearInterval(timer);
      channel.close();
      window.removeEventListener("keydown", touch);
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("pageshow", back);
      window.removeEventListener("pagehide", leave);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
  }, [data.settings.theme]);
  return (
    <>
      <header>
        <div className="bar">
          <Brand />
          <nav>
            {routes.map(([x, Icon]) => (
              <button
                key={x}
                disabled={hidden}
                aria-current={page === x ? "page" : undefined}
                onClick={() => go(x)}
              >
                <Icon />
                {x}
              </button>
            ))}
          </nav>
          <div className="line tools">
            <button
              aria-current={page === "Pengaturan" ? "page" : undefined}
              aria-label="Pengaturan"
              disabled={hidden}
              onClick={() => go("Pengaturan")}
            >
              <Gear />
            </button>
            <button
              aria-label={hidden ? "Tampilkan" : "Samarkan"}
              onClick={() => (hidden ? hide(false) : mask())}
            >
              {hidden ? <Eye /> : <EyeOff />}
              <span>{hidden ? "Tampilkan" : "Samarkan"}</span>
            </button>
            <button
              aria-label="Kunci"
              onClick={async () => {
                if (
                  (await guard.current()) ||
                  confirm("Kunci dan buang isian yang belum tersimpan?")
                ) {
                  try {
                    await api("lock");
                    lock();
                  } catch {
                    warn(
                      hosted
                        ? "Kunci gagal. Periksa koneksi lalu coba lagi."
                        : "Kunci gagal. Tutup layanan lokal.",
                    );
                    hide(true);
                  }
                }
              }}
            >
              <Lock />
              <span>Kunci</span>
            </button>
          </div>
        </div>
      </header>
      <main
        data-page={page}
        className={data.settings.compact === "yes" ? "compact" : ""}
      >
        {state.drive?.pending && !hidden && (
          <p role="alert">
            Salinan ganda tertunda. Larik akan mencoba lagi. Periksa ruang
            penyimpanan dan izin folder.
          </p>
        )}
        {state.notice && !hidden && <p role="alert">{state.notice}</p>}
        <Suspense fallback={<p>Memuat…</p>}>
          {warning && (
            <p className="warning" role="alert">
              {warning}
            </p>
          )}
          {hidden ? (
            <section>Informasi disamarkan.</section>
          ) : page === "Isi bulan" ? (
            <Monthly key={m + key} {...{ m, data, go, guard, run }} />
          ) : page === "Pos" ? (
            <Positions {...{ m, data, run }} />
          ) : page === "Ringkasan" ? (
            <Dashboard
              {...{ m, data, open }}
              linked={state.linked}
              run={run}
              rev={state.rev}
              review={(hash: string) => {
                stage(hash);
                void go("Impor");
              }}
            />
          ) : page === "Riwayat" ? (
            <History
              key={historyKey}
              {...{ m, data, open, run, guard }}
              linked={state.linked}
              rev={state.rev}
              dashboard={() => go("Ringkasan")}
              review={(hash) => {
                stage(hash);
                void go("Impor");
              }}
            />
          ) : page === "Impor" ? (
            <Import {...{ state, run }} expected={sourceHash} />
          ) : (
            <Settings
              {...{ state, run, hide: mask }}
              importFile={() => go("Impor")}
            />
          )}
        </Suspense>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
