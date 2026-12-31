import { NextResponse } from "next/server";
import { z } from "zod";
import { count } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hashPassword } from "@/lib/auth/password";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { hasAnyUsers } from "@/lib/auth/guards";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const setupSchema = z.object({
  email: z.string().trim().email("Anna kelvollinen sähköpostiosoite."),
  displayName: z
    .string()
    .trim()
    .min(2, "Näyttönimen on oltava vähintään 2 merkkiä.")
    .max(60),
  password: z
    .string()
    .min(8, "Salasanan on oltava vähintään 8 merkkiä pitkä.")
    .max(128),
});

export async function GET() {
  const exists = await hasAnyUsers();
  return NextResponse.json({ needsSetup: !exists });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const passwordHash = await hashPassword(parsed.data.password);
  const emailNormalized = parsed.data.email.toLowerCase();

  let createdUser: {
    id: string;
    email: string;
    displayName: string;
    role: "admin" | "gardener" | "viewer";
    avatarColor: string;
  } | null = null;

  try {
    createdUser = await db.transaction(async (tx) => {
      const [{ value }] = await tx.select({ value: count() }).from(schema.users);
      if (value > 0) {
        return null;
      }
      const [inserted] = await tx
        .insert(schema.users)
        .values({
          email: emailNormalized,
          displayName: parsed.data.displayName,
          passwordHash,
          role: "admin",
          avatarColor: "#1F4E3D",
          isActive: true,
        })
        .returning({
          id: schema.users.id,
          email: schema.users.email,
          displayName: schema.users.displayName,
          role: schema.users.role,
          avatarColor: schema.users.avatarColor,
        });
      return inserted;
    });
  } catch {
    return jsonError("Käyttäjän luonti epäonnistui.", 500);
  }

  if (!createdUser) {
    return jsonError(
      "Ensikäyttöönotto on jo suoritettu. Kirjaudu sisään olemassa olevalla tilillä.",
      409
    );
  }

  const session = await createSession(
    createdUser.id,
    request.headers.get("user-agent")
  );
  await setSessionCookie(session.token, session.expiresAt, request);

  return NextResponse.json({ user: createdUser }, { status: 201 });
}
