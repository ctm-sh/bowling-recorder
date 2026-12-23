import Link from "next/link";
import { notFound } from "next/navigation";
import { StepBar } from "@/components/Flow";
import { PageHeader } from "@/components/PageHeader";
import { Content, Notice, primaryButton } from "@/components/ui";
import { getHandicapTable, listGames } from "@/lib/db/games";
import { listMembers } from "@/lib/db/members";
import { attendanceCandidates, getSession } from "@/lib/db/sessions";
import { assignRandom, defaultTeamCount, effectiveTier } from "@/lib/domain/teams";
import { TeamBuilder, type BuilderPerson, type BuilderInitial } from "./TeamBuilder";

export default async function NewGamePage({ params, searchParams }: PageProps<"/admin/sessions/[id]/games/new">) {
  const { id } = await params;
  const { from } = await searchParams;
  const data = await getSession(id);
  if (!data) notFound();

  const [members, candidates, games, table] = await Promise.all([
    listMembers(),
    attendanceCandidates(id, data.attendeeIds),
    listGames(id),
    getHandicapTable(),
  ]);
  const attending = new Set(data.attendeeIds);
  const toPerson = (m: (typeof members)[number]): BuilderPerson => ({
    id: m.id,
    name: m.name,
    tier: m.tier,
    avg: m.avg,
  });
  const people = members.filter((m) => attending.has(m.id)).map(toPerson);
  // 팀 구성 중에 추가할 수 있는 회원 (최근 참석한 사람이 앞)
  const addable = candidates.filter((m) => !attending.has(m.id)).map(toPerson);

  // "팀 그대로": 이전 게임의 팀·묶음·합의값을 미리 채운다. 아니면 서버에서 첫 랜덤 배정.
  const source = typeof from === "string" ? games.find((g) => g.id === from) : undefined;
  const players = people.map((p) => ({ id: p.id, tier: effectiveTier(p.tier), avg: p.avg }));
  const initial: BuilderInitial = source
    ? {
        mode: source.mode,
        slots: source.teams.flatMap((t) =>
          t.team_members.map((m) => ({ memberId: m.member_id, teamNo: t.team_no, groupNo: m.group_no })),
        ),
        // 합의 조정했던 순 핸디만 이어받는다
        overrides: Object.fromEntries(
          source.teams.filter((t) => t.handicap !== t.handicap_default).map((t) => [t.team_no, t.handicap]),
        ),
        // 합의로 바꿨던 개인 핸디·꼭두각시 점수도 이어받는다
        memberHandicaps: Object.fromEntries(
          source.teams.flatMap((t) =>
            t.team_members
              .filter((m) => m.handicap_snapshot !== m.handicap_default)
              .map((m) => [m.member_id, m.handicap_snapshot]),
          ),
        ),
        fills: Object.fromEntries(
          source.teams
            .filter((t) => t.fill_score !== null && t.fill_score !== t.fill_score_default)
            .map((t) => [t.team_no, t.fill_score!]),
        ),
        sourceGameNo: source.game_no,
      }
    : {
        mode: "random",
        slots: people.length >= 2 ? assignRandom(players, defaultTeamCount(players.length)) : [],
        overrides: {},
        memberHandicaps: {},
        fills: {},
      };

  const gameNo = (games.at(-1)?.game_no ?? 0) + 1;

  return (
    <>
      {data.session.closed_at || people.length < 2 ? (
        <>
          <PageHeader
            title={`${gameNo}게임 팀 구성`}
            back={`/admin/sessions/${id}`}
            backLabel="정모"
            steps={<StepBar current="팀 구성" />}
          />
          <Content gap="gap-4">
            {data.session.closed_at ? (
              <Notice>마감된 정모예요.</Notice>
            ) : (
              <>
                <Notice>참석자가 2명 이상이어야 팀을 나눌 수 있어요.</Notice>
                <Link href={`/admin/sessions/${id}/attendance`} className={primaryButton}>
                  참석 체크
                </Link>
              </>
            )}
          </Content>
        </>
      ) : (
        <TeamBuilder
          gameNo={gameNo}
          sessionId={id}
          people={people}
          addable={addable}
          handicapTable={table}
          initial={initial}
          previousGameId={games.at(-1)?.id}
        />
      )}
    </>
  );
}
