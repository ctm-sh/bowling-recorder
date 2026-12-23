"use client";

import { useActionState } from "react";
import { BottomBar } from "@/components/Flow";
import { Content, Field, primaryButton, textInput } from "@/components/ui";
import { createRankingMatch } from "../actions";

export function NewMatchForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(createRankingMatch, {});

  return (
    <form action={action}>
      <Content gap="gap-6">
        <Field label="날짜" htmlFor="match-date">
          <input id="match-date" type="date" name="date" required defaultValue={today} className={textInput} />
        </Field>
        <p className="type-support text-muted">랭킹전은 달로 구분돼요. 같은 달에는 한 번만 만들 수 있어요.</p>
      </Content>

      <BottomBar>
        {state.error && <p className="type-support text-center text-danger">{state.error}</p>}
        <button disabled={pending} className={primaryButton}>
          {pending ? "만드는 중…" : "만들고 참가자 고르기"}
        </button>
      </BottomBar>
    </form>
  );
}
