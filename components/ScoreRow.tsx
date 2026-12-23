"use client";

import type { Ref } from "react";
import { Icon } from "./Icon";
import { TeamBadge } from "./TeamBadge";
import { numberInput } from "./ui";

export type SaveStatus = "saving" | "saved" | "error";

/** 점수 입력 묶음의 머리: 배지 + 팀 이름 + 합계 */
export function ScoreGroupHead({
  teamNo,
  label,
  note,
  total,
}: {
  teamNo: number | null;
  label: string;
  note: string;
  total: number;
}) {
  return (
    <div className="flex items-center gap-3 pb-2">
      {teamNo !== null && <TeamBadge teamNo={teamNo} />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-heading">{label}</span>
        <span className="type-support text-muted">{note}</span>
      </span>
      <span className="num-large">{total}</span>
    </div>
  );
}

/** 이름 · 핸디 · 저장 상태 · 점수칸 한 줄 */
export function ScoreRow({
  id,
  name,
  handicap,
  value,
  status,
  error,
  readOnly,
  inputRef,
  onChange,
  onCommit,
  onEnter,
}: {
  id: string;
  name: string;
  handicap: number;
  value: string;
  status?: SaveStatus;
  error?: string;
  readOnly: boolean;
  inputRef: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
  onCommit: (value: string) => void;
  onEnter: () => void;
}) {
  return (
    <div className="py-2">
      <div className="flex items-center gap-3">
        <label htmlFor={`score-${id}`} className="flex min-w-0 flex-1 flex-col">
          <span className="type-strong truncate">{name}</span>
          <span className="type-support text-muted">{handicap > 0 ? `핸디 +${handicap}` : "핸디 없음"}</span>
        </label>
        <span className="flex w-5 justify-center" aria-live="polite">
          {status === "saving" && <span className="type-support text-muted">…</span>}
          {status === "saved" && <Icon name="check" className="text-success" label="저장됨" />}
        </span>
        <input
          id={`score-${id}`}
          ref={inputRef}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={3}
          enterKeyHint="next"
          autoComplete="off"
          placeholder="—"
          disabled={readOnly}
          aria-invalid={status === "error"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => onCommit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onEnter();
            }
          }}
          className={`${numberInput} ${status === "error" ? "border-danger!" : ""}`}
        />
      </div>
      {error && <p className="type-support pt-1 text-right text-danger">{error}</p>}
    </div>
  );
}
