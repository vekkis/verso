"use client";

import React from "react";
import Link from "next/link";
import { Lock, Plus, Share2, Sprout } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./ProfileHeader.module.css";

interface ProfileHeaderProps {
  username: string;
  displayName: string;
  gardenTitle: string | null;
  bio: string | null;
  avatarColor: string;
  isPublicProfile: boolean;
  plantCount: number;
  isOwner: boolean;
  canEdit: boolean;
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "V"
  );
}

export function ProfileHeader({
  username,
  displayName,
  gardenTitle,
  bio,
  avatarColor,
  isPublicProfile,
  plantCount,
  isOwner,
  canEdit,
}: ProfileHeaderProps) {
  const { showToast } = useToast();

  const handleShare = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/${username}`
        : `/${username}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Puutarhan linkki (${url}) kopioitu!`, "success");
    } catch {
      showToast("Linkin kopiointi ei onnistunut.", "error");
    }
  };

  return (
    <section className={styles.header}>
      <div className={styles.identity}>
        <span className={styles.avatar} style={{ background: avatarColor }}>
          {initials(displayName)}
        </span>
        <div style={{ minWidth: 0 }}>
          <div className={styles.titleRow}>
            <h1>{gardenTitle || `${displayName} — Puutarha`}</h1>
            <span className={styles.handle}>@{username}</span>
          </div>
          {bio && <p className={styles.bio}>{bio}</p>}
          <div className={styles.metaRow}>
            <span className="badge badge-primary">
              <Sprout size={12} /> {plantCount} kasvia
            </span>
            {isOwner && !isPublicProfile && (
              <span className="badge badge-ochre">
                <Lock size={12} /> Yksityinen profiili
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleShare}
        >
          <Share2 size={15} />
          <span>Jaa linkki</span>
        </button>
        {canEdit && (
          <Link href="/kasvit/uusi" className="btn btn-primary btn-sm">
            <Plus size={16} />
            <span>Uusi kasvi</span>
          </Link>
        )}
      </div>
    </section>
  );
}
