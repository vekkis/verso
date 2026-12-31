import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { hasAnyUsers } from "@/lib/auth/guards";
import { LandingPage } from "@/components/landing/LandingPage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect(`/${user.username}`);
  }

  let needsSetup = false;
  try {
    needsSetup = !(await hasAnyUsers());
  } catch {
    needsSetup = false;
  }

  return <LandingPage needsSetup={needsSetup} />;
}
