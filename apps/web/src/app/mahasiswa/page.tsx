import Link from "next/link";
import { StudentDashboard } from "./student-dashboard";

export default function StudentPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-950 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-medium text-teal-800 underline">
          EACcelerate
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Dashboard mahasiswa
        </h1>
        <StudentDashboard />
      </div>
    </main>
  );
}
