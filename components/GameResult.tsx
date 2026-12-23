import type { Charge } from "@/lib/domain/result";
import type { RankedTeam } from "@/lib/domain/types";
import { formatAmount } from "@/lib/format";
import { TeamBadge, teamName } from "./TeamBadge";
import { List, ListRow, Notice } from "./ui";

// 결과 화면 조각들. 회원 결과와 운영진 게임 결과가 함께 쓴다. 모두 조회 전용.

type Puppets = Record<number, number | null>;

function handiNote(t: RankedTeam, puppets: Puppets) {
  const puppet = puppets[t.teamNo];
  return `${t.raw} + 핸디 ${t.handicap}${puppet !== null && puppet !== undefined ? ` (꼭두각시 ${puppet})` : ""}`;
}

/** 팀 순위: 배지 + 팀·등수 + 큰 팀 점수. 점수가 다 들어오면 1등만 진하게. */
export function Scoreboard({
  ranked,
  puppets,
  complete,
  missing,
}: {
  ranked: RankedTeam[];
  puppets: Puppets;
  complete: boolean;
  missing: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      {!complete && <Notice>점수 입력 중 · {missing}명 남음</Notice>}
      <List>
        {ranked.map((t) => {
          const first = complete && t.rank === 1;
          return (
            <div key={t.teamNo} className="flex items-center gap-3 py-3">
              <TeamBadge teamNo={t.teamNo} winner={first} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-strong">
                  {teamName(t.teamNo)} · {t.rank}등
                </span>
                <span className="type-support text-muted">{handiNote(t, puppets)}</span>
              </span>
              <span className={`num-large ${first ? "" : "text-muted"}`}>{t.total}</span>
            </div>
          );
        })}
      </List>
    </div>
  );
}

type ChargeRow = { key: string; title: string; amount: number; note: string };

/**
 * 게임 정산을 팀 단위로 풀어 쓴다 (계산은 settle()이 이미 끝낸 charges 그대로).
 * - 아래 팀: 1인 금액 + "3등 → 1등 A팀 3명분 + 자기 팀 3명분"
 * - 가운데 팀: 자기 게임비만
 * - 인원이 더 많아 자기 몫만 내는 사람(위 팀 개인 최저, 아래 팀 개인 최고): 사람별로
 */
export function chargeRows(ranked: RankedTeam[], charges: Charge[], nameOf: (id: string) => string): ChargeRow[] {
  const k = ranked.length;
  const byRank = [...ranked].sort((a, b) => b.rank - a.rank);
  const rows: ChargeRow[] = [];
  for (const t of byRank) {
    const mine = charges.filter((c) => c.teamNo === t.teamNo);
    if (mine.length === 0) continue;
    const name = teamName(t.teamNo);
    const partner = ranked.find((p) => p.rank === k + 1 - t.rank)!;
    if (partner.teamNo === t.teamNo) {
      rows.push({
        key: `t${t.teamNo}`,
        title: `${name} ${t.members.length}명 · 1인`,
        amount: mine[0].amount,
        note: "가운데 순위 · 자기 게임비만",
      });
      continue;
    }
    const lower = t.rank > partner.rank;
    const losers = mine.filter((c) => c.kind === "loser");
    if (lower && losers.length > 0) {
      const covered = Math.min(partner.members.length, losers.length);
      rows.push({
        key: `t${t.teamNo}`,
        title: `${name} ${losers.length}명 · 1인`,
        amount: losers[0].amount,
        note: `${t.rank}등 → ${partner.rank}등 ${teamName(partner.teamNo)} ${covered}명분 + 자기 팀 ${losers.length}명분 = ${formatAmount(losers.reduce((s, c) => s + c.amount, 0))}원`,
      });
    }
    const extra = Math.abs(t.members.length - partner.members.length);
    for (const c of mine.filter((c) => c.kind === "self")) {
      const m = t.members.find((x) => x.memberId === c.memberId)!;
      rows.push({
        key: c.memberId,
        title: `${name} ${nameOf(c.memberId)}`,
        amount: c.amount,
        note: `${name}이 ${extra}명 더 많아 개인 ${lower ? "최고" : "최저"}(${m.score}+${m.handicap})는 자기 몫만`,
      });
    }
  }
  return rows;
}

/** 운영진 결과: 이번 게임 정산 목록 */
export function ChargeList({
  ranked,
  charges,
  nameOf,
}: {
  ranked: RankedTeam[];
  charges: Charge[];
  nameOf: (id: string) => string;
}) {
  return (
    <List>
      {chargeRows(ranked, charges, nameOf).map((r) => (
        <ListRow key={r.key} title={r.title} sub={r.note} value={formatAmount(r.amount)} dim={r.amount === 0} />
      ))}
    </List>
  );
}

