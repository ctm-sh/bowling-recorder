import Link from "next/link";
import { tierLabel } from "@/components/TierBadge";
import { formatDateLong } from "@/lib/format";
import type { memberInsights } from "@/lib/insights";
import { Icon } from "./Icon";
import { List, ListRow, SectionTitle, secondaryButton, Stat, Tag } from "./ui";

type Insights = ReturnType<typeof memberInsights>;

function pct(wins: number, losses: number) {
  return wins + losses === 0 ? null : Math.round((wins / (wins + losses)) * 100);
}

function recordText({ wins, losses, draws }: { wins: number; losses: number; draws: number }) {
  return `${wins}승 ${losses}패${draws > 0 ? ` ${draws}무` : ""}`;
}

// 에버·폼·승률·상대 전적·최근 게임. 운영진 회원 상세와 회원 "내 기록"에서 함께 쓴다.
export function MemberInsights({
  avg,
  recentAvg,
  recentGames,
  recentN,
  insights,
  legacy,
  nameOf,
  tierOf,
  profileHref,
}: {
  avg: number | null;
  games: number;
  recentAvg: number | null;
  recentGames: number;
  recentN: number;
  insights: Insights;
  /** 엑셀에서 가져온 이전 기록 (오래된 순) */
  legacy: number[];
  nameOf: (memberId: string) => string;
  tierOf: (memberId: string) => number | null;
  /** 상대 이름을 누르면 갈 곳 (없으면 링크 없음) */
  profileHref?: (memberId: string) => string;
}) {
  const form = avg !== null && recentAvg !== null ? recentAvg - avg : null;
  const { win, opponents, byTier, allGames } = insights;
  const signed = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n).toFixed(1)}`;
  const shown = allGames.slice(0, 10);
  const more = allGames.slice(10);

  // 오래된 순 전체 점수: 엑셀 이전 기록 → 앱 게임
  const timeline = [...legacy, ...[...allGames].reverse().map((g) => g.score)];
  const best = timeline.length ? Math.max(...timeline) : null;
  const recent = timeline.slice(-recentN);
  const vsTotal = opponents.reduce(
    (s, o) => ({ wins: s.wins + o.wins, losses: s.losses + o.losses, draws: s.draws + o.draws }),
    { wins: 0, losses: 0, draws: 0 },
  );
  const vsPct = pct(vsTotal.wins, vsTotal.losses);

  return (
    <>
      <section className="grid grid-cols-2 gap-x-4 gap-y-6">
        <Stat
          label="전체 에버"
          value={avg === null ? "—" : avg.toFixed(1)}
          note={best !== null ? `최고 ${best}` : undefined}
        />
        <Stat
          label={`최근 ${Math.min(recentN, recentGames)}게임`}
          value={recentAvg === null ? "—" : recentAvg.toFixed(1)}
          note={form !== null && Math.abs(form) >= 0.05 ? `전체보다 ${signed(form)}` : undefined}
        />
        <Stat
          label="승률"
          value={win.rate === null ? "—" : `${Math.round(win.rate * 100)}%`}
          note={`${win.wins}승 ${win.losses}패 · 팀 1등만 승`}
        />
        <Stat
          label="상대 전적"
          value={vsPct === null ? "—" : `${vsPct}%`}
          note={opponents.length > 0 ? recordText(vsTotal) : "기록 없음"}
        />
      </section>

      {recent.length > 0 && avg !== null && <RecentDots scores={recent} avg={avg} />}

      <section>
        <SectionTitle note="점수+받은 핸디">상대별 전적</SectionTitle>
        {byTier.length > 0 && (
          <ul className="flex flex-wrap gap-1 pt-1 pb-2">
            {byTier.map((t) => (
              <li key={t.tier} className="flex">
                <Tag>
                  {tierLabel(t.tier)} {recordText(t)}
                </Tag>
              </li>
            ))}
          </ul>
        )}
        {opponents.length === 0 ? (
          <p className="type-body text-muted">아직 앱에서 기록한 맞대결이 없어요.</p>
        ) : (
          <List>
            {opponents.map((o) => {
              const last = o.recent[0];
              const p = pct(o.wins, o.losses);
              return (
                <details key={o.opponentId} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 py-3">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="type-strong truncate">
                        {profileHref ? (
                          <Link href={profileHref(o.opponentId)} className="underline-offset-4 hover:underline">
                            {nameOf(o.opponentId)}
                          </Link>
                        ) : (
                          nameOf(o.opponentId)
                        )}
                      </span>
                      <span className="type-support text-muted">
                        {tierLabel(tierOf(o.opponentId))}
                        {last &&
                          ` · 최근 ${last.my.score}+${last.my.handicap} vs ${last.their.score}+${last.their.handicap} ${resultText(last.result)}`}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end">
                      <span className="num-medium">{p === null ? "—" : `${p}%`}</span>
                      <span className="type-support text-muted">{recordText(o)}</span>
                    </span>
                    <Icon
                      name="chevronRight"
                      className="text-faint transition-transform group-open:rotate-90"
                    />
                  </summary>
                  <ul className="type-support flex flex-col gap-1 pb-3 text-muted">
                    {o.recent.slice(0, 5).map((m) => (
                      <li key={m.gameId} className="flex justify-between gap-3">
                        <span>
                          {formatDateLong(m.date)} · {m.gameNo}게임
                        </span>
                        <span>
                          {m.my.score}+{m.my.handicap} vs {m.their.score}+{m.their.handicap}{" "}
                          <b className={m.result === "W" ? "font-semibold text-foreground" : "font-normal"}>
                            {resultText(m.result)}
                          </b>
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </List>
        )}
      </section>

      <section>
        <SectionTitle note={`앱 ${allGames.length}게임`}>최근 게임</SectionTitle>
        {allGames.length === 0 ? (
          <p className="type-body text-muted">앱에서 기록한 게임이 아직 없어요.</p>
        ) : (
          <>
            <GameList games={shown} />
            {more.length > 0 && (
              <details className="group">
                <summary className={`${secondaryButton} mt-4 cursor-pointer list-none group-open:hidden`}>
                  전체 {allGames.length}게임 보기
                </summary>
                <GameList games={more} />
              </details>
            )}
          </>
        )}
      </section>

      {legacy.length > 0 && (
        <details className="group border-b border-separator">
          <summary className="flex cursor-pointer list-none items-center gap-3 py-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="type-strong">앱 이전 기록 (엑셀)</span>
              <span className="type-support text-muted">
                {legacy.length}게임 · 평균 {(legacy.reduce((a, b) => a + b, 0) / legacy.length).toFixed(1)}
              </span>
            </span>
            <Icon name="chevronRight" className="text-faint transition-transform group-open:rotate-90" />
          </summary>
          <p className="type-support text-muted">날짜·팀 정보 없이 기록된 순서대로예요.</p>
          <ol className="grid grid-cols-5 gap-2 py-4">
            {legacy.map((s, i) => (
              <li key={i} className="num-small rounded-inner bg-fill py-1 text-center">
                {s}
              </li>
            ))}
          </ol>
        </details>
      )}
    </>
  );
}

function resultText(result: "W" | "L" | "D") {
  return result === "W" ? "승" : result === "L" ? "패" : "무";
}

/** 최근 N게임 점 그래프. 선 = 전체 에버, 에버 이상이면 진하게, 마지막 게임은 파랑. */
function RecentDots({ scores, avg }: { scores: number[]; avg: number }) {
  const lo = Math.min(...scores, avg);
  const hi = Math.max(...scores, avg);
  const y = (n: number) => `${((n - lo) / (hi - lo || 1)) * 100}%`;
  return (
    <section>
      <SectionTitle note={`선 = 전체 에버 ${avg.toFixed(1)}`}>최근 {scores.length}게임</SectionTitle>
      <div
        role="img"
        aria-label={`최근 ${scores.length}게임 점수 그래프, 최저 ${Math.min(...scores)} 최고 ${Math.max(...scores)}`}
        className="relative mx-2 my-3 h-[104px]"
      >
        <div className="absolute -inset-x-2 border-t border-edge" style={{ bottom: y(avg) }} />
        {scores.map((s, i) => {
          const last = i === scores.length - 1;
          return (
            <span
              key={i}
              className={`absolute -translate-x-1/2 translate-y-1/2 rounded-full ${
                last ? "size-3.5 bg-pin" : `size-2 ${s >= avg ? "bg-muted" : "bg-edge"}`
              }`}
              style={{ left: `${scores.length === 1 ? 50 : (i / (scores.length - 1)) * 100}%`, bottom: y(s) }}
            />
          );
        })}
      </div>
    </section>
  );
}

function GameList({ games }: { games: Insights["allGames"] }) {
  return (
    <List as="ul">
      {games.map((g) => (
        <li key={g.gameId}>
          <ListRow
            title={`${formatDateLong(g.date).split(" (")[0]} · ${g.gameNo}게임`}
            sub={`${g.rank}등 / ${g.teamCount}팀${g.handicap > 0 ? ` · 핸디 +${g.handicap}` : ""}`}
            value={g.score}
          />
        </li>
      ))}
    </List>
  );
}
