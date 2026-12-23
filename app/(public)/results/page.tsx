import { connection } from "next/server";
import { Empty, PageHeader } from "@/components/PageHeader";
import { Content, List, ListRow } from "@/components/ui";
import { listSessions } from "@/lib/db/sessions";
import { formatDateLong } from "@/lib/format";

export default async function ResultsPage() {
  await connection();
  const sessions = (await listSessions()).filter((s) => s.gameCount > 0);

  return (
    <>
      <PageHeader eyebrow={`정모 ${sessions.length}회`} title="결과" />
      {sessions.length === 0 ? (
        <Empty>아직 기록된 정모가 없어요.</Empty>
      ) : (
        <Content>
          <List>
            {sessions.map((s) => (
              <ListRow
                key={s.id}
                href={`/results/${s.id}`}
                title={formatDateLong(s.date)}
                tag={!s.closed_at && "진행 중"}
                sub={`${s.attendeeCount}명 · ${s.gameCount}게임`}
              />
            ))}
          </List>
        </Content>
      )}
    </>
  );
}
