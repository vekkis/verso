import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { sha256Hex } from "@/lib/auth/password";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen komentotunniste.", 400);

  const authHeader = request.headers.get("authorization");
  const rawToken = authHeader?.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : request.headers.get("x-api-key")?.trim();

  if (!rawToken) return jsonError("API-avain puuttuu.", 401);

  const db = getDb();
  const [device] = await db
    .select({ id: schema.iotDevices.id })
    .from(schema.iotDevices)
    .where(eq(schema.iotDevices.apiTokenHash, sha256Hex(rawToken)))
    .limit(1);

  if (!device) return jsonError("Virheellinen laiteavain.", 401);

  const [updated] = await db
    .update(schema.deviceCommands)
    .set({ status: "acked", ackedAt: new Date() })
    .where(
      and(
        eq(schema.deviceCommands.id, id),
        eq(schema.deviceCommands.deviceId, device.id)
      )
    )
    .returning();

  if (!updated) return jsonError("Komentoa ei löytynyt.", 404);
  return NextResponse.json({ ok: true, command: updated });
}
