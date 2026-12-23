"use client";

import { useActionState } from "react";
import { BottomBar } from "@/components/Flow";
import { Content, Field, primaryButton, textInput } from "@/components/ui";
import { createSession } from "../actions";

export function NewSessionForm({ today, defaultFee }: { today: string; defaultFee: number }) {
  const [state, action, pending] = useActionState(createSession, {});

  return (
    <form action={action}>
      <Content gap="gap-6">
        <Field label="날짜" htmlFor="session-date">
          <input id="session-date" type="date" name="date" required defaultValue={today} className={textInput} />
        </Field>
        <Field label="게임비 · 1인 1게임" htmlFor="session-fee" unit="원">
          <input
            id="session-fee"
            type="number"
            name="fee"
            inputMode="numeric"
            min={0}
            step={100}
            required
            defaultValue={defaultFee}
            className={textInput}
          />
        </Field>
        <p className="type-support text-muted">만들고 나서 참석자를 골라요.</p>
      </Content>

      <BottomBar>
        {state.error && <p className="type-support text-center text-danger">{state.error}</p>}
        <button disabled={pending} className={primaryButton}>
          {pending ? "만드는 중…" : "만들고 참석자 고르기"}
        </button>
      </BottomBar>
    </form>
  );
}
