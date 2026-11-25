import { authConfig } from "@/lib/server/auth-config";
import { SessionControls } from "./session-controls";

const authMessages: Record<string, string> = {
  denied:
    "Gunakan akun Google UNPAR yang sudah terdaftar. Hubungi Admin Prodi jika perlu akses.",
  failed: "Login gagal. Silakan coba lagi.",
  unavailable: "Login Google belum tersedia.",
  "logout-failed": "Gagal mengakhiri sesi. Silakan coba lagi.",
};

export default async function Home({ searchParams }: PageProps<"/">) {
  const { auth } = await searchParams;
  const config = authConfig();
  const accounts = config.local
    ? (await import("@/lib/server/local-auth")).demoAccounts
    : [];
  const message =
    typeof auth === "string" && Object.hasOwn(authMessages, auth)
      ? authMessages[auth]
      : null;
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-16 text-slate-950">
      <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">
          FTR Universitas Katolik Parahyangan
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
          EACcelerate
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">
          Sistem pengelolaan ENGAGE Activity Credit untuk membantu mahasiswa
          mencatat kegiatan, mengirim bukti, dan memantau progres EAC.
        </p>
        {message && (
          <p role="alert" className="mt-6 text-red-800">
            {message}
          </p>
        )}
        <div className="mt-8">
          <SessionControls>
            {config.local ? (
              <form
                action="/auth/local"
                method="post"
                className="flex flex-wrap items-end gap-3"
              >
                <label className="grid gap-2 text-sm font-medium">
                  Akun uji lokal
                  <select
                    name="account"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    {accounts.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="rounded-lg bg-teal-800 px-4 py-2 font-medium text-white">
                  Masuk
                </button>
              </form>
            ) : config.google ? (
              <form action="/auth/google" method="post">
                <button className="rounded-lg bg-teal-800 px-4 py-2 font-medium text-white">
                  Masuk dengan Google UNPAR
                </button>
              </form>
            ) : (
              <p>Login belum dikonfigurasi.</p>
            )}
          </SessionControls>
        </div>
      </section>
    </main>
  );
}
