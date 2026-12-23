"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { BottomBar } from "@/components/Flow";
import { PageHeader } from "@/components/PageHeader";
import { tierLabel } from "@/components/TierBadge";
import { CheckMark, List, primaryButton, SearchField, textButton } from "@/components/ui";
import { matchesName } from "@/lib/name-search";
import { setMe } from "./me-actions";

export type Pickable = { id: string; name: string; tier: number | null };

/** 받침이 있으면 "으로", 없거나 ㄹ받침이면 "로" */
function withRo(name: string) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  const final = code >= 0 && code < 11172 ? code % 28 : 0;
  return `${name}${final === 0 || final === 8 ? "로" : "으로"}`;
}

/**
 * 처음 들어온 회원이 자기 이름을 고르는 화면 (이 기기에 기억).
 * 검색창을 누르면 명단이 펼쳐지고, 이름을 고른 뒤 아래 버튼으로 시작한다.
 */
export function WhoAmI({
  members,
  currentId,
  back,
  backLabel,
}: {
  members: Pickable[];
  /** 이미 고른 이름 (다른 떼굴러로 바꾸러 왔을 때) */
  currentId?: string;
  back?: string;
  backLabel?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(currentId);
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // 명단은 검색창 포커스(blur)에 묶지 않는다. iOS 등 일부 기기는 이름을 누르는 순간
  // 포커스를 먼저 빼서, blur로 닫으면 탭이 닿기 전에 명단이 사라진다.
  // 대신 검색창·명단 바깥을 눌렀을 때만 닫는다.
  useEffect(() => {
    if (!open) return;
    function onOutside(e: PointerEvent) {
      if (!pickerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [open]);

  function pick(id: string) {
    setSelected(id);
    setOpen(false);
    inputRef.current?.blur();
  }

  function start() {
    if (!selected) return;
    startTransition(async () => {
      const result = await setMe(selected);
      if (result.error) setError(result.error);
      // ?pick=1 을 떼고 같은 화면을 내 기록으로 다시 그린다
      else router.replace(pathname);
    });
  }

  const q = query.trim();
  const visible = members.filter((m) => !q || matchesName(m.name, q));
  const chosen = members.find((m) => m.id === selected);

  return (
    <div>
      <PageHeader
        back={back}
        backLabel={backLabel}
        title="누구신가요?"
        sub="한 번만 고르면 이 기기에 기억돼요. 내 점수와 낼 금액을 바로 보여드려요."
      />

      <div ref={pickerRef} className="flex flex-col gap-3 px-5 pt-2">
        <SearchField
          id="who-search"
          label="이름 검색"
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            // 키보드가 올라와도 목록이 보이도록 검색창을 위로 올린다
            setTimeout(() => inputRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 300);
          }}
          onClick={() => setOpen(true)}
          placeholder="이름 검색 (초성도 돼요)"
          role="combobox"
          aria-expanded={open}
          aria-controls="who-am-i-list"
        />

        {open ? (
          <List
            as="ul"
            id="who-am-i-list"
            role="listbox"
            aria-label="회원 명단"
            className="max-h-[50dvh] overflow-y-auto overscroll-contain"
          >
            {visible.map((m) => {
              const on = m.id === selected;
              return (
                <li key={m.id} role="option" aria-selected={on}>
                  <button type="button" onClick={() => pick(m.id)} className="w-full text-left">
                    <PersonRow person={m} on={on} />
                  </button>
                </li>
              );
            })}
            {visible.length === 0 && (
              <li className="type-body py-5 text-muted">“{q}” 이름을 찾을 수 없어요.</li>
            )}
          </List>
        ) : (
          chosen && (
            <div className="border-b border-separator">
              <PersonRow person={chosen} on />
            </div>
          )
        )}
        <p className="type-support text-muted">
          {open
            ? `전체 ${members.length}명 중 ${visible.length}명 표시`
            : `전체 ${members.length}명 · 검색창을 눌러 찾아보세요`}
        </p>
        {error && <p className="type-support text-danger">{error}</p>}
      </div>

      <BottomBar>
        <button type="button" onClick={start} disabled={!chosen || pending} className={primaryButton}>
          {pending ? "잠시만요…" : chosen ? `${withRo(chosen.name)} 시작하기` : "이름을 골라주세요"}
        </button>
        <Link href="/admin/login" className={textButton}>
          운영진 로그인
        </Link>
      </BottomBar>
    </div>
  );
}

function PersonRow({ person, on }: { person: Pickable; on: boolean }) {
  return (
    <span className="flex items-center gap-3 py-3">
      <CheckMark on={on} round />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-strong truncate">{person.name}</span>
        <span className="type-support text-muted">{tierLabel(person.tier)}</span>
      </span>
    </span>
  );
}
