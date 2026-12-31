export interface VpdStageInfo {
  label: string;
  description: string;
  tone: "cool" | "good" | "warm" | "alert";
}

/**
 * Computes Vapor Pressure Deficit (kPa) using the Tetens equation.
 */
export function calculateVpdKpa(tempC: number, humidityPct: number): number {
  const clampedRh = Math.min(100, Math.max(0, humidityPct));
  const svp = 0.6108 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  const vpd = svp * (1 - clampedRh / 100);
  return Math.round(Math.max(0, vpd) * 100) / 100;
}

export function getVpdStageLabel(vpdKpa: number): VpdStageInfo {
  if (vpdKpa < 0.4) {
    return {
      label: "Liian kostea",
      description: "Haihdunta heikkoa — lisää ilmankiertoa homeen välttämiseksi.",
      tone: "cool",
    };
  }
  if (vpdKpa < 0.8) {
    return {
      label: "Taimivaihe / idätys",
      description: "Lempeä ympäristö pienille taimille ja pistokkaille.",
      tone: "good",
    };
  }
  if (vpdKpa <= 1.2) {
    return {
      label: "Kasvuvaihe (optimi)",
      description: "Tasapainoinen veden ja ravinteiden otto lehtivaiheessa.",
      tone: "good",
    };
  }
  if (vpdKpa <= 1.6) {
    return {
      label: "Kukinta & sato",
      description: "Tehokas haihdunta kukkiville ja hedelmää tekeville kasveille.",
      tone: "warm",
    };
  }
  return {
    label: "Liian kuiva",
    description: "Kasvi voi sulkea ilmaraot — nosta kosteutta tai laske lämpöä.",
    tone: "alert",
  };
}
