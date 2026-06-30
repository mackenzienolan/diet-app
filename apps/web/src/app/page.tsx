import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-bold">Diet App</h1>
      <p className="mt-4 text-slate-600">Track meals, macros, and progress with local-first sync.</p>
      <nav className="mt-6 flex gap-4">
        <Link href="/pricing">Pricing</Link>
        <Link href="/auth/sign-in">Sign in</Link>
        <Link href="/admin">Admin</Link>
      </nav>
    </main>
  );
}
