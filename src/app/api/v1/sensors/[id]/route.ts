import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const patchSensorSchema = z.object({
  label: z.string().trim().min(1).max(80).optional(),
  unit: z.string().trim().max(24).optional(),
  zoneId: z.string().uuid().nullable().optional(),
  plantId: z.string().uuid().nullable().optional(),
});

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen anturitunniste.", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = patchSensorSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const [updated] = await db
    .update(schema.sensors)
    .set(parsed.data)
    .where(eq(schema.sensors.id, id))
    .returning();

  if (!updated) return jsonError("Anturia ei löytynyt.", 404);
  return NextResponse.json({ sensor: updated });
}
