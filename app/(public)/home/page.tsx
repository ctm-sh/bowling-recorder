import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { tierLabel } from "@/components/TierBadge";
import { BigNumber, Content, List, ListRow, secondaryButton, SectionTitle, Stat, textLink } from "@/components/ui";
import { completeGames } from "@/lib/db/allGames";
import { listMembers } from "@/lib/db/members";
import { listRankingMatches } from "@/lib/db/rankingMatches";
import { getSessionResults } from "@/lib/db/results";
import { listSessions } from "@/lib/db/sessions";
import { getSettings } from "@/lib/db/settings";
import { winRecord } from "@/lib/domain/stats";
import { formatAmount, formatDateLong, rankingMatchTitle } from "@/lib/format";
import { START_HREF, START_LABEL } from "@/lib/brand";
import { getMeId } from "@/lib/me";
import { WhoAmI } from "../WhoAmI";

const round1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const { pick } = await searchParams;
  const [meId, members, sessions] = await Promise.all([getMeId(), listMembers(), listSessions()]);
  const remembered = members.find((m) => m.id === meId);
  const me = pick ? undefined : remembered;

  if (!me) {
    // "다른 떼굴러로 보기"로 왔으면 원래 보던 홈으로, 처음 고르는 중이면 처음 화면으로 돌아간다
    return (
      <WhoAmI
        members={members.filter((m) => m.active)}
        currentId={meId ?? undefined}
        back={remembered ? "/home" : START_HREF}
        backLabel={remembered ? "홈" : START_LABEL}
      />
    );
  }

  // 게임이 있는 가장 최근 정모에서 내 게임
  const latest = sessions.find((s) => s.gameCount > 0);
  const [results, games, settings, matches] = await Promise.all([
    latest ? getSessionResults(latest.id, latest.fee_per_game) : Promise.resolve([]),
    completeGames(),
    getSettings(),
    listRankingMatches(),
  ]);
  // 진행 중인 랭킹전이 없으면 가장 최근 회차로 연결한다
  const played = matches.filter((m) => m.entryCount > 0);
  const live = played.filter((m) => !m.closed_at);
  const matchLinks = live.length > 0 ? live : played.slice(0, 1);
  const mine = results
    .map((r) => {
      const team = r.ranked.find((t) => t.members.some((m) => m.memberId === me.id));
      if (!team) return null;
      return {
        gameNo: r.game.game_no,
        complete: r.complete,
        score: r.scores[me.id],
        rank: team.rank,
        charge: r.charges.find((c) => c.memberId === me.id)?.amount ?? 0,
      };
    })
    .filter((g) => g !== null);
  const owed = mine.reduce((s, g) => s + g.charge, 0);
  const win = winRecord(games, me.id);
  const form = me.avg !== null && me.recentAvg !== null ? me.recentAvg - me.avg : null;

  return (
    <>
      <PageHeader
        back={START_HREF}
        backLabel={START_LABEL}
        topRight={
          // 이름 고르기 화면으로 (다른 이름으로 바꿀 때)
          <Link href="/home?pick=1" className={textLink}>
            다른 떼굴러로 보기
          </Link>
        }
        eyebrow={tierLabel(me.tier)}
        title={me.name}
      />

      <Content gap="gap-10">
        <section className="flex flex-col gap-5">
          {latest && mine.length > 0 ? (
            <>
              <div className="flex flex-col gap-1">
                <span className="type-support text-muted">
                  {formatDateLong(latest.date)} 정모{!latest.closed_at && " (진행 중)"} · 내가 낼 금액
                </span>
                <BigNumber value={formatAmount(owed)} />
              </div>
              <div className={`grid gap-4 ${mine.length > 3 ? "grid-cols-4" : "grid-cols-3"}`}>
                {mine.map((g) => (
                  <Stat
                    key={g.gameNo}
                    label={`${g.gameNo}게임`}
                    value={g.score ?? "—"}
                    note={g.complete ? `${g.rank}등` : "입력 중"}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1">
              {latest && <span className="type-support text-muted">{formatDateLong(latest.date)} 정모</span>}
              <p className="type-body">
                {latest ? "이번 정모에는 참여하지 않았어요." : "아직 기록된 정모가 없어요."}
              </p>
            </div>
          )}
          {latest && (
            <Link href={`/results/${latest.id}`} className={secondaryButton}>
              게임별 전체 결과 보기
            </Link>
          )}
        </section>

        <section>
          <SectionTitle
            note={
              <Link href="/me" className="type-support-strong -my-3 inline-flex min-h-11 items-center text-foreground">
                자세히
              </Link>
            }
          >
            내 기록
          </SectionTitle>
          <div className="grid grid-cols-3 gap-4 pt-1">
            <Stat label="전체 에버" value={me.avg === null ? "—" : round1(me.avg)} />
            <Stat
              label={`최근 ${settings.recent_n}게임`}
              value={me.recentAvg === null ? "—" : round1(me.recentAvg)}
              note={
                form !== null && Math.abs(form) >= 0.05
                  ? `전체보다 ${form > 0 ? "+" : "−"}${round1(Math.abs(form))}`
                  : undefined
              }
            />
            <Stat
              label="승률"
              value={win.rate === null ? "—" : `${Math.round(win.rate * 100)}%`}
              note={win.played > 0 ? `${win.wins}승 ${win.losses}패` : undefined}
            />
          </div>
        </section>

        <section>
          <SectionTitle>랭킹전과 미니게임</SectionTitle>
          <List>
            {matchLinks.map((m) => (
              <ListRow
                key={m.id}
                href={`/ranking-matches/${m.id}`}
                title={rankingMatchTitle(m.date)}
                tag={!m.closed_at && "실시간"}
                sub={`${formatDateLong(m.date)} · ${m.entryCount}명 · ${m.closed_at ? "결과 보기" : "현황 보기"}`}
              />
            ))}
            <ListRow href="/game" title="볼링 미니게임" sub="공을 밀어 던지는 10프레임" />
          </List>
        </section>
      </Content>
    </>
  );
}
