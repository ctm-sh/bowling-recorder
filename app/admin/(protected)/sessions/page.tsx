import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/PageHeader";
import { Content, List, ListRow, textLink } from "@/components/ui";
import { listSessions } from "@/lib/db/sessions";
import { formatDateLong, formatWon } from "@/lib/format";

export default async function AdminSessionsPage() {
  const sessions = await listSessions();

  return (
    <>
      <PageHeader
        eyebrow={`정모 ${sessions.length}회`}
        title="정모"
        action={
          <Link href="/admin/sessions/new" className={textLink}>
            <Icon name="plus" className="mr-1" />
            새 정모
          </Link>
        }
      />
      {sessions.length === 0 ? (
        <Empty>아직 정모가 없어요. 오른쪽 위에서 새 정모를 만들어요.</Empty>
      ) : (
        <Content>
          <List>
            {sessions.map((s) => (
              <ListRow
                key={s.id}
                href={`/admin/sessions/${s.id}`}
                title={formatDateLong(s.date)}
                tag={!s.closed_at && "진행 중"}
                sub={`${s.attendeeCount}명 · ${s.gameCount}게임 · ${formatWon(s.fee_per_game)}`}
              />
            ))}
          </List>
        </Content>
      )}
    </>
  );
}
