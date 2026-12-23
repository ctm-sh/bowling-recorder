"use client";

import { useState } from "react";
import { TeamBadge, teamName } from "@/components/TeamBadge";
import { List, ListRow, Segmented } from "@/components/ui";

export type GameScoreGroup = {
  key: string;
  /** 점수 넘기기는 null */
  teamNo: number | null;
  fill: number | null;
  /** 점수가 하나도 없으면 null */
  total: number | null;
  people: { memberId: string; name: string; score: number | null; handicap: number }[];
};

export type GameScoreView = { gameNo: number; groups: GameScoreGroup[] };

/** 결과 화면의 게임별 점수 */
export function RankingGameScores({
  games,
  initialGame,
  meId,
}: {
  games: GameScoreView[];
  initialGame: number;
  meId?: string | null;
}) {
  const [gameNo, setGameNo] = useState(initialGame);
  const game = games.find((g) => g.gameNo === gameNo)!;

  return (
    <div className="flex flex-col gap-6 pt-2">
      <Segmented
        label="게임 선택"
        value={String(gameNo)}
        onSelect={(key) => setGameNo(Number(key))}
        options={games.map((g) => ({ key: String(g.gameNo), label: `${g.gameNo}게임` }))}
      />
      {game.groups.map((g) => (
        <section key={g.key}>
          <div className="flex items-center gap-3">
            {g.teamNo !== null && <TeamBadge teamNo={g.teamNo} />}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="type-strong">{g.teamNo !== null ? teamName(g.teamNo) : "참가자 전원"}</span>
              {g.fill !== null && <span className="type-support text-muted">꼭두각시 {g.fill}점 포함</span>}
            </span>
            <span className="num-large">{g.total?.toLocaleString("ko-KR") ?? "—"}</span>
          </div>
          <List as="ul">
            {g.people.map((p) => (
              <li key={p.memberId}>
                <ListRow
                  title={p.name}
                  me={p.memberId === meId}
                  sub={`${p.score ?? "—"} + 핸디 ${p.handicap}`}
                  value={p.score === null ? "—" : p.score + p.handicap}
                />
              </li>
            ))}
          </List>
        </section>
      ))}
    </div>
  );
}
