import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { TeamBadge, teamName } from "@/components/TeamBadge";
import { Content, List, Notice, outlineButton, primaryButton, secondaryButton, SectionTitle } from "@/components/ui";
import { listGames, type Game } from "@/lib/db/games";
import { listMembers } from "@/lib/db/members";
import { getSession } from "@/lib/db/sessions";
import { formatDateLong } from "@/lib/format";
import { updateFee } from "../actions";
import { DeleteGameButton } from "./DeleteGameButton";
import { DeleteSessionButton } from "./DeleteSessionButton";
import { FeeForm } from "./FeeForm";

export default async function SessionPage({ params }: PageProps<"/admin/sessions/[id]">) {
  const { id } = await params;
  const [data, members, games] = await Promise.all([getSession(id), listMembers(), listGames(id)]);
  if (!data) notFound();
  const { session, attendeeIds } = data;

  const attending = new Set(attendeeIds);
  const attendees = members.filter((m) => attending.has(m.id));
  const nameById = new Map(members.map((m) => [m.id, m.name]));
  const lastGame = games.at(-1);
  const nextGameNo = (lastGame?.game_no ?? 0) + 1;
  const canPlay = !session.closed_at && attendees.length >= 2;

  return (
    <>
      <PageHeader
        back="/admin/sessions"
        backLabel="정모 목록"
        eyebrow={session.closed_at ? "마감" : <span className="type-support-strong text-success">진행 중</span>}
        title={formatDateLong(session.date)}
      />

      <Content gap="gap-10">
        <FeeForm action={updateFee.bind(null, session.id)} fee={session.fee_per_game} />

        <section>
          <SectionTitle
            note={
              <Link
                href={`/admin/sessions/${session.id}/attendance`}
                className="type-support-strong -my-3 inline-flex min-h-11 items-center text-foreground"
              >
                참석 체크
              </Link>
            }
          >
            참석 {attendees.length}명
          </SectionTitle>
          <p className="type-body text-muted">
            {attendees.length === 0 ? "아직 참석자가 없어요." : attendees.map((m) => m.name).join(", ")}
          </p>
        </section>

        <section>
          <SectionTitle>게임 {games.length}개</SectionTitle>
          <List>
            {games.map((g) => (
              <GameBlock key={g.id} sessionId={session.id} game={g} nameById={nameById} />
            ))}
          </List>

          <div className="flex flex-col gap-2 pt-4">
            {canPlay &&
              (lastGame ? (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/admin/sessions/${session.id}/games/new?from=${lastGame.id}`}
                    className={secondaryButton}
                  >
                    <Icon name="repeat" />팀 그대로 {nextGameNo}게임
                  </Link>
                  <Link href={`/admin/sessions/${session.id}/games/new`} className={secondaryButton}>
                    <Icon name="shuffle" />
                    새로 구성
                  </Link>
                </div>
              ) : (
                <Link href={`/admin/sessions/${session.id}/games/new`} className={primaryButton}>
                  1게임 팀 구성
                </Link>
              ))}
            {!session.closed_at && attendees.length < 2 && (
              <Notice>참석자가 2명 이상이어야 팀을 나눌 수 있어요.</Notice>
            )}
            {games.length > 0 && (
              <Link href={`/admin/sessions/${session.id}/settlement`} className={primaryButton}>
                {session.closed_at ? "마감됨 · 정산 보기" : "정산 미리보기 · 정모 마감"}
              </Link>
            )}
          </div>
        </section>

        <DeleteSessionButton
          sessionId={session.id}
          gameCount={games.length}
          scoreCount={games.reduce((n, g) => n + g.scoreCount, 0)}
          closed={!!session.closed_at}
        />
      </Content>
    </>
  );
}

function GameBlock({ sessionId, game, nameById }: { sessionId: string; game: Game; nameById: Map<string, string> }) {
  const sizes = game.teams.map((t) => t.team_members.length).join(" · ");
  const adjusted = game.teams.some((t) => t.handicap !== t.handicap_default);
  return (
    <div className="flex flex-col gap-3 py-4">
      <div className="flex items-center justify-between gap-2">
        <span className="type-strong">{game.game_no}게임</span>
        <span className="type-support text-right text-muted">
          {game.teams.length === game.teams.reduce((n, t) => n + t.team_members.length, 0) ? "개인전" : sizes}
          {game.mode === "manual" && " · 직접 구성"}
          {game.scoreCount > 0 ? ` · 점수 ${game.scoreCount}명 입력` : " · 점수 입력 전"}
        </span>
      </div>
      <ul className="flex flex-col gap-3">
        {game.teams.map((t) => (
          <li key={t.id} className="type-support flex items-center gap-3">
            <TeamBadge teamNo={t.team_no} />
            <span className="min-w-0 flex-1">
              <span className="sr-only">{teamName(t.team_no)} </span>
              {t.team_members.map((m) => nameById.get(m.member_id) ?? "?").join(", ")}
              {t.fill_score !== null && <span className="text-muted">, 꼭두각시</span>}
            </span>
            <span className="shrink-0 text-muted">
              핸디 {t.handicap > 0 ? `+${t.handicap}` : 0}
              {t.handicap !== t.handicap_default && "*"}
            </span>
          </li>
        ))}
      </ul>
      {adjusted && <p className="type-support text-muted">* 합의 조정</p>}
      <div className="grid grid-cols-2 gap-2">
        <Link href={`/admin/sessions/${sessionId}/games/${game.id}/scores`} className={secondaryButton}>
          {game.scoreCount === 0 ? "점수 입력" : "점수 보기·수정"}
        </Link>
        <Link href={`/admin/sessions/${sessionId}/games/${game.id}`} className={outlineButton}>
          결과
        </Link>
      </div>
      {game.scoreCount === 0 && (
        <div className="-my-2 text-right">
          <DeleteGameButton sessionId={sessionId} gameId={game.id} />
        </div>
      )}
    </div>
  );
}
