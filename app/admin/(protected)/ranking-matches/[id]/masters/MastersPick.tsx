"use client";

import { useState, useTransition } from "react";
import { BottomBar } from "@/components/Flow";
import { CheckMark, Content, Field, List, Notice, primaryButton, textInput } from "@/components/ui";

type Entry = { memberId: string; name: string; rank: number; total: number; handicap: number };

export function MastersPick({
  entries,
  initialSize,
  initialExcluded,
  save,
}: {
  entries: Entry[];
  initialSize: number;
  initialExcluded: string[];
  save: (size: number, excluded: string[]) => Promise<{ error?: string }>;
}) {
  const [size, setSize] = useState(String(initialSize));
  const [excluded, setExcluded] = useState(() => new Set(initialExcluded));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const n = Number(size);
  const validSize = Number.isInteger(n) && n >= 2 && n <= entries.length;
  const available = entries.filter((e) => !excluded.has(e.memberId));
  const picks = new Set(validSize ? available.slice(0, n).map((e) => e.memberId) : []);
  const last = validSize ? available[n - 1] : undefined;
  const next = validSize ? available[n] : undefined;
  // 총점과 핸디까지 같아 순위로 가를 수 없을 때는 운영진이 한 명을 제외해서 정한다
  const tiedCut = !!last && !!next && last.total === next.total && last.handicap === next.handicap;
  const problem = !validSize
    ? `진출 인원은 2~${entries.length}명으로 입력해주세요.`
    : available.length < n
      ? "제외한 사람이 많아 진출 인원을 채울 수 없어요."
      : null;

  function toggle(id: string) {
    setExcluded((prev) => {
      const nextSet = new Set(prev);
      if (nextSet.has(id)) nextSet.delete(id);
      else nextSet.add(id);
      return nextSet;
    });
  }

  function confirm() {
    setError(undefined);
    startTransition(async () => {
      const result = await save(n, [...excluded]);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      <Content gap="gap-6">
        <Field label="진출 인원" htmlFor="masters-size" unit="명">
          <input
            id="masters-size"
            type="number"
            inputMode="numeric"
            min={2}
            max={entries.length}
            value={size}
            onChange={(e) => setSize(e.target.value)}
            onFocus={(e) => e.target.select()}
            className={textInput}
          />
        </Field>
        {tiedCut && (
          <Notice>
            {last.name}님과 {next.name}님이 동점이에요. 합의해서 진출하지 않는 사람을 제외해주세요.
          </Notice>
        )}

        <List as="ul">
          {entries.map((e) => {
            const out = excluded.has(e.memberId);
            const picked = picks.has(e.memberId);
            return (
              <li key={e.memberId} className="flex items-center gap-3 py-3">
                <CheckMark on={picked} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={`type-strong truncate ${out ? "text-muted line-through" : ""}`}>{e.name}</span>
                  <span className="type-support text-muted">
                    {e.rank}위 · {e.total}점{picked && " · 진출"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => toggle(e.memberId)}
                  aria-pressed={out}
                  aria-label={`${e.name} ${out ? "제외 취소" : "제외"}`}
                  className="type-support-strong min-h-11 pl-4"
                >
                  {out ? "되돌리기" : "제외"}
                </button>
              </li>
            );
          })}
        </List>
      </Content>

      <BottomBar>
        {(error || problem) && <p className="type-support text-center text-danger">{error ?? problem}</p>}
        <button onClick={confirm} disabled={pending || !!problem} className={primaryButton}>
          {pending ? "저장 중…" : "진출자 확정"}
        </button>
      </BottomBar>
    </div>
  );
}
