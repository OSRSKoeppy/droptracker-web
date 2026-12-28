"use client";

/**
 * The X on a player's own profile that undoes the plugin's "Send Player Model"
 * button. That button pins one outfit; until it is reset, the profile ignores
 * every later outfit, and the plugin has no way to take it back.
 *
 * Shown only to the account's owner. The page is cached and the same for
 * everyone, so ownership is decided here; the backend checks it again.
 */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { resetPinnedModel } from "@/app/(site)/player-model-actions";
import { useT } from "@/lib/i18n/areas/players";
import { useMe } from "@/lib/use-me";

export function CharacterResetButton({ playerId }: { playerId: number }) {
  const t = useT();
  const me = useMe();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!me?.players.some((p) => p.id === playerId)) return null;

  function reset() {
    setFailed(false);
    startTransition(async () => {
      const { ok } = await resetPinnedModel(playerId).catch(() => ({ ok: false }));
      // The refreshed profile is no longer pinned, which unmounts this.
      if (ok) router.refresh();
      else setFailed(true);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAsking((v) => !v);
          setFailed(false);
        }}
        aria-expanded={asking}
        aria-label={t("Remove saved character model")}
        title={t("Remove saved character model")}
        className="text-osrs-parchment-dark/70 hover:text-osrs-gold-bright absolute top-0 right-0 flex size-8 items-center justify-center transition-colors"
      >
        <svg viewBox="0 0 16 16" aria-hidden className="size-3.5">
          <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {asking && (
        <div className="border-osrs-bronze/40 mx-3 mb-3 space-y-2 rounded border p-2.5 text-xs">
          <p className="text-osrs-parchment-dark/80">
            {t("Remove the character you sent from the plugin? Your profile will show your latest outfit again.")}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={reset}
              disabled={pending}
              className="border-osrs-gold/50 text-osrs-gold-bright hover:bg-osrs-bronze/20 rounded border px-2 py-1 transition-colors disabled:opacity-60"
            >
              {pending ? t("Removing…") : t("Remove")}
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              disabled={pending}
              className="text-osrs-parchment-dark/70 hover:text-osrs-parchment px-2 py-1 transition-colors disabled:opacity-60"
            >
              {t("Cancel")}
            </button>
          </div>
          {failed && (
            <p role="alert" className="text-osrs-parchment-dark/80">
              {t("Could not remove it. Try again.")}
            </p>
          )}
        </div>
      )}
    </>
  );
}
