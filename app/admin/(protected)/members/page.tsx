import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { textLink } from "@/components/ui";
import { listMembers } from "@/lib/db/members";
import { getSettings } from "@/lib/db/settings";
import { tierCandidates } from "@/lib/domain/tiers";
import { MemberList } from "./MemberList";

export default async function AdminMembersPage() {
  const [members, settings] = await Promise.all([listMembers(), getSettings()]);
  const candidates = tierCandidates(members);

  return (
    <>
      <PageHeader
        eyebrow={`활동 회원 ${members.filter((m) => m.active).length}명`}
        title="회원"
        action={
          <Link href="/admin/members/new" className={textLink}>
            <Icon name="plus" className="mr-1" />
            회원 추가
          </Link>
        }
      />
      <MemberList members={members} candidates={candidates} recentN={settings.recent_n} />
    </>
  );
}
