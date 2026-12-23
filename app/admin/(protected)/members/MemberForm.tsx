"use client";

import { useActionState, useState, type ReactNode } from "react";
import { BottomBar } from "@/components/Flow";
import { Icon } from "@/components/Icon";
import { Field, primaryButton, secondaryButton, SectionTitle, switchInput, textArea, textInput } from "@/components/ui";
import type { MemberFormState } from "./actions";

type Initial = { name: string; tier: number | null; active: boolean; memo: string | null };

const MAX_TIER = 14;

const tierText = (t: number | null) => (t === null ? "미정" : `${t}티어`);

/**
 * 회원 추가·수정 폼. 수정일 때는 "결정"(티어 변경 + 사유)과 "회원 정보"로 나눠 보여준다.
 * 저장은 한 번에 (기존 액션 그대로).
 */
export function MemberForm({
  action,
  initial,
  isNew,
  suggestion,
  children,
}: {
  action: (prev: MemberFormState, formData: FormData) => Promise<MemberFormState>;
  initial: Initial;
  isNew: boolean;
  /** 승급·강등 후보일 때: 바꿀 티어와 사유 초안 */
  suggestion?: { tier: number; reason: string };
  /** 저장 버튼 위에 이어 보여줄 내용 */
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [tier, setTier] = useState<number | null>(initial.tier);
  const [reason, setReason] = useState("");
  const tierChanged = !isNew && tier !== initial.tier;

  function applySuggestion() {
    if (!suggestion) return;
    setTier(suggestion.tier);
    setReason(suggestion.reason + "\n");
  }

  function step(delta: number) {
    setTier((t) => Math.min(MAX_TIER, Math.max(0, (t ?? (delta > 0 ? -1 : MAX_TIER + 1)) + delta)));
  }

  function hold() {
    setTier(initial.tier);
    setReason("");
  }

  const nameField = (
    <Field label="이름" htmlFor="member-name">
      <input id="member-name" name="name" required maxLength={20} defaultValue={initial.name} className={textInput} />
    </Field>
  );

  const rest = (
    <>
      <label className="flex min-h-12 items-center gap-3">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-strong">활동 중</span>
          <span className="type-support text-muted">끄면 참석 체크 목록에서 숨겨요 (휴면)</span>
        </span>
        <input type="checkbox" role="switch" name="active" defaultChecked={initial.active} className={switchInput} />
      </label>
      <Field label="메모" htmlFor="member-memo">
        <textarea id="member-memo" name="memo" rows={2} defaultValue={initial.memo ?? ""} className={textArea} />
      </Field>
    </>
  );

  const tierControl = (
    <div className="flex min-h-12 items-center gap-2">
      <input type="hidden" name="tier" value={tier === null ? "" : String(tier)} />
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="type-strong">{isNew ? "티어" : "변경할 티어"}</span>
        {tier === null ? (
          <span className="type-support text-muted">미정이면 가장 낮은 티어로 핸디를 계산해요</span>
        ) : (
          <button type="button" onClick={() => setTier(null)} className="type-support text-muted underline">
            미정으로 두기
          </button>
        )}
      </span>
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label="티어 숫자 줄이기 (승급)"
        className="flex size-11 shrink-0 items-center justify-center rounded-control bg-fill active:bg-separator"
      >
        <Icon name="minus" />
      </button>
      <span className="type-strong min-w-20 shrink-0 text-center" aria-live="polite">
        {tierChanged ? `${initial.tier ?? "미정"} → ${tierText(tier)}` : tierText(tier)}
      </span>
      <button
        type="button"
        onClick={() => step(1)}
        aria-label="티어 숫자 늘리기 (강등)"
        className="flex size-11 shrink-0 items-center justify-center rounded-control bg-fill active:bg-separator"
      >
        <Icon name="plus" />
      </button>
    </div>
  );

  return (
    <form action={formAction} className="flex flex-col gap-10">
      {isNew ? (
        <div className="flex flex-col gap-6">
          {nameField}
          {tierControl}
          {rest}
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-4">
            <SectionTitle>결정</SectionTitle>
            {tierControl}
            {suggestion && tier !== suggestion.tier && (
              <button type="button" onClick={applySuggestion} className={secondaryButton}>
                후보 반영: {suggestion.tier}티어로 바꾸고 근거 채우기
              </button>
            )}
            {tierChanged && (
              <Field
                label="사유 · 필수, 회원 이력에 남아요"
                htmlFor="member-reason"
                hint="숫자 근거 뒤에 운영진 판단(누구와 상의했는지 등)을 덧붙여 주세요."
              >
                <textarea
                  id="member-reason"
                  name="reason"
                  required
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="예: 최근 폼이 3티어 평균에 근접. 다만 3티어 상대 전적이 약해 한 달 뒤 재검토."
                  className={textArea}
                />
              </Field>
            )}
          </section>
          <section className="flex flex-col gap-4">
            <SectionTitle>회원 정보</SectionTitle>
            {nameField}
            {rest}
          </section>
        </>
      )}

      {children}

      <BottomBar>
        {state.error && <p className="type-support text-center text-danger">{state.error}</p>}
        {tierChanged ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={hold} className={secondaryButton}>
              보류
            </button>
            <button disabled={pending} className={primaryButton}>
              {pending ? "저장 중…" : "승인하고 저장"}
            </button>
          </div>
        ) : (
          <button disabled={pending} className={primaryButton}>
            {pending ? "저장 중…" : isNew ? "회원 추가" : "저장"}
          </button>
        )}
      </BottomBar>
    </form>
  );
}
