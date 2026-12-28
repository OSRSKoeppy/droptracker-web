/** Totals for /admin/clips: uploads, disk, videos and the rented machines. */
import type { AdminClipsOverview, ClipMachines } from "@droptracker/api-types";
import { UsageColumnChart } from "@/components/admin/usage-column-chart";
import { LocalTime } from "@/components/local-time";
import { Alert, StatTile } from "@/components/ui";
import { formatBytes } from "@/lib/format";

const n = (value: number) => value.toLocaleString("en-US");
const usd = (value: number) => (value > 0 && value < 0.01 ? "under $0.01" : `$${value.toFixed(2)}`);
const unix = (iso: string) => Math.floor(Date.parse(iso) / 1000);

/** 5400 -> "1 h 30 min"; machines run for seconds at a time. */
export function runningTime(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const CLIP_VIDEO_REASON = {
  post: "clan post",
  request: "player asked",
  tester: "tester",
} as const;

const HEADING = "text-osrs-gold mb-3 text-lg font-bold";
const SMALL = "text-osrs-parchment-dark/60 text-xs";

export function ClipsOverview({ data }: { data: AdminClipsOverview }) {
  const { clips, disk, videos, posts } = data;
  const used = disk.recordings + disk.playable + disk.videos;
  const underWay = videos.statuses.preparing! + videos.statuses.queued! + videos.statuses.rendering!;

  return (
    <>
      <section>
        <h2 className={HEADING}>Uploads</h2>
        <dl className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Clips" value={n(clips.total)} hint={`${n(clips.custom)} made by hand`} />
          <StatTile label="Players" value={n(clips.players)} />
          <StatTile
            label="Disk used"
            value={formatBytes(used)}
            hint={`recordings ${formatBytes(disk.recordings)}, playable ${formatBytes(disk.playable)}, videos ${formatBytes(disk.videos)}`}
          />
          <StatTile
            label="Disk free"
            value={disk.free === null ? "unknown" : formatBytes(disk.free)}
            hint={
              disk.converting
                ? `${n(disk.converting)} being prepared`
                : "uploads stop below 20 GB"
            }
          />
        </dl>
        <UsageColumnChart
          title="Clips per day"
          granularity="day"
          valueLabel="clips"
          points={data.days.map((d) => ({
            t: unix(`${d.date}T00:00:00Z`),
            value: d.clips,
            details: [
              ["uploaded", formatBytes(d.bytes)],
              ["videos made", n(d.videos)],
            ],
          }))}
        />
        {data.top_players.length > 0 && (
          <p className={`${SMALL} mt-3`}>
            Most clips:{" "}
            {data.top_players
              .map((p) => `${p.player_name ?? p.player_id} (${n(p.clips)}, ${formatBytes(p.bytes)})`)
              .join(", ")}
          </p>
        )}
      </section>

      <section>
        <h2 className={HEADING}>Videos</h2>
        {!videos.enabled && (
          <Alert variant="info" className="mb-4">
            Making videos on our side is not switched on yet. Players can still download one from
            their browser.
          </Alert>
        )}
        <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label="Made"
            value={n(videos.statuses.done!)}
            hint={
              videos.average_seconds === null
                ? undefined
                : `about ${videos.average_seconds} s and ${formatBytes(videos.average_bytes ?? 0)} each`
            }
          />
          <StatTile
            label="Under way"
            value={n(underWay)}
            hint={`${videos.statuses.preparing} preparing, ${videos.statuses.queued} queued, ${videos.statuses.rendering} rendering`}
          />
          <StatTile label="Failed" value={n(videos.statuses.failed!)} />
          <StatTile
            label="Added to Discord posts"
            value={n(posts.sent)}
            hint={`${n(posts.waiting + posts.matched)} waiting, ${n(posts.expired)} had no clip, ${n(posts.failed)} failed`}
          />
        </dl>
        <p className={SMALL}>
          Asked for by: clan posts {n(videos.reasons.post!)}, players {n(videos.reasons.request!)},
          tester uploads {n(videos.reasons.tester!)}.
        </p>
        {videos.recent.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className={`${SMALL} text-left`}>
                <tr>
                  {["Asked", "Player", "For", "Status", "Took", "Size"].map((h) => (
                    <th key={h} className="py-1 pr-4 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-osrs-bronze/20 divide-y tabular-nums">
                {videos.recent.map((v) => (
                  <tr key={v.id}>
                    <td className="py-1.5 pr-4 whitespace-nowrap">
                      {v.created_at && <LocalTime unix={unix(v.created_at)} />}
                    </td>
                    <td className="py-1.5 pr-4">{v.player_name ?? v.player_id}</td>
                    <td className="py-1.5 pr-4">{CLIP_VIDEO_REASON[v.reason]}</td>
                    <td className="py-1.5 pr-4">
                      {v.status}
                      {v.error && <span className={SMALL}> {v.error}</span>}
                    </td>
                    <td className="py-1.5 pr-4">{v.seconds === null ? "" : `${v.seconds} s`}</td>
                    <td className="py-1.5 pr-4">{v.bytes === null ? "" : formatBytes(v.bytes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data.fly && <Machines fly={data.fly} />}
    </>
  );
}

function Machines({ fly }: { fly: ClipMachines }) {
  const [now, before] = fly.months;
  return (
    <section>
      <h2 className={HEADING}>Fly.io machines</h2>
      <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Estimated this month"
          value={usd(now ? now.usd : 0)}
          hint={`plus about ${usd(fly.idle_usd_month)} a month for the stopped machines' disks`}
        />
        <StatTile
          label="Running time this month"
          value={runningTime(now?.seconds ?? 0)}
          hint={`${n(now?.runs ?? 0)} starts`}
        />
        <StatTile
          label="Last month"
          value={usd(before ? before.usd : 0)}
          hint={runningTime(before?.seconds ?? 0)}
        />
        <StatTile label="Assumed price" value={`$${fly.hourly_usd}/h`} hint="per running machine" />
      </dl>
      <ul className="space-y-1 text-sm">
        {fly.machines.map((m) => (
          <li key={m.id}>
            <span className="font-medium">{m.name || m.id}</span>{" "}
            <span className={m.state === "started" ? "text-osrs-green" : "text-osrs-parchment-dark/70"}>
              {m.state}
            </span>{" "}
            <span className={SMALL}>
              {[m.region, m.cpus && `${m.cpus} CPUs`, m.memory_mb && `${m.memory_mb / 1024} GB`]
                .filter(Boolean)
                .join(", ")}
            </span>
          </li>
        ))}
      </ul>
      <p className={`${SMALL} mt-3`}>
        Fly has no documented way to read the bill, so this is running time × the assumed price. It leaves
        out data sent and any free allowance. The real amount is on{" "}
        <a
          href="https://fly.io/dashboard/personal/billing"
          target="_blank"
          rel="noreferrer"
          className="text-osrs-gold-bright hover:underline"
        >
          Fly&apos;s billing page
        </a>
        .{" "}
        {fly.checked_at && (
          <>
            Machines last checked <LocalTime unix={unix(fly.checked_at)} />.
          </>
        )}
      </p>
    </section>
  );
}
