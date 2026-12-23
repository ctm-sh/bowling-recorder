import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { MemberInsights } from "@/components/MemberInsights";
import { PageHeader } from "@/components/PageHeader";
import { candidateLabel, tierLabel } from "@/components/TierBadge";
import { Content, List, ListRow, SectionTitle, Stat } from "@/components/ui";
import { legacyScores, playedGames } from "@/lib/db/memberRecord";
import { getMember, listMembers } from "@/lib/db/members";
import { getSettings } from "@/lib/db/settings";
import { effectiveTier, personalHandicap } from "@/lib/domain/teams";
import { suggestTier, tierReferences } from "@/lib/domain/tiers";
import { memberInsights } from "@/lib/insights";
import { updateMember } from "../actions";
import { MemberForm } from "../MemberForm";

export default async function MemberDetailPage({ params }: PageProps<"/admin/members/[id]">) {
  const { id } = await params;
  const data = await getMember(id);
  if (!data) notFound();
  const [members, games, legacy, settings] = await Promise.all([
    listMembers(),
    playedGames(id),
    legacyScores(id),
    getSettings(),
  ]);
  const { tierChanges } = data;
  const member = members.find((m) => m.id === id)!;

  const byId = new Map(members.map((m) => [m.id, m]));
  const insights = memberInsights(id, games);
  const refs = tierReferences(members);
  const suggestion = suggestTier(member, refs);
  const form = member.avg !== null && member.recentAvg !== null ? member.recentAvg - member.avg : null;

  // 티어 변경 사유 초안: 숫자 근거를 미리 채워 둔다
  const lower = insights.byTier.filter((t) => member.tier !== null && t.tier < member.tier);
  const vsUpper = lower.reduce((acc, t) => ({ wins: acc.wins + t.wins, losses: acc.losses + t.losses }), {
    wins: 0,
    losses: 0,
  });
  const draftReason =
    suggestion.kind === "none"
      ? undefined
      : [
          `최근 ${member.recentGames}게임 에버 ${suggestion.recentAvg.toFixed(1)} (전체 ${member.avg?.toFixed(1) ?? "—"})`,
          `${tierLabel(suggestion.to)} 경계 ${suggestion.threshold.toFixed(1)} ${suggestion.kind === "up" ? "이상" : "이하"}`,
          vsUpper.wins + vsUpper.losses > 0 ? `상위 티어 상대 ${vsUpper.wins}승 ${vsUpper.losses}패` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  // 근거 2: 지금 나보다 위 티어인 상대와의 전적
  const upperOpponents = insights.opponents.filter((o) => {
    const t = byId.get(o.opponentId)?.tier;
    return member.tier !== null && t !== null && t !== undefined && t < member.tier;
  });

  return (
    <>
      <PageHeader
        back="/admin/members"
        backLabel="회원"
        eyebrow={suggestion.kind !== "none" && candidateLabel[suggestion.kind]}
        title={member.name}
        sub={[
          `현재 ${tierLabel(member.tier)}`,
          `핸디 ${personalHandicap(effectiveTier(member.tier), settings.handicap_table)}`,
          `${member.games}게임`,
          !member.active && "휴면",
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      <Content gap="gap-10">
        <section className="flex flex-col gap-4">
          <SectionTitle>근거 1 · 점수</SectionTitle>
          <div className="grid grid-cols-3 gap-4">
            <Stat label="전체 에버" value={member.avg === null ? "—" : member.avg.toFixed(1)} />
            <Stat
              label={`최근 ${Math.min(settings.recent_n, member.recentGames)}게임`}
              value={member.recentAvg === null ? "—" : member.recentAvg.toFixed(1)}
            />
            <Stat
              label="폼"
              value={form === null ? "—" : `${form > 0 ? "+" : form < 0 ? "−" : ""}${Math.abs(form).toFixed(1)}`}
            />
          </div>
          {member.tier !== null && member.avg !== null && member.recentAvg !== null && (
            <TierBand tier={member.tier} refs={refs} avg={member.avg} recent={member.recentAvg} />
          )}
          {suggestion.kind !== "none" ? (
            <p className="type-support text-muted">
              최근 {member.recentGames}게임 에버 {suggestion.recentAvg.toFixed(1)}가 {tierLabel(suggestion.to)} 경계(
              {tierLabel(member.tier)} 기준 {refs[member.tier!].toFixed(0)}과 {tierLabel(suggestion.to)} 기준{" "}
              {refs[suggestion.to].toFixed(0)}의 중간) {suggestion.threshold.toFixed(1)}
              {suggestion.kind === "up" ? "을 넘었어요." : "보다 낮아요."} 결정은 상대 전적까지 보고 운영진이 사유와
              함께 내려요.
            </p>
          ) : (
            member.recentGames < 10 && (
              <p className="type-support text-muted">최근 게임이 10게임 이상이어야 후보를 계산해요.</p>
            )
          )}
        </section>

        <section>
          <SectionTitle>근거 2 · 위 티어 상대 전적</SectionTitle>
          <List>
            {upperOpponents.map((o) => (
              <ListRow
                key={o.opponentId}
                title={byId.get(o.opponentId)?.name ?? "?"}
                sub={tierLabel(byId.get(o.opponentId)?.tier ?? null)}
                value={rate(o.wins, o.losses)}
                note={`${o.wins}승 ${o.losses}패${o.draws > 0 ? ` ${o.draws}무` : ""}`}
              />
            ))}
            <ListRow
              title="위 티어 상대 합계"
              sub="그 게임 때 티어 기준"
              value={rate(vsUpper.wins, vsUpper.losses)}
              note={vsUpper.wins + vsUpper.losses === 0 ? "기록 없음" : `${vsUpper.wins}승 ${vsUpper.losses}패`}
            />
          </List>
        </section>

        <section>
          <SectionTitle>티어 이력</SectionTitle>
          {tierChanges.length === 0 ? (
            <p className="type-body text-muted">아직 없어요.</p>
          ) : (
            <List>
              {tierChanges.map((c) => (
                <ListRow
                  key={c.id}
                  title={`${c.from_tier ?? "미정"} → ${tierLabel(c.to_tier)}`}
                  sub={
                    <span className="whitespace-pre-wrap">
                      {new Date(c.created_at).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }).replaceAll("-", ".")}
                      {" · "}
                      {c.reason}
                    </span>
                  }
                />
              ))}
            </List>
          )}
        </section>

        <MemberForm
          action={updateMember.bind(null, member.id)}
          initial={member}
          isNew={false}
          suggestion={suggestion.kind === "none" ? undefined : { tier: suggestion.to, reason: draftReason! }}
        >
          <details className="group border-y border-separator">
            <summary className="flex cursor-pointer list-none items-center gap-3 py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-strong">전체 기록 보기</span>
                <span className="type-support text-muted">상대별 전적 · 게임 기록</span>
              </span>
              <Icon name="chevronRight" className="text-faint transition-transform group-open:rotate-90" />
            </summary>
            <div className="flex flex-col gap-10 py-6">
              <MemberInsights
                avg={member.avg}
                games={member.games}
                recentAvg={member.recentAvg}
                recentGames={member.recentGames}
                recentN={settings.recent_n}
                insights={insights}
                legacy={legacy}
                profileHref={(m) => `/admin/members/${m}`}
                nameOf={(m) => byId.get(m)?.name ?? "?"}
                tierOf={(m) => byId.get(m)?.tier ?? null}
              />
            </div>
          </details>
        </MemberForm>
      </Content>
    </>
  );
}

function rate(wins: number, losses: number) {
  return wins + losses === 0 ? "—" : `${Math.round((wins / (wins + losses)) * 100)}%`;
}

/**
 * 아래·현재·위 티어 기준 에버 띠. 칸 경계는 후보 판정과 같은 "두 티어 기준의 중간".
 * 검정 점 = 최근 폼, 회색 점 = 전체 에버.
 */
function TierBand({ tier, refs, avg, recent }: { tier: number; refs: number[]; avg: number; recent: number }) {
  const zones = [tier + 1, tier, tier - 1].filter((t) => t >= 0 && t < refs.length);
  const lo = Math.min(refs[zones[0]] - 8, avg, recent) - 2;
  const hi = Math.max(refs[zones.at(-1)!] + 8, avg, recent) + 2;
  const pos = (n: number) => `${((n - lo) / (hi - lo)) * 100}%`;
  const bounds = zones.slice(1).map((t, i) => (refs[zones[i]] + refs[t]) / 2);
  const edges = [lo, ...bounds, hi];
  const dot = "absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface";
  return (
    <div className="flex flex-col gap-2">
      <div className="type-support flex gap-4">
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-accent" />
          최근 {recent.toFixed(1)}
        </span>
        <span className="flex items-center gap-2 text-muted">
          <span className="size-2 rounded-full bg-faint" />
          전체 {avg.toFixed(1)}
        </span>
      </div>
      <div
        role="img"
        aria-label={`티어별 기준 에버 위치: 최근 폼 ${recent.toFixed(1)}, 전체 에버 ${avg.toFixed(1)}`}
        className="relative h-4"
      >
        {zones.map((t, i) => (
          <div
            key={t}
            className="absolute inset-y-1 px-0.5"
            style={{ left: pos(edges[i]), width: `calc(${pos(edges[i + 1])} - ${pos(edges[i])})` }}
          >
            <div className={`h-full rounded ${t === tier ? "bg-edge" : "bg-fill"}`} />
          </div>
        ))}
        <div className={`${dot} bg-faint`} style={{ left: pos(avg) }} />
        <div className={`${dot} bg-accent`} style={{ left: pos(recent) }} />
      </div>
      <div
        className="type-support grid text-center text-muted"
        style={{ gridTemplateColumns: zones.map((_, i) => `${edges[i + 1] - edges[i]}fr`).join(" ") }}
      >
        {zones.map((t) => (
          <span key={t} className="truncate">
            {t}티어 ~{Math.round(refs[t])}
          </span>
        ))}
      </div>
    </div>
  );
}
