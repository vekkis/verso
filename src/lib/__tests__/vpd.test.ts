import { describe, expect, it } from "vitest";
import { calculateVpdKpa, getVpdStageLabel } from "../telemetry/vpd";

describe("VPD calculation", () => {
  it("computes accurate VPD using Tetens formula at 25C / 60% RH", () => {
    const vpd = calculateVpdKpa(25, 60);
    expect(vpd).toBeCloseTo(1.27, 2);
  });

  it("computes accurate VPD at 20C / 80% RH", () => {
    const vpd = calculateVpdKpa(20, 80);
    expect(vpd).toBeCloseTo(0.47, 2);
  });

  it("clamps humidity bounds cleanly", () => {
    expect(calculateVpdKpa(25, 115)).toBe(0);
    expect(calculateVpdKpa(25, -10)).toBeCloseTo(3.17, 2);
  });

  it("maps VPD ranges to Finnish growth stages", () => {
    expect(getVpdStageLabel(0.25).label).toContain("kostea");
    expect(getVpdStageLabel(0.6).label).toContain("Taimi");
    expect(getVpdStageLabel(1.0).label).toContain("Kasvu");
    expect(getVpdStageLabel(1.4).label).toContain("Kukinta");
    expect(getVpdStageLabel(2.1).label).toContain("kuiva");
  });
});
