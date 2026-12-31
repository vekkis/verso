import { NextResponse } from "next/server";
import { z } from "zod";
import { and, count, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const patchUserSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  role: z.enum(["admin", "gardener", "viewer"]).optional(),
  isActive: z.boolean().optional(),
});

async function countActiveAdmins(): Promise<number> {
  const db = getDb();
  const [{ value }] = await db
    .select({ value: count() })
    .from(schema.users)
    .where(and(eq(schema.users.role, "admin"), eq(schema.users.isActive, true)));
  return value;
}

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen käyttäjätunniste.", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const [target] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, id))
    .limit(1);
  if (!target) return jsonError("Käyttäjää ei löytynyt.", 404);

  const wouldRemoveAdmin =
    target.role === "admin" &&
    target.isActive &&
    ((parsed.data.role && parsed.data.role !== "admin") ||
      parsed.data.isActive === false);

  if (wouldRemoveAdmin && (await countActiveAdmins()) <= 1) {
    return jsonError("Viimeistä aktiivista ylläpitäjää ei voi poistaa tai alentaa.", 400);
  }

  const [updated] = await db
    .update(schema.users)
    .set({
      ...(parsed.data.displayName ? { displayName: parsed.data.displayName } : {}),
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
      ...(typeof parsed.data.isActive === "boolean"
        ? { isActive: parsed.data.isActive }
        : {}),
    })
    .where(eq(schema.users.id, id))
    .returning({
      id: schema.users.id,
      email: schema.users.email,
      displayName: schema.users.displayName,
      role: schema.users.role,
      avatarColor: schema.users.avatarColor,
      isActive: schema.users.isActive,
      createdAt: schema.users.createdAt,
    });

  if (parsed.data.isActive === false) {
    await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
  }

  return NextResponse.json({ user: updated });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen käyttäjätunniste.", 400);

  if (id === auth.user.id) {
    return jsonError("Et voi poistaa omaa tiliäsi.", 400);
  }

  const db = getDb();
  const [target] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, id))
    .limit(1);
  if (!target) return jsonError("Käyttäjää ei löytynyt.", 404);

  if (target.role === "admin" && target.isActive && (await countActiveAdmins()) <= 1) {
    return jsonError("Viimeistä aktiivista ylläpitäjää ei voi poistaa.", 400);
  }

  await db.delete(schema.users).where(eq(schema.users.id, id));
  return NextResponse.json({ ok: true });
}
