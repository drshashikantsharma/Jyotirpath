import Link from "next/link";
import { currentUser, isAdmin } from "@/lib/auth";

export async function AccountLink() {
  const user = await currentUser();
  if (!user) return <Link href="/login" className="btn-ghost !py-1.5 text-sm">Log in</Link>;
  return (
    <>
      {(await isAdmin()) && <Link href="/admin" className="text-muted hover:text-ink">Admin</Link>}
      <Link href="/me" className="btn-ghost !py-1.5 text-sm">My consultations</Link>
    </>
  );
}