/** 회원 결과: 이번 게임 1인 부담금 (팀별 한 줄) */
export function ChargeSummary({
  ranked,
  charges,
  nameOf,
  fee,
}: {
  ranked: RankedTeam[];
  charges: Charge[];
  nameOf: (id: string) => string;
  fee: number;
}) {
  const k = ranked.length;
  const byRank = [...ranked].sort((a, b) => b.rank - a.rank);
  return (
    <List>
      {byRank.map((t) => {
        const mine = charges.filter((c) => c.teamNo === t.teamNo);
        const partner = ranked.find((p) => p.rank === k + 1 - t.rank);
        const selfPayers = mine.filter((c) => c.kind === "self");
        let amount = 0;
        let note = "";
        const losers = mine.filter((c) => c.kind === "loser");
        if (losers.length > 0) {
          amount = losers[0].amount;
          note = partner ? `${teamName(partner.teamNo)} ${Math.min(partner.members.length, losers.length)}명분 포함` : "";
          if (selfPayers.length > 0)
            note += ` · ${selfPayers.map((c) => nameOf(c.memberId)).join(", ")}는 ${formatAmount(fee)}`;
        } else if (mine.every((c) => c.kind === "self")) {
          amount = fee;
          note = "자기 몫";
        } else if (selfPayers.length > 0) {
          note = `${selfPayers.map((c) => nameOf(c.memberId)).join(", ")}만 ${formatAmount(fee)}`;
        } else {
          note = "상대 팀이 냄";
        }
        return (
          <ListRow
            key={t.teamNo}
            title={`${teamName(t.teamNo)} ${t.members.length}명`}
            sub={note}
            value={formatAmount(amount)}
            dim={amount === 0}
          />
        );
      })}
    </List>
  );
}

/** 이 게임 전체 점수표 (점수 높은 순, 내 줄에 표시) */
export function ScoreTable({
  ranked,
  nameOf,
  scored,
  highlightMemberId,
}: {
  ranked: RankedTeam[];
  nameOf: (id: string) => string;
  scored: Record<string, number>;
  highlightMemberId?: string;
}) {
  const rows = ranked
    .flatMap((t) => t.members.map((m) => ({ ...m, teamNo: t.teamNo })))
    .sort((a, b) => (scored[b.memberId] ?? -1) - (scored[a.memberId] ?? -1));
  return (
    <List as="ol">
      {rows.map((r, i) => (
        <li key={r.memberId}>
          <ListRow
            lead={i + 1}
            title={nameOf(r.memberId)}
            me={r.memberId === highlightMemberId}
            sub={`${teamName(r.teamNo)} · 핸디 ${r.handicap > 0 ? `+${r.handicap}` : 0}`}
            value={scored[r.memberId] ?? "—"}
          />
        </li>
      ))}
    </List>
  );
}

/** 상대 대결: 같은 묶음끼리 한 줄. 점수+핸디가 가장 높은 사람을 진하게 (꼭두각시 포함). */
export function Duels({
  ranked,
  puppets,
  nameOf,
  scored,
}: {
  ranked: RankedTeam[];
  puppets: Puppets;
  nameOf: (id: string) => string;
  scored: Record<string, number>;
}) {
  const teams = [...ranked].sort((a, b) => a.teamNo - b.teamNo);
  const groups = [...new Set(teams.flatMap((t) => t.members.map((m) => m.groupNo)))].sort((a, b) => a - b);
  const lastGroup = Math.max(...groups);
  return (
    <List>
      {groups.map((g) => {
        const cells = teams.map((t) => {
          const m = t.members.find((x) => x.groupNo === g);
          if (m) {
            const s = scored[m.memberId];
            return {
              key: m.memberId,
              name: nameOf(m.memberId),
              note: s === undefined ? "—" : `${s}${m.handicap > 0 ? `+${m.handicap}` : ""}`,
              value: s === undefined ? null : s + m.handicap,
            };
          }
          const puppet = puppets[t.teamNo];
          return g === lastGroup && puppet !== null && puppet !== undefined
            ? { key: `p${t.teamNo}`, name: "꼭두각시", note: String(puppet), value: puppet }
            : { key: `e${t.teamNo}`, name: "", note: "", value: null };
        });
        const best = Math.max(...cells.map((c) => c.value ?? -1));
        const wins = (c: (typeof cells)[number]) =>
          c.value !== null && c.value === best && cells.filter((x) => x.value === best).length === 1;

        // 두 팀이면 점수가 가운데에서 만나게 마주 세운다
        if (cells.length === 2) {
          const [a, b] = cells;
          return (
            <div key={g} className="grid grid-cols-[minmax(0,1fr)_72px_72px_minmax(0,1fr)] items-center gap-3 py-3">
              <span className={`truncate ${wins(a) ? "type-strong" : "type-body text-muted"}`}>{a.name}</span>
              <span className={`num-medium text-right ${wins(a) ? "" : "text-muted"}`}>{a.note}</span>
              <span className={`num-medium ${wins(b) ? "" : "text-muted"}`}>{b.note}</span>
              <span className={`truncate text-right ${wins(b) ? "type-strong" : "type-body text-muted"}`}>
                {b.name}
              </span>
            </div>
          );
        }
        return (
          <div
            key={g}
            className="grid gap-3 py-3"
            style={{ gridTemplateColumns: `repeat(${Math.min(cells.length, 4)}, minmax(0, 1fr))` }}
          >
            {cells.map((c) => (
              <span key={c.key} className="flex min-w-0 flex-col">
                <span className={`truncate ${wins(c) ? "type-strong" : "type-body text-muted"}`}>{c.name}</span>
                <span className={`num-medium ${wins(c) ? "" : "text-muted"}`}>{c.note}</span>
              </span>
            ))}
          </div>
        );
      })}
    </List>
  );
}
