import Link from "next/link";
import { MinigameRanking } from "@/components/MinigameRanking";
import { Empty, PageHeader } from "@/components/PageHeader";
import { tierLabel } from "@/components/TierBadge";
import { Content, List, ListRow, secondaryButton, Segmented } from "@/components/ui";
import { completeGames } from "@/lib/db/allGames";
import { listMembers } from "@/lib/db/members";
import { minigameRanking } from "@/lib/db/minigame";
import { winRecord } from "@/lib/domain/stats";
import { getMeId } from "@/lib/me";

const SORTS = {
  avg: "전체 에버",
  recent: "최근 폼",
  win: "승률",
  game: "미니게임",
} as const;
type Sort = keyof typeof SORTS;

/** 전체 에버 랭킹에 넣을 최소 게임 수 */
const MIN_GAMES = 10;

export default async function RankingPage({ searchParams }: PageProps<"/ranking">) {
  const { sort: raw } = await searchParams;
  const sort: Sort = raw === "recent" || raw === "win" || raw === "game" ? raw : "avg";
  const segments = (
    <Segmented
      label="정렬 기준"
      value={sort}
      options={(Object.keys(SORTS) as Sort[]).map((s) => ({
        key: s,
        label: SORTS[s],
        href: s === "avg" ? "/ranking" : `/ranking?sort=${s}`,
      }))}
    />
  );

  // 미니게임: 회원별 최고 점수
  if (sort === "game") {
    const [ranking, meId] = await Promise.all([minigameRanking(), getMeId()]);
    return (
      <>
        <PageHeader eyebrow={`볼링 미니게임 · ${ranking.length}명 참여`} title="랭킹" />
        <Content gap="gap-3">
          {segments}
          <MinigameRanking ranking={ranking} meId={meId} limit={50} />
          {ranking.length > 0 && (
            <Link href="/game" className={`${secondaryButton} mt-3`}>
              미니게임 하러 가기
            </Link>
          )}
        </Content>
      </>
    );
  }

  const [members, games, meId] = await Promise.all([listMembers(), completeGames(), getMeId()]);

  const rows = members
    .filter((m) => m.active && m.games >= MIN_GAMES)
    .map((m) => {
      const win = winRecord(games, m.id);
      return { ...m, win, form: m.avg !== null && m.recentAvg !== null ? m.recentAvg - m.avg : null };
    })
    .filter((m) => sort !== "win" || m.win.played > 0)
    .sort((a, b) => {
      if (sort === "recent") return (b.recentAvg ?? 0) - (a.recentAvg ?? 0);
      if (sort === "win") return (b.win.rate ?? 0) - (a.win.rate ?? 0) || b.win.played - a.win.played;
      return (b.avg ?? 0) - (a.avg ?? 0);
    });

  const winText = (m: (typeof rows)[number]) =>
    m.win.rate === null ? "승률 —" : `승률 ${Math.round(m.win.rate * 100)}%`;

  return (
    <>
      <PageHeader
        eyebrow={sort === "win" ? "앱 팀전 기준 · 팀 1등 = 승" : `활동 회원 ${rows.length}명 · ${MIN_GAMES}게임 이상`}
        title="랭킹"
      />
      <Content gap="gap-3">
        {segments}
        {rows.length === 0 ? (
          <Empty>{sort === "win" ? "앱에서 기록한 게임이 아직 없어요." : "아직 랭킹에 들 회원이 없어요."}</Empty>
        ) : (
          <List as="ol">
            {rows.map((m, i) => (
              <li key={m.id}>
                <Link href={`/members/${m.id}`} className="block active:bg-fill">
                  <ListRow
                    lead={i + 1}
                    title={m.name}
                    me={m.id === meId}
                    sub={`${tierLabel(m.tier)} · ${m.games}게임 · ${
                      sort === "win" ? `${m.win.wins}승 ${m.win.losses}패` : winText(m)
                    }`}
                    value={
                      sort === "win"
                        ? `${Math.round((m.win.rate ?? 0) * 100)}%`
                        : (sort === "recent" ? m.recentAvg : m.avg)?.toFixed(1)
                    }
                    note={
                      sort === "recent" &&
                      m.form !== null &&
                      Math.abs(m.form) >= 0.05 &&
                      `${m.form > 0 ? "+" : "−"}${Math.abs(m.form).toFixed(1)}`
                    }
                  />
                </Link>
              </li>
            ))}
          </List>
        )}
      </Content>
    </>
  );
}
