import type { Metadata } from "next";
import { MinigameRanking } from "@/components/MinigameRanking";
import { PageHeader } from "@/components/PageHeader";
import { Content, SectionTitle } from "@/components/ui";
import { getMember } from "@/lib/db/members";
import { minigameRanking } from "@/lib/db/minigame";
import { getMeId } from "@/lib/me";
import { BowlingGame } from "./BowlingGame";

export const metadata: Metadata = { title: "미니게임" };

export default async function GamePage() {
  const [ranking, meId] = await Promise.all([minigameRanking(), getMeId()]);
  const me = meId ? await getMember(meId) : null;
  const myBest = ranking.find((r) => r.memberId === meId)?.best ?? null;

  return (
    <>
      <PageHeader back="/home" backLabel="홈" title="미니게임" />
      <Content>
        <BowlingGame meName={me?.member.name ?? null} myBest={myBest} />
        <section>
          <SectionTitle note="회원별 최고 점수">게임 랭킹</SectionTitle>
          <MinigameRanking ranking={ranking} meId={meId} limit={10} playLink={false} />
        </section>
      </Content>
    </>
  );
}
