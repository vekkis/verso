import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen hälytystunniste.", 400);

  const db = getDb();
  const [updated] = await db
    .update(schema.alertEvents)
    .set({
      acknowledgedAt: new Date(),
      acknowledgedBy: auth.user.id,
    })
    .where(eq(schema.alertEvents.id, id))
    .returning();

  if (!updated) return jsonError("Hälytystä ei löytynyt.", 404);
  return NextResponse.json({ event: updated });
}
