import type { SensorMetricType } from "@/db/schema";

export interface SensorMeta {
  label: string;
  metricType: SensorMetricType;
  unit: string;
}

export function inferSensorMetadata(sensorKey: string): SensorMeta {
  const key = sensorKey.toLowerCase();

  if (key === "vpd" || key.endsWith("_vpd")) {
    return { label: "VPD (höyrynpainevaje)", metricType: "vpd", unit: "kPa" };
  }
  if (key.includes("water_temp")) {
    return { label: "Veden lämpötila", metricType: "temperature", unit: "°C" };
  }
  if (key.includes("soil_temp")) {
    return { label: "Mullan lämpötila", metricType: "temperature", unit: "°C" };
  }
  if (key.startsWith("temp") || key.includes("temperature")) {
    return {
      label: key === "temperature" || key === "temp" ? "Lämpötila" : `Lämpötila (${sensorKey})`,
      metricType: "temperature",
      unit: "°C",
    };
  }
  if (key.includes("soil_moisture") || key.includes("moisture") || key.startsWith("soil_")) {
    const suffix = sensorKey.replace(/^soil_moisture_?|^moisture_?|^soil_?/i, "");
    return {
      label: suffix ? `Maankosteus ${suffix}` : "Maankosteus",
      metricType: "soil_moisture",
      unit: "%",
    };
  }
  if (key.includes("humidity") || key === "rh" || key.startsWith("rh_")) {
    return {
      label: key === "humidity" || key === "rh" ? "Ilmankosteus" : `Ilmankosteus (${sensorKey})`,
      metricType: "humidity",
      unit: "%",
    };
  }
  if (key.includes("light_state") || key.includes("lamp_state") || key.includes("relay") || key.includes("fan_state")) {
    const label = key.includes("light") || key.includes("lamp")
      ? "Valon tila"
      : key.includes("fan")
        ? "Tuulettimen tila"
        : `Rele (${sensorKey})`;
    return { label, metricType: "relay_state", unit: "" };
  }
  if (key.includes("ppfd")) {
    return { label: "Valoteho (PPFD)", metricType: "light", unit: "µmol/m²s" };
  }
  if (key.includes("lux") || key.includes("light")) {
    return { label: "Valaistus", metricType: "light", unit: "lx" };
  }
  if (key.includes("co2")) {
    return { label: "CO₂", metricType: "co2", unit: "ppm" };
  }
  if (key === "ec" || key.endsWith("_ec")) {
    return { label: "EC (sähkönjohtavuus)", metricType: "ec", unit: "mS/cm" };
  }
  if (key === "ph" || key.endsWith("_ph")) {
    return { label: "pH", metricType: "ph", unit: "pH" };
  }
  if (key.includes("power") || key.endsWith("_w")) {
    return { label: "Tehonkulutus", metricType: "power", unit: "W" };
  }

  return { label: sensorKey, metricType: "custom", unit: "" };
}
