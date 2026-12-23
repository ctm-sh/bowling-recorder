import { PageHeader } from "@/components/PageHeader";
import { Content } from "@/components/ui";
import { START_HREF, START_LABEL } from "@/lib/brand";
import { LoginForm } from "./LoginForm";

export default function AdminLoginPage() {
  return (
    <main className="min-h-dvh">
      <PageHeader
        back={START_HREF}
        backLabel={START_LABEL}
        title="운영진 로그인"
        sub="정모 진행, 팀 구성, 점수 입력은 운영진만 할 수 있어요."
      />
      <Content>
        <LoginForm />
      </Content>
    </main>
  );
}
