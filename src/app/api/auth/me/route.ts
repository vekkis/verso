import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { requireUser } from "@/lib/auth/guards";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  isUsernameTaken,
  normalizeUsername,
  validateUsername,
} from "@/lib/auth/username";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const updateProfileSchema = z.object({
  username: z.string().trim().min(2).max(32).optional(),
  displayName: z.string().trim().min(2).max(60).optional(),
  gardenTitle: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(300).nullable().optional(),
  isPublicProfile: z.boolean().optional(),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(8, "Uuden salasanan on oltava vähintään 8 merkkiä.")
    .max(128)
    .optional(),
});

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const updates: Partial<typeof schema.users.$inferInsert> = {};

  if (parsed.data.username !== undefined) {
    const normalized = normalizeUsername(parsed.data.username);
    const err = validateUsername(normalized);
    if (err) return jsonError(err, 400);
    if (await isUsernameTaken(normalized, auth.user.id)) {
      return jsonError("Tämä käyttäjänimi on jo käytössä.", 409);
    }
    updates.username = normalized;
  }

  if (parsed.data.displayName) updates.displayName = parsed.data.displayName;
  if (parsed.data.gardenTitle !== undefined)
    updates.gardenTitle = parsed.data.gardenTitle || null;
  if (parsed.data.bio !== undefined) updates.bio = parsed.data.bio || null;
  if (typeof parsed.data.isPublicProfile === "boolean")
    updates.isPublicProfile = parsed.data.isPublicProfile;
  if (parsed.data.avatarColor) updates.avatarColor = parsed.data.avatarColor;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword) {
      return jsonError("Anna nykyinen salasana vaihtaaksesi sen.", 400);
    }
    const [existing] = await db
      .select({ passwordHash: schema.users.passwordHash })
      .from(schema.users)
      .where(eq(schema.users.id, auth.user.id))
      .limit(1);

    if (
      !existing ||
      !(await verifyPassword(parsed.data.currentPassword, existing.passwordHash))
    ) {
      return jsonError("Nykyinen salasana on virheellinen.", 400);
    }
    updates.passwordHash = await hashPassword(parsed.data.newPassword);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ user: auth.user });
  }

  const [updated] = await db
    .update(schema.users)
    .set(updates)
    .where(eq(schema.users.id, auth.user.id))
    .returning({
      id: schema.users.id,
      username: schema.users.username,
      email: schema.users.email,
      displayName: schema.users.displayName,
      gardenTitle: schema.users.gardenTitle,
      bio: schema.users.bio,
      isPublicProfile: schema.users.isPublicProfile,
      role: schema.users.role,
      avatarColor: schema.users.avatarColor,
    });

  return NextResponse.json({ user: updated });
}
