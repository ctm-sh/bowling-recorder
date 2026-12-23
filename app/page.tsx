import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { TEAM_NAME } from "@/lib/brand";
import { getMeId } from "@/lib/me";
import { AdminEntry } from "./AdminEntry";

// 첫 화면: 회원 / 운영진 입구. 이 기기에서 이름을 이미 골랐다면 바로 회원 홈으로.
// 단, 뒤로 가기·처음 화면 링크(?choose=1)로 온 경우에는 첫 화면을 보여준다.
export default async function StartPage({ searchParams }: PageProps<"/">) {
  const { choose } = await searchParams;
  if (!choose && (await getMeId())) redirect("/home");

  return (
    <main className="flex min-h-dvh flex-col px-5 pt-10 pb-8">
      <Image
        src="/icon-512.png"
        alt={`${TEAM_NAME} 볼링 클럽`}
        width={48}
        height={48}
        priority
        className="rounded-[11px]"
      />
      <h1 className="type-title mt-4">
        점수, 팀, 핸디, 정산을
        <br />
        한곳에서
      </h1>

      {/* 화면이 짧으면 그림이 먼저 줄어들어 아래 선택지가 가려지지 않는다 */}
      <div className="relative -mx-5 min-h-44 flex-1">
        <Image
          src="/start-visual.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 480px) 100vw, 480px"
          className="object-contain"
        />
      </div>

      <p className="type-support text-muted">어떻게 들어오셨나요?</p>
      <Link href="/home" className="flex items-center gap-4 border-b border-separator py-4">
        <Icon name="user" size={20} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-heading">회원</span>
          <span className="type-support text-muted">로그인 없이 내 점수, 낼 금액, 기록을 봐요</span>
        </span>
        <Icon name="chevronRight" className="text-faint" />
      </Link>
      <AdminEntry />
      <p className="type-support pt-4 text-muted">
        회원 화면은 링크가 있는 누구나 볼 수 있어요. 수정은 운영진만 할 수 있어요.
      </p>
    </main>
  );
}
