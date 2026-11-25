export default function Home() {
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
        <div className="mt-10 rounded-2xl bg-teal-50 p-5 text-sm leading-6 text-teal-950">
          <p className="font-semibold">Fondasi aplikasi siap dikembangkan.</p>
          <p className="mt-1 text-teal-900">
            Fitur berikutnya dibangun mengikuti requirements, design, task, dan
            buku pedoman resmi ENGAGE.
          </p>
        </div>
      </section>
    </main>
  );
}
