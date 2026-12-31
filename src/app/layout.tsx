import type { Metadata, Viewport } from "next";
import {
  Fraunces,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import { and, desc, eq, isNull, count } from "drizzle-orm";
import "@/styles/tokens.css";
import "@/styles/global.css";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { AppShell, type QuickPlantOption } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Verso — Kotipuutarha & Kasvatusteltta",
    template: "%s | Verso",
  },
  description:
    "Itse hostattava kotipuutarhan kasvupäiväkirja, lajikekirjasto ja kasvatusteltan anturiseuranta.",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#1f4e3d",
  width: "device-width",
  initialScale: 1,
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('verso-theme');
    if (stored === 'dark' || stored === 'light') {
      document.documentElement.setAttribute('data-theme', stored);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  let quickPlants: QuickPlantOption[] = [];
  let activeAlertCount = 0;

  try {
    const db = getDb();
    if (user && (user.role === "admin" || user.role === "gardener")) {
      quickPlants = await db
        .select({
          id: schema.plants.id,
          slug: schema.plants.slug,
          name: schema.plants.name,
        })
        .from(schema.plants)
        .orderBy(desc(schema.plants.updatedAt))
        .limit(80);
    }

    if (user) {
      const [{ value }] = await db
        .select({ value: count() })
        .from(schema.alertEvents)
        .where(isNull(schema.alertEvents.acknowledgedAt));
      activeAlertCount = value;
    } else {
      const [{ value }] = await db
        .select({ value: count() })
        .from(schema.alertEvents)
        .innerJoin(
          schema.sensors,
          eq(schema.alertEvents.sensorId, schema.sensors.id)
        )
        .innerJoin(schema.zones, eq(schema.sensors.zoneId, schema.zones.id))
        .where(
          and(
            isNull(schema.alertEvents.acknowledgedAt),
            eq(schema.zones.isPublic, true),
            eq(schema.zones.isPublicTelemetry, true)
          )
        );
      activeAlertCount = value;
    }
  } catch {
    // Allow shell to render gracefully before DB is ready
  }

  return (
    <html
      lang="fi"
      suppressHydrationWarning
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ToastProvider>
          <AppShell
            user={user}
            quickPlants={quickPlants}
            activeAlertCount={activeAlertCount}
          >
            {children}
          </AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
