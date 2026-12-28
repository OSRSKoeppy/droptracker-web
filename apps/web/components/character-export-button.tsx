"use client";

/** Saves the character shown in the viewer as a PNG. See lib/character-export.ts. */
import { useState } from "react";

import { characterFileName, renderCharacterPng } from "@/lib/character-export";
import { useT } from "@/lib/i18n/areas/players";

export function CharacterExportButton({
  playerId,
  fingerprint,
  hasPet = false,
  playerName,
}: {
  playerId: number;
  fingerprint: string;
  hasPet?: boolean;
  /** Names the saved file. */
  playerName?: string | null;
}) {
  const t = useT();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function save() {
    setState("busy");
    try {
      const base = `/api/models/${playerId}/${fingerprint}`;
      const blob = await renderCharacterPng(base, hasPet ? `${base}-pet` : null);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = characterFileName(playerName);
      a.click();
      // Not at once: some mobile browsers read the URL after click() returns.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="mt-2 text-center">
      <button
        type="button"
        onClick={save}
        disabled={state === "busy"}
        title={t("Save this character as a PNG with a transparent background")}
        className="border-osrs-bronze/40 text-osrs-parchment-dark/70 hover:text-osrs-gold-bright hover:border-osrs-gold/50 rounded border px-2.5 py-1 text-xs transition-colors disabled:opacity-60"
      >
        {state === "busy" ? t("Saving image…") : t("Save image")}
      </button>
      {state === "failed" && (
        <p role="alert" className="text-osrs-parchment-dark/60 mt-1 text-xs">
          {t("Could not save the image. Try again.")}
        </p>
      )}
    </div>
  );
}
