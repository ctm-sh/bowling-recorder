import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/PageHeader";
import { Content, List, ListRow, textLink } from "@/components/ui";
import { listRankingMatches } from "@/lib/db/rankingMatches";
import { formatDateLong, rankingMatchTitle } from "@/lib/format";

export default async function AdminRankingMatchesPage() {
  const matches = await listRankingMatches();

  return (
    <>
      <PageHeader
        eyebrow={`랭킹전 ${matches.length}회`}
        title="랭킹전"
        action={
          <Link href="/admin/ranking-matches/new" className={textLink}>
            <Icon name="plus" className="mr-1" />
            새 랭킹전
          </Link>
        }
      />
      {matches.length === 0 ? (
        <Empty>아직 랭킹전이 없어요. 오른쪽 위에서 새 랭킹전을 만들어요.</Empty>
      ) : (
        <Content>
          <List>
            {matches.map((m) => (
              <ListRow
                key={m.id}
                href={`/admin/ranking-matches/${m.id}`}
                title={rankingMatchTitle(m.date)}
                tag={!m.closed_at && "진행 중"}
                sub={`${formatDateLong(m.date)} · ${m.entryCount}명`}
              />
            ))}
          </List>
        </Content>
      )}
    </>
  );
}
