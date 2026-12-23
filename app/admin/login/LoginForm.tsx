"use client";

import { useActionState, useState } from "react";
import { Field, primaryButton, textInput } from "@/components/ui";
import { login } from "../actions";

export function LoginForm({ autoFocus = true }: { autoFocus?: boolean }) {
  const [state, action, pending] = useActionState(login, {});
  // 휴대폰에서 빠르게 치면 키가 빠질 수 있어, 입력한 글자를 직접 확인할 수 있게 한다
  const [shown, setShown] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="운영진 공용 비밀번호" htmlFor="admin-pw">
        <div className="relative">
          <input
            id="admin-pw"
            type={shown ? "text" : "password"}
            name="password"
            required
            autoFocus={autoFocus}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={`${textInput} pr-20`}
          />
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-pressed={shown}
            className="type-support-strong absolute inset-y-0 right-0 min-w-11 px-4 text-muted"
          >
            {shown ? "숨기기" : "보기"}
          </button>
        </div>
      </Field>
      {state.error && <p className="type-support text-danger">{state.error}</p>}
      <button disabled={pending} className={primaryButton}>
        {pending ? "확인 중…" : "로그인"}
      </button>
    </form>
  );
}
