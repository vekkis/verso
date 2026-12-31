"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Cpu, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { HardwareType } from "@/db/schema";
import { formatRelativeTimeFi } from "@/lib/labels";
import { useToast } from "@/components/ui/ToastProvider";

interface DeviceItem {
  id: string;
  name: string;
  deviceKey: string;
  hardwareType: HardwareType;
  zoneId: string | null;
  zoneName: string | null;
  apiTokenPrefix: string;
  firmwareVersion: string | null;
  lastSeenAt: string | null;
  batteryPct: number | null;
  rssiDbm: number | null;
  isActive: boolean;
  sensorCount: number;
}

export function DevicesAdminClient({
  devices,
  zones,
}: {
  devices: DeviceItem[];
  zones: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const [hardwareType, setHardwareType] = useState<HardwareType>("esp32");
  const [creating, setCreating] = useState(false);

  const [revealedToken, setRevealedToken] = useState<{
    deviceName: string;
    deviceKey: string;
    apiToken: string;
  } | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://palvelin:3000";

  const createDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/v1/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          zoneId: zoneId || null,
          hardwareType,
        }),
      });
      const data = (await res.json()) as {
        device?: { name: string; deviceKey: string };
        apiToken?: string;
        error?: string;
      };
      if (!res.ok || !data.apiToken || !data.device) {
        showToast(data.error ?? "Laitteen luonti epäonnistui.", "error");
      } else {
        setRevealedToken({
          deviceName: data.device.name,
          deviceKey: data.device.deviceKey,
          apiToken: data.apiToken,
        });
        setName("");
        showToast("Laite lisätty — kopioi API-avain talteen!", "success");
        router.refresh();
      }
    } finally {
      setCreating(false);
    }
  };

  const rotateToken = async (device: DeviceItem) => {
    if (!window.confirm(`Vaihdetaanko laitteen "${device.name}" API-avain? Vanha avain lakkaa toimimasta.`)) {
      return;
    }
    const res = await fetch(`/api/v1/devices/${device.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rotateToken: true }),
    });
    const data = (await res.json()) as { apiToken?: string };
    if (res.ok && data.apiToken) {
      setRevealedToken({
        deviceName: device.name,
        deviceKey: device.deviceKey,
        apiToken: data.apiToken,
      });
      showToast("Uusi API-avain luotu!", "success");
      router.refresh();
    }
  };

  const deleteDevice = async (device: DeviceItem) => {
    if (!window.confirm(`Poistetaanko laite "${device.name}" ja kaikki sen mittaushistoria?`)) {
      return;
    }
    const res = await fetch(`/api/v1/devices/${device.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Laite poistettu.", "info");
      router.refresh();
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Kopioitu leikepöydälle!", "success");
    } catch {
      showToast("Kopiointi epäonnistui.", "error");
    }
  };

  const curlExample = revealedToken
    ? `curl -X POST ${origin}/api/v1/telemetry \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${revealedToken.apiToken}" \\
  -d '{"readings":{"temperature":25.4,"humidity":61.5,"soil_moisture_1":52,"light_state":1}}'`
    : "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <Link
        href="/asetukset"
        className="muted"
        style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.88rem" }}
      >
        <ArrowLeft size={14} /> Takaisin asetuksiin
      </Link>

      {/* One-time token reveal */}
      {revealedToken && (
        <section className="card card-padded" style={{ background: "var(--primary-soft)" }}>
          <h2 style={{ color: "var(--primary)", marginBottom: 6 }}>
            Uusi API-avain: {revealedToken.deviceName}
          </h2>
          <p style={{ margin: "0 0 12px", fontSize: "0.9rem" }}>
            Tallenna tämä avain laitteeseen nyt — turvallisuussyistä sitä ei näytetä
            uudelleen.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 12 }}>
            <code className="code-block" style={{ padding: "8px 12px", flex: 1 }}>
              {revealedToken.apiToken}
            </code>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => copy(revealedToken.apiToken)}
            >
              <Copy size={14} /> Kopioi avain
            </button>
          </div>
          <div className="field-hint" style={{ marginBottom: 6 }}>
            MQTT-aihe (jos profiili <code>mqtt</code> käytössä):{" "}
            <span className="font-mono">verso/{revealedToken.deviceKey}/telemetry</span>
          </div>
          <pre className="code-block">{curlExample}</pre>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => copy(curlExample)}
            >
              <Copy size={14} /> Kopioi testikomento
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setRevealedToken(null)}
            >
              Sulje
            </button>
          </div>
        </section>
      )}

      {/* Add device */}
      <form className="card card-padded" onSubmit={createDevice}>
        <h2 style={{ marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
          <Plus size={18} /> Lisää anturilaite
        </h2>
        <div className="form-grid" style={{ alignItems: "end" }}>
          <div className="field">
            <label htmlFor="dev-name">Laitteen nimi *</label>
            <input
              id="dev-name"
              className="input"
              required
              placeholder="esim. Teltta ESP32"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="dev-zone">Kasvatusalue</label>
            <select
              id="dev-zone"
              className="select"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
            >
              <option value="">Ei aluetta</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="dev-hw">Laitetyyppi</label>
            <select
              id="dev-hw"
              className="select"
              value={hardwareType}
              onChange={(e) => setHardwareType(e.target.value as HardwareType)}
            >
              <option value="esp32">ESP32</option>
              <option value="raspberry_pi">Raspberry Pi</option>
              <option value="other">Muu</option>
            </select>
          </div>
          <div>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              Luo laite & avain
            </button>
          </div>
        </div>
      </form>

      {/* Device list */}
      <section className="card card-padded">
        <h2 style={{ marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
          <Cpu size={18} /> Rekisteröidyt laitteet ({devices.length})
        </h2>
        {devices.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Ei vielä laitteita. Lisää ensimmäinen ESP32 tai Raspberry Pi yllä.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {devices.map((d) => {
              const online =
                d.lastSeenAt != null &&
                Date.now() - new Date(d.lastSeenAt).getTime() <= 15 * 60_000;
              return (
                <div
                  key={d.id}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    padding: "14px",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border)",
                    background: "var(--bg)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong>{d.name}</strong>
                      <span className={online ? "badge badge-moss" : "badge"}>
                        {online ? "Yhdistetty" : "Odottaa dataa"}
                      </span>
                      <span className="badge font-mono">{d.apiTokenPrefix}…</span>
                    </div>
                    <div className="field-hint" style={{ marginTop: 4 }}>
                      Avain: <span className="font-mono">{d.deviceKey}</span> · Alue:{" "}
                      {d.zoneName ?? "—"} · Antureita: {d.sensorCount} · Viimeksi:{" "}
                      {formatRelativeTimeFi(d.lastSeenAt)}
                      {d.rssiDbm != null ? ` · Wi-Fi ${d.rssiDbm} dBm` : ""}
                      {d.batteryPct != null ? ` · Akku ${d.batteryPct}%` : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => rotateToken(d)}
                    >
                      <RefreshCw size={14} /> Uusi avain
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => deleteDevice(d)}
                    >
                      <Trash2 size={14} /> Poista
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Integration hints */}
      <section className="card card-padded">
        <h2 style={{ marginBottom: 10 }}>Pikaohje ESP32 / Raspberry Pi -lähetykseen</h2>
        <p className="muted" style={{ marginTop: 0, fontSize: "0.9rem" }}>
          Valmiit esimerkkiskriptit löytyvät repositorion kansiosta{" "}
          <span className="font-mono">examples/iot/</span> (MicroPython, Arduino
          ESP32 ja Raspberry Pi). Kun laite lähettää sekä{" "}
          <span className="font-mono">temperature</span> että{" "}
          <span className="font-mono">humidity</span>, Verso laskee VPD-arvon
          automaattisesti.
        </p>
        <pre className="code-block">{`HTTP POST ${origin}/api/v1/telemetry
Authorization: Bearer vrs_...
Content-Type: application/json

{
  "readings": {
    "temperature": 25.4,
    "humidity": 61.5,
    "soil_moisture_1": 48.0,
    "light_state": 1
  }
}

MQTT (valinnainen profiili mqtt):
  Aihe (JSON):  verso/<device_key>/telemetry
  Aihe (arvo):  verso/<device_key>/sensor/<sensor_key>`}</pre>
      </section>
    </div>
  );
}
