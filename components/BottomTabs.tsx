"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";

export type Tab = { href: string; label: string; icon: IconName };

/**
 * 하단 고정 탭바. 루트 탭(예: "/admin")은 정확히 일치할 때만 활성으로 본다.
 * 하단 고정 버튼(BottomBar)이 있는 화면에서는 숨는다 (globals.css).
 */
export function BottomTabs({ tabs, rootHref }: { tabs: Tab[]; rootHref: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="메뉴"
      className="tab-bar fixed inset-x-0 bottom-0 z-20 border-t border-separator bg-surface pt-2 pb-[max(env(safe-area-inset-bottom),12px)]"
    >
      <ul className="mx-auto grid max-w-[480px] grid-cols-5 px-2">
        {tabs.map((tab) => {
          // "/me"가 "/members"에 걸리지 않도록 경로 단위로 비교
          const active =
            tab.href === rootHref
              ? pathname === rootHref
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 flex-col items-center gap-1 text-[11px] leading-[14px] font-medium ${
                  active ? "text-foreground" : "text-muted"
                }`}
              >
                <span className={`rounded-full px-4 py-1 transition-colors ${active ? "bg-fill" : ""}`}>
                  <Icon name={tab.icon} size={20} />
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** 탭바에 가려지지 않도록 화면 맨 아래에 두는 여백 */
export function TabBarSpacer() {
  return <div aria-hidden className="tab-spacer h-[calc(76px+env(safe-area-inset-bottom))]" />;
}
