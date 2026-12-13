import { Suspense } from "react";
import { connection } from "next/server";
import { LoginForm } from "./login-form";

export const metadata = { title: "Log in" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="h1 mb-6">Log in</h1>
      <Suspense>
        <LoginInner searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginInner({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  await connection();
  const next = (await searchParams).next;
  return <LoginForm next={typeof next === "string" ? next : "/me"} />;
}
