import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import {
  createStarterZonesForUser,
  generateUniqueUsername,
  isUsernameTaken,
  normalizeUsername,
  validateUsername,
} from "@/lib/auth/username";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const createUserSchema = z.object({
  email: z.string().trim().email("Anna kelvollinen sähköpostiosoite."),
  displayName: z.string().trim().min(2).max(60),
  username: z.string().trim().max(32).optional(),
  password: z.string().min(8, "Salasanan on oltava vähintään 8 merkkiä.").max(128),
  role: z.enum(["admin", "gardener", "viewer"]).default("gardener"),
});

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  const db = getDb();
  const rows = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      email: schema.users.email,
      displayName: schema.users.displayName,
      role: schema.users.role,
      avatarColor: schema.users.avatarColor,
      isActive: schema.users.isActive,
      isPublicProfile: schema.users.isPublicProfile,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .orderBy(asc(schema.users.createdAt));

  return NextResponse.json({ users: rows });
}

export async function POST(request: Request) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const [exists] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (exists) {
    return jsonError("Tällä sähköpostiosoitteella on jo käyttäjä.", 409);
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

  const passwordHash = await hashPassword(parsed.data.password);
  const colors = ["#1F4E3D", "#3B7A57", "#C84B31", "#C68B2C", "#2F5E6B"];
  const avatarColor = colors[Math.floor(Math.random() * colors.length)];

  const [created] = await db
    .insert(schema.users)
    .values({
      username,
      email,
      displayName: parsed.data.displayName,
      passwordHash,
      role: parsed.data.role,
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
      isActive: schema.users.isActive,
      createdAt: schema.users.createdAt,
    });

  await createStarterZonesForUser(created.id, created.username);

  return NextResponse.json({ user: created }, { status: 201 });
}
