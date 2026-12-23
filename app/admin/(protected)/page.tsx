import Link from "next/link";
import { Steps } from "@/components/Flow";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { Content, List, ListRow, primaryButton, secondaryButton, SectionTitle, textLink } from "@/components/ui";
import { listMembers } from "@/lib/db/members";
import { listRankingMatches } from "@/lib/db/rankingMatches";
import { getSessionResults } from "@/lib/db/results";
import { listSessions } from "@/lib/db/sessions";
import { tierCandidates } from "@/lib/domain/tiers";
import { formatDateLong, rankingMatchTitle } from "@/lib/format";

export default async function AdminHomePage() {
  const [members, sessions, matches] = await Promise.all([listMembers(), listSessions(), listRankingMatches()]);
  const open = sessions.filter((s) => !s.closed_at);
  const openMatches = matches.filter((m) => !m.closed_at);
  const recentClosed = sessions.filter((s) => s.closed_at).slice(0, 3);
  const candidates = Object.values(tierCandidates(members));
  const ups = candidates.filter((k) => k === "up").length;
  const downs = candidates.length - ups;

  // 진행 중 정모마다 게임별 점수 입력 상태 (이어서 입력할 게임 찾기)
  const progress = await Promise.all(open.map((s) => getSessionResults(s.id, s.fee_per_game)));

  return (
    <>
      <PageHeader
        eyebrow="운영진"
        title="홈"
        action={
          <Link href="/home" className={textLink}>
            회원 화면 보기
          </Link>
        }
      />

      <Content gap="gap-10">
        {openMatches.map((m) => (
          <section key={m.id} className="flex flex-col gap-4">
            <OpenTitle title={rankingMatchTitle(m.date)} sub={`${formatDateLong(m.date)} · ${m.entryCount}명`} />
            <Link href={`/admin/ranking-matches/${m.id}`} className={primaryButton}>
              랭킹전 이어하기
            </Link>
          </section>
        ))}
        {open.map((s, i) => {
          const games = progress[i];
          const pending = games.find((g) => !g.complete);
          return (
            <section key={s.id} className="flex flex-col gap-4">
              <OpenTitle
                title={`${formatDateLong(s.date)} 정모`}
                sub={`${s.attendeeCount}명 참석 · ${
                  pending ? `${pending.game.game_no}게임 점수 입력 대기` : `${games.length}게임 완료`
                }`}
              />
              {games.length > 0 && (
                <Steps
                  label="게임 진행"
                  steps={games.map((g) => `${g.game.game_no}게임`)}
                  at={pending ? games.indexOf(pending) : games.length - 1}
                />
              )}
              <Link
                href={pending ? `/admin/sessions/${s.id}/games/${pending.game.id}/scores` : `/admin/sessions/${s.id}`}
                className={primaryButton}
              >
                {pending ? `${pending.game.game_no}게임 점수 입력 이어하기` : "정모 이어하기"}
              </Link>
            </section>
          );
        })}

        <div className="grid grid-cols-2 gap-2">
          <Link href="/admin/sessions/new" className={secondaryButton}>
            <Icon name="plus" />새 정모
          </Link>
          <Link href="/admin/ranking-matches/new" className={secondaryButton}>
            <Icon name="medal" />새 랭킹전
          </Link>
        </div>

        {candidates.length > 0 && (
          <List>
            <ListRow
              href="/admin/members"
              title="티어 심사 대기"
              sub={[ups > 0 && `승급 후보 ${ups}명`, downs > 0 && `강등 후보 ${downs}명`].filter(Boolean).join(" · ")}
              value={candidates.length}
            />
          </List>
        )}

        {recentClosed.length > 0 && (
          <section>
            <SectionTitle>최근 정모</SectionTitle>
            <List>
              {recentClosed.map((s) => (
                <ListRow
                  key={s.id}
                  href={`/admin/sessions/${s.id}/settlement`}
                  title={formatDateLong(s.date)}
                  sub={`${s.attendeeCount}명 · ${s.gameCount}게임`}
                />
              ))}
            </List>
          </section>
        )}
      </Content>
    </>
  );
}

/** 진행 중인 정모·랭킹전 머리글 */
function OpenTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="type-support-strong text-success">진행 중</span>
      <h2 className="type-heading">{title}</h2>
      <span className="type-support text-muted">{sub}</span>
    </div>
  );
}
