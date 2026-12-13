import { Suspense } from "react";
import { connection } from "next/server";
import { LoginForm } from "./login-form";

import { getDict } from "@/lib/i18n/server";

export const metadata = { title: "Log in" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="mx-auto max-w-sm">
      <Suspense>
        <LoginInner searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginInner({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  await connection();
  const next = (await searchParams).next;
  const { t, locale } = await getDict();
  return (
    <div lang={locale}>
      <h1 className="h1 mb-6">{t.login.title}</h1>
      <LoginForm next={typeof next === "string" ? next : "/me"} locale={locale} />
    </div>
  );
}
