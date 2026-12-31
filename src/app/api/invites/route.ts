import { NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { generateToken, sha256Hex } from "@/lib/auth/password";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const createInviteSchema = z.object({
  role: z.enum(["admin", "gardener", "viewer"]).default("gardener"),
  note: z.string().trim().max(120).optional(),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  const db = getDb();
  const rows = await db
    .select({
      id: schema.invites.id,
      role: schema.invites.role,
      note: schema.invites.note,
      expiresAt: schema.invites.expiresAt,
      usedAt: schema.invites.usedAt,
      createdAt: schema.invites.createdAt,
    })
    .from(schema.invites)
    .orderBy(desc(schema.invites.createdAt));

  return NextResponse.json({ invites: rows });
}

export async function POST(request: Request) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = createInviteSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const rawToken = generateToken(24);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(
    Date.now() + parsed.data.expiresInDays * 86_400_000
  );

  const db = getDb();
  const [invite] = await db
    .insert(schema.invites)
    .values({
      tokenHash,
      role: parsed.data.role,
      note: parsed.data.note || null,
      createdBy: auth.user.id,
      expiresAt,
    })
    .returning({
      id: schema.invites.id,
      role: schema.invites.role,
      note: schema.invites.note,
      expiresAt: schema.invites.expiresAt,
      createdAt: schema.invites.createdAt,
    });

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    new URL(request.url).origin;

  return NextResponse.json(
    {
      invite,
      token: rawToken,
      inviteUrl: `${baseUrl}/kutsu/${rawToken}`,
    },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id || !isUuid(id)) {
    return jsonError("Virheellinen kutsutunniste.", 400);
  }

  const db = getDb();
  await db.delete(schema.invites).where(eq(schema.invites.id, id));
  return NextResponse.json({ ok: true });
}
