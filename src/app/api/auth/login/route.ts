import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { getLoginRateLimiter } from "@/lib/auth/rate-limit";
import { getClientIp, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email("Anna kelvollinen sähköpostiosoite."),
  password: z.string().min(1, "Anna salasana."),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const email = parsed.data.email.toLowerCase();
  const ip = getClientIp(request);
  const limiter = getLoginRateLimiter();
  const rateKey = `${ip}:${email}`;
  const check = limiter.check(rateKey);

  if (!check.allowed) {
    return NextResponse.json(
      {
        error: `Liian monta kirjautumisyritystä. Yritä uudelleen ${check.retryAfterSec} sekunnin kuluttua.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(check.retryAfterSec) },
      }
    );
  }

  const db = getDb();
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  const valid =
    user && user.isActive
      ? await verifyPassword(parsed.data.password, user.passwordHash)
      : false;

  if (!valid || !user) {
    limiter.record(rateKey);
    return jsonError("Väärä sähköpostiosoite tai salasana.", 401);
  }

  limiter.reset(rateKey);

  const session = await createSession(
    user.id,
    request.headers.get("user-agent")
  );
  await setSessionCookie(session.token, session.expiresAt, request);

  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      avatarColor: user.avatarColor,
    },
  });
}
