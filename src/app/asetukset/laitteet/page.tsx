import React from "react";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/guards";
import { DevicesAdminClient } from "@/components/settings/DevicesAdminClient";

export const dynamic = "force-dynamic";

export default async function DevicesAdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/kirjaudu");
  if (!canEdit(user)) redirect("/asetukset");

  const db = getDb();
  const deviceRows = await db
    .select({
      id: schema.iotDevices.id,
      name: schema.iotDevices.name,
      deviceKey: schema.iotDevices.deviceKey,
      hardwareType: schema.iotDevices.hardwareType,
      zoneId: schema.iotDevices.zoneId,
      zoneName: schema.zones.name,
      apiTokenPrefix: schema.iotDevices.apiTokenPrefix,
      firmwareVersion: schema.iotDevices.firmwareVersion,
      lastSeenAt: schema.iotDevices.lastSeenAt,
      batteryPct: schema.iotDevices.batteryPct,
      rssiDbm: schema.iotDevices.rssiDbm,
      isActive: schema.iotDevices.isActive,
    })
    .from(schema.iotDevices)
    .leftJoin(schema.zones, eq(schema.iotDevices.zoneId, schema.zones.id))
    .where(eq(schema.iotDevices.ownerId, user.id))
    .orderBy(asc(schema.iotDevices.name));

  const sensors = await db
    .select({ deviceId: schema.sensors.deviceId })
    .from(schema.sensors);

  const sensorCounts = new Map<string, number>();
  for (const s of sensors) {
    sensorCounts.set(s.deviceId, (sensorCounts.get(s.deviceId) ?? 0) + 1);
  }

  const zones = await db
    .select({ id: schema.zones.id, name: schema.zones.name })
    .from(schema.zones)
    .where(eq(schema.zones.ownerId, user.id))
    .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>IoT-laitteet &amp; anturit</h1>
          <p className="page-subtitle">
            Yhdistä omat ESP32- tai Raspberry Pi -anturisi HTTP REST API:n tai
            MQTT:n kautta kasvatustelttaasi.
          </p>
        </div>
      </div>

      <DevicesAdminClient
        devices={deviceRows.map((d) => ({
          ...d,
          lastSeenAt: d.lastSeenAt?.toISOString() ?? null,
          sensorCount: sensorCounts.get(d.id) ?? 0,
        }))}
        zones={zones}
      />
    </div>
  );
}
