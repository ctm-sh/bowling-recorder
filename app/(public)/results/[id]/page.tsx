import { notFound } from "next/navigation";
import { ChargeSummary, Scoreboard, ScoreTable } from "@/components/GameResult";
import { Empty, PageHeader } from "@/components/PageHeader";
import { BigNumber, Content, List, ListRow, SectionTitle, Segmented } from "@/components/ui";
import { listMembers } from "@/lib/db/members";
import { getSessionResults } from "@/lib/db/results";
import { getSession } from "@/lib/db/sessions";
import { totalsByMember } from "@/lib/domain/settlement";
import { formatAmount, formatDateLong } from "@/lib/format";
import { getMeId } from "@/lib/me";

export default async function SessionResultPage({ params, searchParams }: PageProps<"/results/[id]">) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await getSession(id);
  if (!data) notFound();
  const { session, attendeeIds } = data;
  const [results, members, meId] = await Promise.all([
    getSessionResults(id, session.fee_per_game),
    listMembers(),
    getMeId(),
  ]);

  const names = new Map(members.map((m) => [m.id, m.name]));
  const nameOf = (m: string) => names.get(m) ?? "?";
  const done = results.filter((r) => r.complete);
  const totals = totalsByMember(done.map((r) => ({ gameNo: r.game.game_no, ranked: r.ranked, charges: r.charges })));
  // 사람별 게임마다 낸 금액 (정산 탭의 "게임별" 줄)
  const perGame = (memberId: string) =>
    done.map((r) => formatAmount(r.charges.find((c) => c.memberId === memberId)?.amount ?? 0)).join(" · ");

  // 탭: 게임 번호 또는 정산. 기본은 첫 게임.
  const selected = tab === "settle" ? "settle" : (results.find((r) => String(r.game.game_no) === tab) ?? results[0]);
  const options = [
    ...results.map((r) => ({
      key: String(r.game.game_no),
      label: `${r.game.game_no}게임`,
      href: `?tab=${r.game.game_no}`,
    })),
    { key: "settle", label: "정산", href: "?tab=settle" },
  ];
  const me = meId ?? undefined;

  return (
    <>
      <PageHeader
        back="/results"
        backLabel="정모 목록"
        eyebrow="조회 전용"
        title={`${formatDateLong(session.date).split(" (")[0]} 정모`}
        sub={`${attendeeIds.length}명 · ${results.length}게임 · 1인 1게임 ${formatAmount(session.fee_per_game)}원`}
      />

      {results.length === 0 ? (
        <Empty>아직 게임이 없어요.</Empty>
      ) : (
        <Content>
          <Segmented
            label="게임 선택"
            options={options}
            value={selected === "settle" ? "settle" : String(selected!.game.game_no)}
          />

          {selected === "settle" ? (
            totals.length === 0 ? (
              <Empty>아직 정산할 게임이 없어요.</Empty>
            ) : (
              <>
                <section className="flex flex-col gap-1">
                  <span className="type-support text-muted">전체 정산 금액</span>
                  <BigNumber value={formatAmount(totals.reduce((s, t) => s + t.total, 0))} />
                  <span className="type-support text-muted">
                    {session.closed_at ? "정모 마감 · " : "진행 중 · 점수가 다 들어온 게임만 · "}1/N은 100원 단위 올림
                  </span>
                </section>
                <section>
                  <SectionTitle note="원">낼 금액</SectionTitle>
                  <List as="ul">
                    {totals.map((t) => (
                      <li key={t.memberId}>
                        <ListRow
                          title={nameOf(t.memberId)}
                          me={t.memberId === me}
                          sub={`게임별 ${perGame(t.memberId)}`}
                          value={formatAmount(t.total)}
                          dim={t.total === 0}
                        />
                      </li>
                    ))}
                  </List>
                </section>
              </>
            )
          ) : (
            <>
              <Scoreboard
                ranked={selected!.ranked}
                puppets={Object.fromEntries(selected!.game.teams.map((t) => [t.team_no, t.fill_score]))}
                complete={selected!.complete}
                missing={selected!.missing}
              />
              {selected!.complete && (
                <section>
                  <SectionTitle note="1인 · 원">이번 게임 부담금</SectionTitle>
                  <ChargeSummary
                    ranked={selected!.ranked}
                    charges={selected!.charges}
                    nameOf={nameOf}
                    fee={session.fee_per_game}
                  />
                </section>
              )}
              <section>
                <SectionTitle note="점수">전체 점수표</SectionTitle>
                <ScoreTable
                  ranked={selected!.ranked}
                  nameOf={nameOf}
                  scored={selected!.scores}
                  highlightMemberId={me}
                />
              </section>
            </>
          )}
        </Content>
      )}
    </>
  );
}
