import { connection } from "next/server";
import { Empty, PageHeader } from "@/components/PageHeader";
import { Content, List, ListRow } from "@/components/ui";
import { listRankingMatches } from "@/lib/db/rankingMatches";
import { formatDateLong, rankingMatchTitle } from "@/lib/format";

export default async function PublicRankingMatchesPage() {
  await connection();
  const matches = (await listRankingMatches()).filter((m) => m.entryCount > 0);

  return (
    <>
      <PageHeader eyebrow={`랭킹전 ${matches.length}회`} title="랭킹전" />
      {matches.length === 0 ? (
        <Empty>아직 기록된 랭킹전이 없어요.</Empty>
      ) : (
        <Content>
          <List>
            {matches.map((m) => (
              <ListRow
                key={m.id}
                href={`/ranking-matches/${m.id}`}
                title={rankingMatchTitle(m.date)}
                tag={!m.closed_at && "실시간"}
                sub={`${formatDateLong(m.date)} · ${m.entryCount}명`}
              />
            ))}
          </List>
        </Content>
      )}
    </>
  );
}
