import { listMembers } from "@/lib/db/members";
import { getMeId } from "@/lib/me";
import { MemberProfile } from "../MemberProfile";
import { WhoAmI } from "../WhoAmI";

export default async function MyRecordPage() {
  const [meId, members] = await Promise.all([getMeId(), listMembers()]);
  const me = members.find((m) => m.id === meId);

  if (!me) return <WhoAmI members={members.filter((m) => m.active)} />;

  return (
    <MemberProfile member={me} members={members} />
  );
}
