import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

/** "‹ 이전 화면" 링크 */
export function BackLink({ href, label = "뒤로" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="type-body flex min-h-12 items-center gap-1 pr-2">
      <Icon name="chevronLeft" />
      {label}
    </Link>
  );
}

/**
 * 화면 머리: [뒤로 … 오른쪽 동작] → 진행 단계 → 작은 글씨·제목·설명.
 * back이 없으면 제목부터 시작한다.
 */
export function PageHeader({
  title,
  eyebrow,
  sub,
  action,
  back,
  backLabel,
  topRight,
  steps,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  /** 제목 아래 보조 설명 */
  sub?: ReactNode;
  /** 제목 줄 오른쪽 */
  action?: ReactNode;
  back?: string;
  backLabel?: string;
  /** 뒤로 가기 줄 오른쪽 */
  topRight?: ReactNode;
  /** 제목 위의 진행 단계 */
  steps?: ReactNode;
}) {
  return (
    <header className={back ? "pt-2" : "pt-6"}>
      {back && (
        <div className="flex min-h-12 items-center justify-between gap-3 pr-5 pl-3">
          <BackLink href={back} label={backLabel} />
          {topRight}
        </div>
      )}
      {steps && <div className="px-5 py-2">{steps}</div>}
      <div className="flex items-end justify-between gap-3 px-5 py-3">
        <div className="flex min-w-0 flex-col gap-1">
          {eyebrow && <div className="type-support text-muted">{eyebrow}</div>}
          <h1 className="type-title">{title}</h1>
          {sub && <div className="type-support text-muted">{sub}</div>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}

/** 빈 목록 안내 */
export function Empty({ children }: { children: ReactNode }) {
  return <div className="type-body px-5 py-14 text-center text-muted">{children}</div>;
}
