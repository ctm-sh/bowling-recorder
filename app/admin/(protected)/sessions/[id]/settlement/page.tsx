import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { CopyButton } from "@/components/CopyButton";
import { BottomBar } from "@/components/Flow";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/PageHeader";
import { teamName } from "@/components/TeamBadge";
import { BigNumber, Content, List, ListRow, Notice, primaryButton, secondaryButton, SectionTitle, textButton, textLink } from "@/components/ui";
import { TEAM_NAME } from "@/lib/brand";
import { listMembers } from "@/lib/db/members";
import { getSessionResults } from "@/lib/db/results";
import { getSession } from "@/lib/db/sessions";
import { getSettings } from "@/lib/db/settings";
import { settlementText, totalsByMember } from "@/lib/domain/settlement";
import { formatAmount, formatDate, formatDateLong, formatWon } from "@/lib/format";
import { closeSession, reopenSession } from "../close-actions";

/** 시트 반영 시각 (한국 시간 HH:MM) */
function syncedAt(iso: string) {
  return new Date(iso).toLocaleTimeString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default async function SettlementPage({ params }: PageProps<"/admin/sessions/[id]/settlement">) {
  const { id } = await params;
  const data = await getSession(id);
  if (!data) notFound();
  const { session } = data;
  const [results, members, settings] = await Promise.all([
    getSessionResults(id, session.fee_per_game),
    listMembers(),
    getSettings(),
  ]);

  const names = new Map(members.map((m) => [m.id, m.name]));
  const nameOf = (m: string) => names.get(m) ?? "?";
  const done = results.filter((r) => r.complete);
  const incomplete = results.filter((r) => !r.complete);
  const games = done.map((r) => ({ gameNo: r.game.game_no, ranked: r.ranked, charges: r.charges }));
  const totals = totalsByMember(games);
  const sum = totals.reduce((s, t) => s + t.total, 0);
  const plays = done.reduce((s, r) => s + r.ranked.reduce((n, t) => n + t.members.length, 0), 0);
  const actualCost = plays * session.fee_per_game;
  const text = settlementText({ title: `${TEAM_NAME} ${formatDate(session.date)}`, games, nameOf });
  const closed = !!session.closed_at;
  const perGame = (memberId: string) =>
    done.map((r) => formatAmount(r.charges.find((c) => c.memberId === memberId)?.amount ?? 0)).join(" · ");

  return (
    <>
      <PageHeader
        back={`/admin/sessions/${id}`}
        backLabel="정모"
        topRight={
          <Link href="/admin" className={textLink}>
            완료
          </Link>
        }
        eyebrow={`${formatDateLong(session.date).split(" (")[0]} 정모 ${closed ? "마감" : "진행 중 · 미리보기"} · ${done.length}게임 · ${totals.length}명`}
        title="정산"
      />

      <Content gap="gap-10">
        <section className="flex flex-col gap-1">
          <BigNumber value={formatAmount(sum)} />
          <p className="type-support text-muted">
            {formatWon(session.fee_per_game)} × {plays}게임 · 1/N은 100원 단위 올림
            {sum !== actualCost && ` (차액 ${formatWon(sum - actualCost)})`}
          </p>
          {incomplete.length > 0 && (
            <div className="pt-3">
              <Notice>
                점수가 덜 들어간 게임은 정산에서 빠졌어요: {incomplete.map((r) => `${r.game.game_no}게임`).join(", ")}
              </Notice>
            </div>
          )}
        </section>

        {totals.length === 0 ? (
          <Empty>정산할 게임이 없어요.</Empty>
        ) : (
          <section>
            <SectionTitle note="원">낼 금액</SectionTitle>
            <List>
              {totals.map((t) => (
                <ListRow
                  key={t.memberId}
                  title={nameOf(t.memberId)}
                  sub={`게임별 ${perGame(t.memberId)}`}
                  value={formatAmount(t.total)}
                  dim={t.total === 0}
                />
              ))}
            </List>
          </section>
        )}

        {done.length > 0 && (
          <section>
            <SectionTitle>게임별 결과</SectionTitle>
            <List>
              {done.map((r) => (
                <ListRow
                  key={r.game.id}
                  href={`/admin/sessions/${id}/games/${r.game.id}`}
                  title={`${r.game.game_no}게임`}
                  sub={[...r.ranked]
                    .sort((a, b) => a.rank - b.rank)
                    .map((t) => `${t.rank}등 ${teamName(t.teamNo)} ${t.total}`)
                    .join(" · ")}
                />
              ))}
            </List>
          </section>
        )}

        <section className="flex flex-col gap-2">
          <SectionTitle>단톡방 공유 미리보기</SectionTitle>
          <pre className="type-support rounded-box bg-fill p-4 font-sans whitespace-pre-wrap">{text}</pre>
        </section>

        {closed ? (
          <ActionButton
            action={reopenSession.bind(null, id)}
            confirm="한 번 더 누르면 마감을 취소해요"
            className={textButton}
          >
            마감 취소 (점수를 다시 고쳐야 할 때)
          </ActionButton>
        ) : (
          <ActionButton
            action={closeSession.bind(null, id)}
            confirm="한 번 더 누르면 정모를 마감해요"
            className={secondaryButton}
          >
            정모 마감하기
          </ActionButton>
        )}
      </Content>

      <BottomBar>
        <CopyButton
          text={text}
          label={
            <>
              <Icon name="copy" />
              카톡용 텍스트 복사
            </>
          }
          className={primaryButton}
        />
        <p className="type-support text-center text-muted">
          {!closed ? (
            "마감하면 구글 시트 점수기록지에 자동 반영돼요"
          ) : settings.last_sync_error ? (
            <span className="text-danger">시트 반영 실패 · 설정에서 다시 내보내 주세요</span>
          ) : settings.last_synced_at ? (
            `구글 시트 점수기록지에 자동 반영됨 · ${syncedAt(settings.last_synced_at)}`
          ) : (
            "구글 시트가 아직 연결되지 않았어요"
          )}
        </p>
      </BottomBar>
    </>
  );
}
