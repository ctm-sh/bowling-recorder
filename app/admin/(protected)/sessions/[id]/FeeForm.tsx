"use client";

import { useActionState, useState } from "react";
import { Field, primaryButton, secondaryButton, textInput } from "@/components/ui";
import { formatWon } from "@/lib/format";
import type { FormState } from "../actions";

export function FeeForm({
  action,
  fee,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  fee: number;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className="flex min-h-12 items-center gap-3 border-b border-separator">
        <span className="type-strong flex-1">게임비 · 1인 1게임</span>
        <span className="num-medium">{formatWon(fee)}</span>
        <button onClick={() => setEditing(true)} className="type-support-strong min-h-11 pl-2">
          수정
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <Field label="게임비 · 1인 1게임" htmlFor="fee" unit="원">
        <input
          id="fee"
          type="number"
          name="fee"
          inputMode="numeric"
          min={0}
          step={100}
          required
          autoFocus
          defaultValue={fee}
          className={textInput}
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setEditing(false)} className={secondaryButton}>
          취소
        </button>
        <button disabled={pending} className={primaryButton}>
          저장
        </button>
      </div>
      {state.error && <p className="type-support text-danger">{state.error}</p>}
    </form>
  );
}
