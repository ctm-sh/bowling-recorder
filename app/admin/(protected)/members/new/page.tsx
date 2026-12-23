import { PageHeader } from "@/components/PageHeader";
import { Content } from "@/components/ui";
import { createMember } from "../actions";
import { MemberForm } from "../MemberForm";

export default function NewMemberPage() {
  return (
    <>
      <PageHeader title="새 회원" back="/admin/members" backLabel="회원" />
      <Content>
        <MemberForm action={createMember} initial={{ name: "", tier: null, active: true, memo: null }} isNew />
      </Content>
    </>
  );
}
