import Link from "next/link";

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <nav className="mt-4 flex gap-4">
        <Link href="/admin/jobs">Jobs</Link>
        <Link href="/admin/foods">Foods</Link>
        <Link href="/admin/users">Users</Link>
      </nav>
    </main>
  );
}
