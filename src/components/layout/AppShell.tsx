"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sprout,
  ThermometerSun,
  BookOpen,
  Settings,
  Plus,
  LogIn,
  LogOut,
  Users,
  Cpu,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/labels";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { QuickLogSheet } from "@/components/ui/QuickLogSheet";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./AppShell.module.css";

export interface QuickPlantOption {
  id: string;
  slug: string;
  name: string;
}

interface AppShellProps {
  user: SessionUser | null;
  quickPlants: QuickPlantOption[];
  activeAlertCount: number;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "V";
}

export function AppShell({
  user,
  quickPlants,
  activeAlertCount,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [quickLogOpen, setQuickLogOpen] = useState(false);

  const canWrite = user?.role === "admin" || user?.role === "gardener";
  const isAdmin = user?.role === "admin";
  const gardenHref = user ? `/${user.username}` : "/";

  const isActive = (href: string) => {
    if (href === gardenHref) {
      return (
        pathname === gardenHref ||
        pathname === "/" ||
        pathname.startsWith("/kasvit")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) {
      showToast("Olet kirjautunut ulos.", "info");
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className={styles.shell}>
      {/* Mobile top bar */}
      <header className={`${styles.topbar} no-print`}>
        <Link href={gardenHref} className={styles.brand}>
          <img
            src="/icons/icon.svg"
            alt="Verso"
            className={styles.brandMark}
            width={30}
            height={30}
          />
          <span>Verso</span>
        </Link>
        <div className={styles.topbarActions}>
          <ThemeToggle />
          {user ? (
            <Link
              href="/asetukset"
              className={styles.userAvatar}
              style={{ background: user.avatarColor }}
              title={`${user.displayName} (@${user.username})`}
            >
              {getInitials(user.displayName)}
            </Link>
          ) : (
            <Link href="/kirjaudu" className="btn btn-secondary btn-sm">
              <LogIn size={15} />
              <span>Kirjaudu</span>
            </Link>
          )}
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className={`${styles.sidebar} no-print`}>
        <div className={styles.sidebarHeader}>
          <div>
            <Link href={gardenHref} className={styles.brand}>
              <img
                src="/icons/icon.svg"
                alt="Verso"
                className={styles.brandMark}
                width={30}
                height={30}
              />
              <span>Verso</span>
            </Link>
            <p className={styles.sidebarTagline}>Kotipuutarha & teltta</p>
          </div>
          <ThemeToggle />
        </div>

        <nav className={styles.navList} aria-label="Päävalikko">
          <Link
            href={gardenHref}
            className={`${styles.navLink} ${isActive(gardenHref) ? styles.navLinkActive : ""}`}
          >
            <Sprout size={19} />
            <span>{user ? "Oma puutarha" : "Etusivu"}</span>
          </Link>
          {user && (
            <Link
              href="/alueet"
              className={`${styles.navLink} ${isActive("/alueet") ? styles.navLinkActive : ""}`}
            >
              <ThermometerSun size={19} />
              <span>Alueet & anturit</span>
              {activeAlertCount > 0 && (
                <span className={styles.navBadge}>{activeAlertCount}</span>
              )}
            </Link>
          )}
          <Link
            href="/lajikkeet"
            className={`${styles.navLink} ${isActive("/lajikkeet") ? styles.navLinkActive : ""}`}
          >
            <BookOpen size={19} />
            <span>Lajikekirjasto</span>
          </Link>
          {user && (
            <Link
              href="/asetukset"
              className={`${styles.navLink} ${pathname === "/asetukset" ? styles.navLinkActive : ""}`}
            >
              <Settings size={19} />
              <span>Tili & asetukset</span>
            </Link>
          )}
          {canWrite && (
            <Link
              href="/asetukset/laitteet"
              className={`${styles.navLink} ${pathname === "/asetukset/laitteet" ? styles.navLinkActive : ""}`}
            >
              <Cpu size={19} />
              <span>IoT-laitteet</span>
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/asetukset/kayttajat"
              className={`${styles.navLink} ${pathname === "/asetukset/kayttajat" ? styles.navLinkActive : ""}`}
            >
              <Users size={19} />
              <span>Käyttäjät & kutsut</span>
            </Link>
          )}
        </nav>

        {canWrite && (
          <button
            type="button"
            className={`btn btn-primary ${styles.sidebarQuickBtn}`}
            onClick={() => setQuickLogOpen(true)}
          >
            <Plus size={18} />
            <span>Pikakirjaus</span>
          </button>
        )}

        <div className={styles.sidebarFooter}>
          {user ? (
            <>
              <div className={styles.userCard}>
                <span
                  className={styles.userAvatar}
                  style={{ background: user.avatarColor }}
                >
                  {getInitials(user.displayName)}
                </span>
                <div className={styles.userInfo}>
                  <div className={styles.userName}>{user.displayName}</div>
                  <div className={styles.userRole}>
                    @{user.username} · {ROLE_LABELS[user.role]}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                <span>Kirjaudu ulos</span>
              </button>
            </>
          ) : (
            <Link href="/kirjaudu" className="btn btn-secondary">
              <LogIn size={16} />
              <span>Kirjaudu sisään</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Main page content */}
      <main className={styles.main}>{children}</main>

      {/* Mobile bottom navigation */}
      <nav className={`${styles.bottomNav} no-print`} aria-label="Mobiilivalikko">
        <Link
          href={gardenHref}
          className={`${styles.bottomLink} ${isActive(gardenHref) ? styles.bottomLinkActive : ""}`}
        >
          <Sprout size={20} />
          <span>{user ? "Puutarha" : "Verso"}</span>
        </Link>
        <Link
          href={user ? "/alueet" : "/lajikkeet"}
          className={`${styles.bottomLink} ${isActive(user ? "/alueet" : "/lajikkeet") ? styles.bottomLinkActive : ""}`}
        >
          {user ? <ThermometerSun size={20} /> : <BookOpen size={20} />}
          {user && activeAlertCount > 0 && (
            <span className={styles.alertDot}>{activeAlertCount}</span>
          )}
          <span>{user ? "Alueet" : "Lajikkeet"}</span>
        </Link>

        {canWrite ? (
          <button
            type="button"
            className={styles.fabButton}
            onClick={() => setQuickLogOpen(true)}
            aria-label="Avaa pikakirjaus"
          >
            <span className={styles.fabCircle}>
              <Plus size={22} />
            </span>
            <span>Kirjaa</span>
          </button>
        ) : (
          <Link
            href="/kirjaudu"
            className={styles.fabButton}
            aria-label="Kirjaudu sisään"
          >
            <span className={styles.fabCircle}>
              <LogIn size={19} />
            </span>
            <span>Kirjaudu</span>
          </Link>
        )}

        <Link
          href="/lajikkeet"
          className={`${styles.bottomLink} ${isActive("/lajikkeet") ? styles.bottomLinkActive : ""}`}
        >
          <BookOpen size={20} />
          <span>Lajikkeet</span>
        </Link>

        <Link
          href={user ? "/asetukset" : "/kirjaudu"}
          className={`${styles.bottomLink} ${isActive("/asetukset") || isActive("/kirjaudu") ? styles.bottomLinkActive : ""}`}
        >
          {user ? <Settings size={20} /> : <LogIn size={20} />}
          <span>{user ? "Asetukset" : "Tili"}</span>
        </Link>
      </nav>

      {canWrite && (
        <QuickLogSheet
          open={quickLogOpen}
          onClose={() => setQuickLogOpen(false)}
          plants={quickPlants}
        />
      )}
    </div>
  );
}
