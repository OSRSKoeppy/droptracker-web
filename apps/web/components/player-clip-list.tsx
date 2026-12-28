"use client";

/** The owner's list of recorder clips. Watching happens on its own page
 *  (/clips/{id}), which loads the 3D viewer; nothing heavy loads here. */
import { useState, useTransition } from "react";
import type { PlayerClips } from "@droptracker/api-types";
import { deleteClip } from "@/app/(site)/(dashboard)/dashboard/clips/actions";
import { LocalTime } from "@/components/local-time";
import { Alert, Button, EmptyState } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";
import { useT } from "@/lib/i18n/areas/account";
import { clipLength, clipTitle } from "@/lib/player-clips";

export function PlayerClipList({ initial }: { initial: PlayerClips }) {
  const t = useT();
  const [clips, setClips] = useState(initial.clips);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const remove = (id: string) => {
    setError(null);
    startTransition(async () => {
      try {
        await deleteClip(id);
        setClips((all) => all.filter((c) => c.id !== id));
        setConfirming(null);
      } catch (err) {
        setError(getErrorMessage(err, t("Couldn't delete the clip. Please try again.")));
      }
    });
  };

  if (clips.length === 0)
    return (
      <EmptyState
        title={t("No clips yet")}
        hint={t(
          "Turn on video clips on the Recorder tab of the DropTracker plugin. Your clips show up here after they are recorded.",
        )}
      />
    );

  return (
    <div className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      <p className="text-osrs-parchment-dark/70 text-sm">
        {t("Your own recordings: {used} of {max}. Delete one to make room for another.", {
          used: clips.filter((c) => c.custom).length,
          max: initial.custom_max,
        })}{" "}
        {t("Clips of achievements: the newest {max} are kept.", { max: initial.automatic_max })}
      </p>
      <ul className="divide-osrs-bronze/20 divide-y">
        {clips.map((c) => {
          const title = clipTitle(c) ?? t("Recorded clip");
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="text-osrs-parchment truncate font-medium" title={title}>
                  {title}
                </p>
                <p className="text-osrs-parchment-dark/70 text-xs tabular-nums">
                  <LocalTime unix={Math.floor(Date.parse(c.created_at) / 1000)} /> ·{" "}
                  {clipLength(c.seconds)}
                </p>
              </div>
              {confirming === c.id ? (
                <span className="flex items-center gap-2 text-sm">
                  <span>{t("Delete this clip for good?")}</span>
                  <Button
                    size="xs"
                    variant="danger"
                    disabled={pending}
                    onClick={() => remove(c.id)}
                  >
                    {pending ? t("Deleting…") : t("Delete")}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => setConfirming(null)}
                  >
                    {t("Cancel")}
                  </Button>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {/* A plain link: the viewer is a page of its own, outside the app router. */}
                  <a
                    href={`/clips/${c.id}`}
                    aria-label={t("Watch {clip}", { clip: title })}
                    className="bg-osrs-bronze hover:bg-osrs-gold hover:text-osrs-brown-dark rounded px-3 py-1.5 text-sm font-medium"
                  >
                    {t("Watch")}
                  </a>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={t("Delete {clip}", { clip: title })}
                    disabled={pending}
                    onClick={() => setConfirming(c.id)}
                  >
                    {t("Delete")}
                  </Button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
