import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AlertCondition } from "@/db/schema";

export function isAlertConditionTriggered(
  condition: AlertCondition,
  value: number,
  threshold: number
): boolean {
  if (condition === "gt") return value > threshold;
  if (condition === "lt") return value < threshold;
  return false;
}

export function isCooldownElapsed(
  lastTriggeredAt: Date | null,
  cooldownMinutes: number,
  now = new Date()
): boolean {
  if (!lastTriggeredAt) return true;
  return now.getTime() - lastTriggeredAt.getTime() >= cooldownMinutes * 60_000;
}

async function sendWebhookNotification(
  webhookUrl: string,
  title: string,
  message: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (!/^https?:\/\//i.test(webhookUrl)) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const lower = webhookUrl.toLowerCase();
    if (lower.includes("discord.com/api/webhooks") || lower.includes("discordapp.com/api/webhooks")) {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: `**${title}**\n${message}` }),
        signal: controller.signal,
      });
    } else if (lower.includes("ntfy.sh") || lower.includes("/ntfy")) {
      await fetch(webhookUrl, {
        method: "POST",
        headers: {
          Title: title,
          Priority: "high",
          Tags: "seedling,warning",
        },
        body: message,
        signal: controller.signal,
      });
    } else {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, message, ...payload }),
        signal: controller.signal,
      });
    }
  } catch {
    // Non-fatal: webhook failures must never break telemetry ingestion
  } finally {
    clearTimeout(timer);
  }
}

export async function evaluateAlertsForReading(params: {
  sensorId: string;
  sensorLabel: string;
  unit: string;
  value: number;
  zoneName?: string | null;
}): Promise<number> {
  const db = getDb();
  const rules = await db
    .select()
    .from(schema.alertRules)
    .where(
      and(
        eq(schema.alertRules.sensorId, params.sensorId),
        eq(schema.alertRules.isEnabled, true)
      )
    );

  if (rules.length === 0) return 0;

  let triggeredCount = 0;
  const now = new Date();

  for (const rule of rules) {
    if (!isAlertConditionTriggered(rule.condition, params.value, rule.threshold)) {
      continue;
    }
    if (!isCooldownElapsed(rule.lastTriggeredAt, rule.cooldownMinutes, now)) {
      continue;
    }

    const opText = rule.condition === "gt" ? "ylitti rajan" : "alitti rajan";
    const zonePrefix = params.zoneName ? `${params.zoneName} · ` : "";
    const unitSuffix = params.unit ? ` ${params.unit}` : "";
    const message = `${zonePrefix}${params.sensorLabel}: ${params.value}${unitSuffix} ${opText} (${rule.threshold}${unitSuffix}).`;

    await db.insert(schema.alertEvents).values({
      ruleId: rule.id,
      sensorId: params.sensorId,
      triggeredValue: params.value,
      message,
    });

    await db
      .update(schema.alertRules)
      .set({ lastTriggeredAt: now })
      .where(eq(schema.alertRules.id, rule.id));

    triggeredCount += 1;

    if (rule.webhookUrl) {
      void sendWebhookNotification(rule.webhookUrl, `Verso-hälytys: ${rule.name}`, message, {
        ruleId: rule.id,
        sensorId: params.sensorId,
        value: params.value,
        threshold: rule.threshold,
        recordedAt: now.toISOString(),
      });
    }
  }

  return triggeredCount;
}
