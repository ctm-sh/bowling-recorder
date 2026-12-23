import Link from "next/link";
import type { MinigameRank } from "@/lib/db/minigame";
import { formatDate } from "@/lib/format";
import { List, ListRow, textLink } from "./ui";

/** DB 시각(UTC) → 한국 날짜 "YYYY-MM-DD" */
const kstDate = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);

/** 미니게임 랭킹 목록 (회원별 최고 점수) */
export function MinigameRanking({
  ranking,
  meId,
  limit = 20,
  playLink = true,
}: {
  ranking: MinigameRank[];
  meId: string | null;
  limit?: number;
  /** 비어 있을 때 미니게임으로 가는 링크 (미니게임 화면 안에서는 끈다) */
  playLink?: boolean;
}) {
  if (ranking.length === 0) {
    return (
      <div className="type-body py-8 text-center text-muted">
        아직 기록이 없어요. 첫 번째로 올라가 보세요.
        {playLink && (
          <div>
            <Link href="/game" className={textLink}>
              미니게임 하러 가기
            </Link>
          </div>
        )}
      </div>
    );
  }
  const top = ranking.slice(0, limit);
  const myIndex = ranking.findIndex((r) => r.memberId === meId);
  // 내가 순위 밖이면 맨 아래에 따로 보여준다
  const rows = myIndex >= limit ? [...top, ranking[myIndex]] : top;
  return (
    <List as="ol">
      {rows.map((r) => {
        const rank = ranking.indexOf(r) + 1;
        return (
          <li key={r.memberId} className={rank > limit ? "mt-4 border-t" : ""}>
            <ListRow
              lead={rank}
              title={r.name}
              me={r.memberId === meId}
              sub={`${r.plays}판 · ${formatDate(kstDate(r.bestAt))}`}
              value={r.best}
            />
          </li>
        );
      })}
    </List>
  );
}
