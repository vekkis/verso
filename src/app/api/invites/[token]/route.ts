import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hashPassword, sha256Hex } from "@/lib/auth/password";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import {
  createStarterZonesForUser,
  generateUniqueUsername,
  isUsernameTaken,
  normalizeUsername,
  validateUsername,
} from "@/lib/auth/username";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const redeemSchema = z.object({
  email: z.string().trim().email("Anna kelvollinen sähköpostiosoite."),
  displayName: z.string().trim().min(2, "Nimen on oltava vähintään 2 merkkiä.").max(60),
  username: z.string().trim().max(32).optional(),
  password: z.string().min(8, "Salasanan on oltava vähintään 8 merkkiä.").max(128),
});

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  if (!token || token.length < 16) {
    return NextResponse.json({ valid: false, error: "Virheellinen kutsulinkki." }, { status: 404 });
  }

  const db = getDb();
  const [invite] = await db
    .select({
      id: schema.invites.id,
      role: schema.invites.role,
      note: schema.invites.note,
      expiresAt: schema.invites.expiresAt,
      usedAt: schema.invites.usedAt,
    })
    .from(schema.invites)
    .where(eq(schema.invites.tokenHash, sha256Hex(token)))
    .limit(1);

  if (!invite) {
    return NextResponse.json({ valid: false, error: "Kutsulinkkiä ei löytynyt." }, { status: 404 });
  }
  if (invite.usedAt) {
    return NextResponse.json({ valid: false, error: "Tämä kutsulinkki on jo käytetty." }, { status: 410 });
  }
  if (invite.expiresAt < new Date()) {
    return NextResponse.json({ valid: false, error: "Tämä kutsulinkki on vanhentunut." }, { status: 410 });
  }

  return NextResponse.json({
    valid: true,
    role: invite.role,
    note: invite.note,
    expiresAt: invite.expiresAt,
  });
}

export async function POST(
  request: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  if (!token || token.length < 16) {
    return jsonError("Virheellinen kutsulinkki.", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = redeemSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  let username: string;
  if (parsed.data.username && parsed.data.username.trim()) {
    username = normalizeUsername(parsed.data.username);
    const err = validateUsername(username);
    if (err) return jsonError(err, 400);
    if (await isUsernameTaken(username)) {
      return jsonError("Tämä käyttäjänimi on jo käytössä.", 409);
    }
  } else {
    username = await generateUniqueUsername(parsed.data.displayName);
  }

  const tokenHash = sha256Hex(token);
  const email = parsed.data.email.toLowerCase();
  const passwordHash = await hashPassword(parsed.data.password);
  const db = getDb();

  let result:
    | {
        ok: true;
        user: {
          id: string;
          username: string;
          email: string;
          displayName: string;
          role: "admin" | "gardener" | "viewer";
          avatarColor: string;
        };
      }
    | { ok: false; message: string; status: number };

  try {
    result = await db.transaction(async (tx) => {
      const [invite] = await tx
        .select()
        .from(schema.invites)
        .where(
          and(
            eq(schema.invites.tokenHash, tokenHash),
            isNull(schema.invites.usedAt),
            gt(schema.invites.expiresAt, new Date())
          )
        )
        .limit(1);

      if (!invite) {
        return {
          ok: false,
          message: "Kutsulinkki on virheellinen, käytetty tai vanhentunut.",
          status: 410,
        };
      }

      const [existing] = await tx
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);

      if (existing) {
        return {
          ok: false,
          message: "Tällä sähköpostiosoitteella on jo tili.",
          status: 409,
        };
      }

      const colors = ["#1F4E3D", "#3B7A57", "#C84B31", "#C68B2C", "#2F5E6B"];
      const avatarColor = colors[Math.floor(Math.random() * colors.length)];

      const [user] = await tx
        .insert(schema.users)
        .values({
          username,
          email,
          displayName: parsed.data.displayName,
          passwordHash,
          role: invite.role,
          avatarColor,
          isActive: true,
          isPublicProfile: true,
        })
        .returning({
          id: schema.users.id,
          username: schema.users.username,
          email: schema.users.email,
          displayName: schema.users.displayName,
          role: schema.users.role,
          avatarColor: schema.users.avatarColor,
        });

      await tx
        .update(schema.invites)
        .set({ usedAt: new Date(), usedBy: user.id })
        .where(eq(schema.invites.id, invite.id));

      return { ok: true, user };
    });
  } catch {
    return jsonError("Kutsun lunastaminen epäonnistui.", 500);
  }

  if (!result.ok) {
    return jsonError(result.message, result.status);
  }

  await createStarterZonesForUser(result.user.id, result.user.username);

  const session = await createSession(
    result.user.id,
    request.headers.get("user-agent")
  );
  await setSessionCookie(session.token, session.expiresAt, request);

  return NextResponse.json({ user: result.user }, { status: 201 });
}
