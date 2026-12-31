import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { hasAnyUsers } from "@/lib/auth/guards";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/");
  }

  let needsSetup = false;
  try {
    needsSetup = !(await hasAnyUsers());
  } catch {
    needsSetup = false;
  }

  return (
    <div style={{ paddingTop: 28 }}>
      <LoginForm needsSetup={needsSetup} />
    </div>
  );
}
