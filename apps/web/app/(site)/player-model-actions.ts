"use server";

import { revalidateTag } from "next/cache";
import { api, playerCacheTag } from "@/lib/api";

/** Server Action: stop showing the outfit sent from the plugin on one of the
 * caller's own profiles. The backend checks that the account is theirs. */
export async function resetPinnedModel(playerId: number): Promise<{ ok: boolean }> {
  try {
    await api.resetMyPinnedModel(playerId);
  } catch {
    return { ok: false };
  }
  // The public profile read is cached, and it carries the outfit.
  revalidateTag(playerCacheTag(playerId));
  return { ok: true };
}
