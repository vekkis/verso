import { NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const createRuleSchema = z.object({
  sensorId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  condition: z.enum(["gt", "lt", "offline_minutes"]),
  threshold: z.number().finite(),
  cooldownMinutes: z.number().int().min(1).max(1440).default(60),
  webhookUrl: z.string().url().nullable().optional().or(z.literal("")),
});

export async function GET(request: Request) {
  const auth = await requireRole(["admin", "gardener", "viewer"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const zoneId = searchParams.get("zoneId");

  const db = getDb();
  const rules = await db
    .select({
      rule: schema.alertRules,
      sensorLabel: schema.sensors.label,
      sensorUnit: schema.sensors.unit,
      zoneId: schema.sensors.zoneId,
    })
    .from(schema.alertRules)
    .innerJoin(schema.sensors, eq(schema.alertRules.sensorId, schema.sensors.id));

  const events = await db
    .select({
      event: schema.alertEvents,
      sensorLabel: schema.sensors.label,
      zoneId: schema.sensors.zoneId,
    })
    .from(schema.alertEvents)
    .innerJoin(schema.sensors, eq(schema.alertEvents.sensorId, schema.sensors.id))
    .orderBy(desc(schema.alertEvents.createdAt))
    .limit(50);

  return NextResponse.json({
    rules: rules
      .filter((r) => !zoneId || r.zoneId === zoneId)
      .map((r) => ({
        ...r.rule,
        sensorLabel: r.sensorLabel,
        sensorUnit: r.sensorUnit,
        zoneId: r.zoneId,
      })),
    events: events
      .filter((e) => !zoneId || e.zoneId === zoneId)
      .map((e) => ({
        ...e.event,
        sensorLabel: e.sensorLabel,
        zoneId: e.zoneId,
      })),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = createRuleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const [created] = await db
    .insert(schema.alertRules)
    .values({
      sensorId: parsed.data.sensorId,
      name: parsed.data.name,
      condition: parsed.data.condition,
      threshold: parsed.data.threshold,
      cooldownMinutes: parsed.data.cooldownMinutes,
      webhookUrl: parsed.data.webhookUrl || null,
      isEnabled: true,
    })
    .returning();

  return NextResponse.json({ rule: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const ruleId = searchParams.get("ruleId");
  if (!ruleId || !isUuid(ruleId)) {
    return jsonError("Virheellinen sääntötunniste.", 400);
  }

  const db = getDb();
  await db.delete(schema.alertRules).where(eq(schema.alertRules.id, ruleId));
  return NextResponse.json({ ok: true });
}
