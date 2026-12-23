"use client";

import { useActionState, useState } from "react";
import { BottomBar, StepBar } from "@/components/Flow";
import { PageHeader } from "@/components/PageHeader";
import { tierLabel } from "@/components/TierBadge";
import { CheckMark, Content, List, primaryButton, SearchField } from "@/components/ui";
import type { Candidate } from "@/lib/db/sessions";
import type { FormState } from "../../actions";

export function AttendanceForm({
  back,
  info,
  action,
  candidates,
  initial,
  locked,
}: {
  back: string;
  /** 날짜와 게임비 (게임비는 정모 화면에서 바꾼다) */
  info: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  candidates: Candidate[];
  initial: string[];
  locked: string[];
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [checked, setChecked] = useState(() => new Set(initial));
  const [query, setQuery] = useState("");
  const lockedSet = new Set(locked);

  function toggle(id: string) {
    if (lockedSet.has(id)) return;
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const q = query.trim();
  const visible = candidates.filter((c) => !q || c.name.includes(q));

  return (
    <form action={formAction}>
      {[...checked].map((id) => (
        <input key={id} type="hidden" name="member" value={id} />
      ))}

      <PageHeader
        back={back}
        backLabel="정모"
        steps={<StepBar current="참석" />}
        eyebrow={info}
        title={`참석자 ${checked.size}명`}
        sub="최근 참석 순"
      />
      <Content gap="gap-3">
        <SearchField
          id="att-search"
          label="회원 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`${candidates.length}명 중 검색`}
        />
        <List as="ul">
          {visible.map((c) => {
            const on = checked.has(c.id);
            const isLocked = lockedSet.has(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => toggle(c.id)}
                  aria-pressed={on}
                  className="flex w-full items-center gap-3 py-3 text-left"
                >
                  <CheckMark on={on} dim={isLocked} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-strong truncate">{c.name}</span>
                    <span className="type-support text-muted">
                      {isLocked
                        ? "게임 참여 중 · 해제할 수 없어요"
                        : `${tierLabel(c.tier)} · ${c.avg === null ? "기록 없음" : `에버 ${Math.round(c.avg)}`}`}
                    </span>
                  </span>
                  {c.lastAttended && (
                    <span className="type-support shrink-0 text-muted">최근 10회 중 {c.recentCount}회</span>
                  )}
                </button>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li className="type-body py-5 text-muted">&ldquo;{q}&rdquo; 이름을 찾을 수 없어요.</li>
          )}
        </List>
      </Content>

      <BottomBar>
        {state.error && <p className="type-support text-center text-danger">{state.error}</p>}
        <button disabled={pending} className={primaryButton}>
          {pending ? "저장 중…" : `${checked.size}명 참석 저장`}
        </button>
      </BottomBar>
    </form>
  );
}
