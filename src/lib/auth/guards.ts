import { count } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { UserRole } from "@/db/schema";
import { getSessionUser, type SessionUser } from "./session";
import { jsonError } from "@/lib/http";

export function canEdit(user: SessionUser | null): boolean {
  if (!user) return false;
  return user.role === "admin" || user.role === "gardener";
}

export function isAdmin(user: SessionUser | null): boolean {
  return user?.role === "admin";
}

export function canViewPrivate(user: SessionUser | null): boolean {
  return user !== null;
}

export async function hasAnyUsers(): Promise<boolean> {
  const db = getDb();
  const [{ value }] = await db.select({ value: count() }).from(schema.users);
  return value > 0;
}

export async function requireUser(): Promise<
  { user: SessionUser; error: null } | { user: null; error: Response }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: jsonError("Kirjautuminen vaaditaan.", 401),
    };
  }
  return { user, error: null };
}

export async function requireRole(
  allowed: UserRole[]
): Promise<
  { user: SessionUser; error: null } | { user: null; error: Response }
> {
  const result = await requireUser();
  if (result.error) return result;
  if (!allowed.includes(result.user.role)) {
    return {
      user: null,
      error: jsonError("Sinulla ei ole oikeuksia tähän toimintoon.", 403),
    };
  }
  return result;
}
