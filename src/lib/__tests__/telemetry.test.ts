import { describe, expect, it } from "vitest";
import { inferSensorMetadata } from "../telemetry/sensor-meta";
import { isAlertConditionTriggered, isCooldownElapsed } from "../telemetry/alerts";

describe("Telemetry metadata and alert rules", () => {
  it("infers Finnish labels and units for known sensor keys", () => {
    expect(inferSensorMetadata("temperature")).toEqual({
      label: "Lämpötila",
      metricType: "temperature",
      unit: "°C",
    });
    expect(inferSensorMetadata("humidity").unit).toBe("%");
    expect(inferSensorMetadata("soil_moisture_2").metricType).toBe("soil_moisture");
    expect(inferSensorMetadata("light_state").metricType).toBe("relay_state");
    expect(inferSensorMetadata("co2").unit).toBe("ppm");
  });

  it("evaluates gt/lt alert thresholds and cooldowns accurately", () => {
    expect(isAlertConditionTriggered("gt", 31.2, 30)).toBe(true);
    expect(isAlertConditionTriggered("gt", 29.5, 30)).toBe(false);
    expect(isAlertConditionTriggered("lt", 16.0, 18)).toBe(true);
    expect(isAlertConditionTriggered("lt", 19.0, 18)).toBe(false);

    const now = new Date("2026-06-01T12:00:00Z");
    const tenMinAgo = new Date("2026-06-01T11:50:00Z");
    const twoHoursAgo = new Date("2026-06-01T10:00:00Z");

    expect(isCooldownElapsed(null, 60, now)).toBe(true);
    expect(isCooldownElapsed(tenMinAgo, 60, now)).toBe(false);
    expect(isCooldownElapsed(twoHoursAgo, 60, now)).toBe(true);
  });
});
