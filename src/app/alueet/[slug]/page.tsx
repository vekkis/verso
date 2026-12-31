import React from "react";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit, isAdmin } from "@/lib/auth/guards";
import { ZoneDetailClient } from "@/components/zones/ZoneDetailClient";

export const dynamic = "force-dynamic";

export default async function ZoneDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getSessionUser();
  const db = getDb();

  const [zone] = await db
    .select()
    .from(schema.zones)
    .where(eq(schema.zones.slug, slug))
    .limit(1);

  if (!zone) {
    notFound();
  }

  const isOwnerOrAdmin = Boolean(
    user && (zone.ownerId === user.id || user.role === "admin")
  );
  if (!isOwnerOrAdmin && !zone.isPublic) {
    notFound();
  }

  const canManageZone = Boolean(isOwnerOrAdmin && canEdit(user));
  const canSeeTelemetry = Boolean(isOwnerOrAdmin || zone.isPublicTelemetry);

  const plantRows = await db
    .select({
      id: schema.plants.id,
      slug: schema.plants.slug,
      name: schema.plants.name,
      isPublic: schema.plants.isPublic,
    })
    .from(schema.plants)
    .where(eq(schema.plants.zoneId, zone.id))
    .orderBy(asc(schema.plants.name));

  const visiblePlants = (
    isOwnerOrAdmin ? plantRows : plantRows.filter((p) => p.isPublic)
  ).map((p) => ({ id: p.id, slug: p.slug, name: p.name }));

  const sensors = canSeeTelemetry
    ? await db
        .select({
          id: schema.sensors.id,
          sensorKey: schema.sensors.sensorKey,
          label: schema.sensors.label,
          unit: schema.sensors.unit,
          plantId: schema.sensors.plantId,
          isDerived: schema.sensors.isDerived,
        })
        .from(schema.sensors)
        .where(eq(schema.sensors.zoneId, zone.id))
        .orderBy(asc(schema.sensors.label))
    : [];

  const rules = canManageZone
    ? (
        await db
          .select({
            id: schema.alertRules.id,
            sensorId: schema.alertRules.sensorId,
            sensorLabel: schema.sensors.label,
            sensorUnit: schema.sensors.unit,
            name: schema.alertRules.name,
            condition: schema.alertRules.condition,
            threshold: schema.alertRules.threshold,
            cooldownMinutes: schema.alertRules.cooldownMinutes,
            webhookUrl: schema.alertRules.webhookUrl,
          })
          .from(schema.alertRules)
          .innerJoin(
            schema.sensors,
            eq(schema.alertRules.sensorId, schema.sensors.id)
          )
          .where(eq(schema.sensors.zoneId, zone.id))
      )
    : [];

  const events = canSeeTelemetry
    ? (
        await db
          .select({
            id: schema.alertEvents.id,
            message: schema.alertEvents.message,
            createdAt: schema.alertEvents.createdAt,
            acknowledgedAt: schema.alertEvents.acknowledgedAt,
          })
          .from(schema.alertEvents)
          .innerJoin(
            schema.sensors,
            eq(schema.alertEvents.sensorId, schema.sensors.id)
          )
          .where(eq(schema.sensors.zoneId, zone.id))
          .orderBy(desc(schema.alertEvents.createdAt))
          .limit(30)
      ).map((e) => ({
        id: e.id,
        message: e.message,
        createdAt: e.createdAt.toISOString(),
        acknowledgedAt: e.acknowledgedAt?.toISOString() ?? null,
      }))
    : [];

  return (
    <ZoneDetailClient
      zone={zone}
      sensors={sensors}
      plants={visiblePlants}
      rules={rules}
      events={events}
      canSeeTelemetry={canSeeTelemetry}
      canEdit={canManageZone}
      isAdmin={canManageZone}
    />
  );
}
