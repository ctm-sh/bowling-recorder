"use client";

import { useState } from "react";
import { Empty } from "@/components/PageHeader";
import { candidateLabel, tierLabel } from "@/components/TierBadge";
import { chip, Content, List, ListRow, SearchField, SectionTitle } from "@/components/ui";
import type { MemberWithStats } from "@/lib/db/members";

type Filter = "all" | "candidates" | "inactive";

export function MemberList({
  members,
  candidates,
  recentN,
}: {
  members: MemberWithStats[];
  /** 승급(up)·강등(down) 후보 */
  candidates: Record<string, "up" | "down">;
  recentN: number;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const candidateCount = Object.keys(candidates).length;
  const inactiveCount = members.filter((m) => !m.active).length;

  const q = query.trim();
  const matches = members.filter((m) => !q || m.name.includes(q));
  const candidateRows = matches.filter((m) => candidates[m.id]);
  const listed =
    filter === "inactive" ? matches.filter((m) => !m.active) : filter === "all" ? matches.filter((m) => m.active) : [];

  // 티어별로 묶는다 (미정은 맨 아래)
  const groups = new Map<number | null, MemberWithStats[]>();
  for (const m of [...listed].sort((a, b) => (a.tier ?? 99) - (b.tier ?? 99) || (b.avg ?? 0) - (a.avg ?? 0))) {
    groups.set(m.tier, [...(groups.get(m.tier) ?? []), m]);
  }

  return (
    <Content>
      <div className="flex flex-col gap-4">
        <SearchField
          id="mem-search"
          label="회원 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="이름 검색"
        />
        <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5">
          {(
            [
              ["all", "전체"],
              ["candidates", `심사 후보 ${candidateCount}`],
              ["inactive", `휴면 ${inactiveCount}`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={chip(filter === key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filter !== "inactive" && candidateRows.length > 0 && (
        <section>
          <SectionTitle note={`최근 ${recentN}게임 폼 기준`}>심사 후보</SectionTitle>
          <List>
            {candidateRows.map((m) => {
              const form = m.avg !== null && m.recentAvg !== null ? m.recentAvg - m.avg : null;
              return (
                <ListRow
                  key={m.id}
                  href={`/admin/members/${m.id}`}
                  title={m.name}
                  tag={candidateLabel[candidates[m.id]]}
                  sub={`${tierLabel(m.tier)} · 전체 ${m.avg?.toFixed(1) ?? "—"} → 최근 ${m.recentAvg?.toFixed(1) ?? "—"}`}
                  value={
                    form === null
                      ? undefined
                      : Math.abs(form) < 0.05
                        ? "0.0"
                        : `${form > 0 ? "+" : "−"}${Math.abs(form).toFixed(1)}`
                  }
                />
              );
            })}
          </List>
        </section>
      )}

      {[...groups].map(([tier, list]) => (
        <section key={String(tier)}>
          <SectionTitle note={`${list.length}명`}>{tierLabel(tier)}</SectionTitle>
          <List>
            {list.map((m) => (
              <ListRow
                key={m.id}
                href={`/admin/members/${m.id}`}
                title={m.name}
                dim={!m.active}
                sub={`에버 ${m.avg === null ? "—" : m.avg.toFixed(1)} · ${m.games}게임`}
              />
            ))}
          </List>
        </section>
      ))}

      {groups.size === 0 && (filter !== "candidates" || candidateRows.length === 0) && (
        <Empty>{filter === "candidates" ? "지금은 심사 후보가 없어요." : "회원이 없어요."}</Empty>
      )}
    </Content>
  );
}
