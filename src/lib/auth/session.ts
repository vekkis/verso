import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { UserRole } from "@/db/schema";
import { generateToken, sha256Hex } from "./password";
import { isHttpsRequest } from "@/lib/http";

export const SESSION_COOKIE_NAME = "verso_session";
const SESSION_TTL_DAYS = 30;

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  gardenTitle: string | null;
  bio: string | null;
  isPublicProfile: boolean;
  role: UserRole;
  avatarColor: string;
}

export async function createSession(
  userId: string,
  userAgent?: string | null
): Promise<{ token: string; expiresAt: Date }> {
  const db = getDb();
  const token = generateToken(32);
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);

  await db.insert(schema.sessions).values({
    userId,
    tokenHash,
    expiresAt,
    userAgent: userAgent ? userAgent.slice(0, 300) : null,
  });

  return { token, expiresAt };
}

export async function setSessionCookie(
  token: string,
  expiresAt: Date,
  request?: Request
): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    secure: isHttpsRequest(request),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const jar = await cookies();
    const rawToken = jar.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = sha256Hex(rawToken);
    const db = getDb();
    const rows = await db
      .select({
        id: schema.users.id,
        username: schema.users.username,
        email: schema.users.email,
        displayName: schema.users.displayName,
        gardenTitle: schema.users.gardenTitle,
        bio: schema.users.bio,
        isPublicProfile: schema.users.isPublicProfile,
        role: schema.users.role,
        avatarColor: schema.users.avatarColor,
        isActive: schema.users.isActive,
      })
      .from(schema.sessions)
      .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
      .where(
        and(
          eq(schema.sessions.tokenHash, tokenHash),
          gt(schema.sessions.expiresAt, new Date())
        )
      )
      .limit(1);

    const row = rows[0];
    if (!row || !row.isActive) return null;

    return {
      id: row.id,
      username: row.username,
      email: row.email,
      displayName: row.displayName,
      gardenTitle: row.gardenTitle,
      bio: row.bio,
      isPublicProfile: row.isPublicProfile,
      role: row.role,
      avatarColor: row.avatarColor,
    };
  } catch {
    return null;
  }
}

export async function deleteCurrentSession(): Promise<void> {
  const jar = await cookies();
  const rawToken = jar.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256Hex(rawToken);
    const db = getDb();
    await db
      .delete(schema.sessions)
      .where(eq(schema.sessions.tokenHash, tokenHash));
  }
  await clearSessionCookie();
}
