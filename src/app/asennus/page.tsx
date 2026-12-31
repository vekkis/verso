import React from "react";
import { redirect } from "next/navigation";
import { hasAnyUsers } from "@/lib/auth/guards";
import { SetupForm } from "@/components/auth/SetupForm";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const configured = await hasAnyUsers();
  if (configured) {
    redirect("/kirjaudu");
  }

  return (
    <div style={{ paddingTop: 24 }}>
      <SetupForm />
    </div>
  );
}
