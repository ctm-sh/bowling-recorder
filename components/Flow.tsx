import type { ReactNode } from "react";

const STEPS = ["참석", "팀 구성", "점수", "결과"] as const;
export type Step = (typeof STEPS)[number];

/** 정모 진행 단계 표시: 참석 → 팀 구성 → 점수 → 결과 */
export function StepBar({ current }: { current: Step }) {
  return <Steps steps={STEPS} at={STEPS.indexOf(current)} />;
}

/** 단계 표시 공통 모양. 지나온·현재 단계는 검정. */
export function Steps({
  steps,
  at,
  label = "진행 단계",
}: {
  steps: readonly string[];
  at: number;
  label?: string;
}) {
  return (
    <ol
      aria-label={label}
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((step, i) => (
        <li key={step} aria-current={i === at ? "step" : undefined} className="flex flex-col gap-2">
          <span className={`h-[3px] rounded-sm ${i <= at ? "bg-accent" : "bg-separator"}`} />
          <span className={i === at ? "type-support-strong" : `type-support ${i < at ? "" : "text-muted"}`}>
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * 하단 고정 액션 영역. 이 영역이 있는 화면에서는 탭바를 숨긴다 (globals.css).
 * 내용이 가려지지 않도록 같은 높이의 여백을 함께 둔다.
 */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="h-[calc(144px+env(safe-area-inset-bottom))]" />
      <div className="has-bottom-bar fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-[480px] flex-col gap-2 border-t border-separator bg-surface px-5 pt-3 pb-[max(env(safe-area-inset-bottom),20px)]">
        {children}
      </div>
    </>
  );
}
