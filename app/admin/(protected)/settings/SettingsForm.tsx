"use client";

import { useActionState } from "react";
import { Field, primaryButton, SectionTitle, textInput } from "@/components/ui";
import { saveSettings } from "./actions";

const TIERS = Array.from({ length: 15 }, (_, i) => i);

export function SettingsForm({
  table,
  fee,
  recentN,
  sheetUrl,
}: {
  table: Record<string, number>;
  fee: number;
  recentN: number;
  sheetUrl: string;
}) {
  const [state, action, pending] = useActionState(saveSettings, {});

  return (
    <form action={action} className="flex flex-col gap-10">
      <section className="flex flex-col gap-2">
        <SectionTitle note="상대끼리 차이만큼 받아요">티어별 핸디표</SectionTitle>
        <div className="grid grid-cols-5 gap-2">
          {TIERS.map((t) => (
            <label
              key={t}
              className="flex flex-col items-center gap-1 rounded-inner border border-edge py-3 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent"
            >
              <span className="type-support text-muted">{t}티어</span>
              <input
                name={`h${t}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={300}
                required
                defaultValue={table[String(t)] ?? 0}
                className="num-medium w-full bg-transparent text-center outline-none"
              />
            </label>
          ))}
        </div>
        <p className="type-support text-muted">바꾸면 다음에 만드는 게임부터 적용돼요.</p>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>정모 기본값</SectionTitle>
        <Field label="게임비 · 1인 1게임" htmlFor="set-fee" unit="원">
          <input
            id="set-fee"
            name="fee"
            type="number"
            inputMode="numeric"
            min={0}
            step={100}
            required
            defaultValue={fee}
            className={textInput}
          />
        </Field>
        <Field
          label="최근 폼 기준"
          htmlFor="set-form"
          unit="게임"
          hint="최근 에버와 승급·강등 후보를 이 게임 수로 계산해요."
        >
          <input
            id="set-form"
            name="recent_n"
            type="number"
            inputMode="numeric"
            min={5}
            max={200}
            required
            defaultValue={recentN}
            className={textInput}
          />
        </Field>
        <p className="type-support text-muted">정산은 100원 단위로 올림해요.</p>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>구글 시트</SectionTitle>
        <Field
          label="내보낼 시트 주소"
          htmlFor="set-sheet"
          hint="시트 주소창의 URL을 그대로 붙여넣으세요. 비워두면 내보내지 않아요."
        >
          <input
            id="set-sheet"
            name="sheet"
            type="url"
            defaultValue={sheetUrl}
            placeholder="https://docs.google.com/spreadsheets/d/…"
            className={textInput}
          />
        </Field>
        {state.error && <p className="type-support text-danger">{state.error}</p>}
        {state.saved && !state.error && <p className="type-support text-success">저장했어요.</p>}
        <button disabled={pending} className={primaryButton}>
          {pending ? "저장 중…" : "설정 저장"}
        </button>
      </section>
    </form>
  );
}
