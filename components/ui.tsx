import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./Icon";

// 공통 모양. 상태가 없는 표시용 조각만 둔다.

const button =
  "type-strong flex h-12 w-full items-center justify-center gap-2 rounded-control px-2 text-center transition-colors disabled:bg-fill disabled:text-faint";

/** 주요 버튼 (화면에 하나) */
export const primaryButton = `${button} bg-accent text-white active:bg-black`;

/** 보조 버튼: 회색 바탕 */
export const secondaryButton = `${button} bg-fill text-foreground active:bg-separator`;

/** 테두리만 있는 버튼 */
export const outlineButton = `${button} border border-edge text-foreground active:bg-fill`;

/** 지우기 확인 버튼 */
export const dangerButton = `${button} bg-danger text-white`;

/** 글자만 있는 버튼 */
export const textButton = `${button} text-muted active:bg-fill`;

/** 제목·섹션 옆의 짧은 동작 */
export const textLink = "type-strong inline-flex min-h-11 items-center text-foreground";

// 입력 글자는 16px: 이보다 작으면 iOS가 화면을 확대한다
const field =
  "rounded-control border border-edge bg-surface text-base outline-none focus:border-accent focus:ring-1 focus:ring-accent";

export const textInput = `${field} h-12 w-full px-4`;
export const textArea = `${field} w-full px-4 py-3 leading-6`;

/** 목록 안의 작은 숫자 입력칸 (점수, 핸디) */
export const numberInput =
  "num-medium h-12 w-[88px] shrink-0 rounded-control border border-transparent bg-fill text-center outline-none placeholder:text-faint focus:border-accent focus:bg-surface focus:ring-1 focus:ring-accent disabled:opacity-60";

/** 라벨 + 입력칸. unit이 있으면 입력칸 오른쪽에 단위를 붙인다. */
export function Field({
  label,
  htmlFor,
  hint,
  unit,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  unit?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <label htmlFor={htmlFor} className="type-support-strong">
        {label}
      </label>
      {unit ? (
        <div className="relative [&>input]:pr-14">
          {children}
          <span className="type-body pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted">
            {unit}
          </span>
        </div>
      ) : (
        children
      )}
      {hint && <p className="type-support text-muted">{hint}</p>}
    </div>
  );
}

/** 검색칸 */
export function SearchField({ label, id, ...input }: { label: string; id: string } & ComponentProps<"input">) {
  return (
    <div className="flex h-11 items-center gap-2 rounded-control bg-fill px-3 focus-within:ring-2 focus-within:ring-accent">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="search" className="text-muted" />
      <input
        id={id}
        type="search"
        autoComplete="off"
        {...input}
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
      />
    </div>
  );
}

/** 칩: 선택하면 검정 채움 */
export function chip(selected: boolean) {
  return `type-support-strong inline-flex h-10 shrink-0 items-center gap-1 rounded-full px-4 transition-colors ${
    selected ? "bg-accent text-white" : "border border-edge text-muted"
  }`;
}

/** 켜고 끄는 스위치 (폼에서는 체크박스로 저장된다) */
export const switchInput =
  "relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-edge transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-6 before:rounded-full before:bg-surface before:transition-transform checked:bg-accent checked:before:translate-x-5";

/** 고름 표시. round는 하나만 고를 때. */
export function CheckMark({ on, round, dim }: { on: boolean; round?: boolean; dim?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-6 shrink-0 items-center justify-center ${round ? "rounded-full" : "rounded-inner"} ${
        on ? "bg-accent text-white" : "border border-edge"
      } ${dim ? "opacity-40" : ""}`}
    >
      {on && <Icon name="check" size={16} strokeWidth={2} />}
    </span>
  );
}

/** 화면 본문: 섹션 사이 간격을 한곳에서 정한다 */
export function Content({
  children,
  gap = "gap-8",
  className = "",
}: {
  children: ReactNode;
  gap?: string;
  className?: string;
}) {
  return <div className={`flex flex-col px-5 pt-2 pb-8 ${gap} ${className}`}>{children}</div>;
}

/** 섹션 제목 + 오른쪽 작은 설명 또는 동작 */
export function SectionTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 pb-1">
      <h2 className="type-heading shrink-0">{children}</h2>
      {note && <span className="type-support text-right text-muted">{note}</span>}
    </div>
  );
}

/** 행 사이에 선을 긋는 목록 */
export function List({
  as: As = "div",
  children,
  className = "",
  ...rest
}: {
  as?: "div" | "ul" | "ol";
  children: ReactNode;
  className?: string;
} & Omit<ComponentProps<"ul">, "ref">) {
  return (
    <As className={`[&>*]:border-b [&>*]:border-separator ${className}`} {...(rest as object)}>
      {children}
    </As>
  );
}

/** "나" 표시: 로고의 핀 + 나 */
export function MeMark() {
  return (
    <span className="type-support-strong inline-flex shrink-0 items-center gap-1 text-pin">
      <svg width="8" height="18" viewBox="0 0 16 36" fill="none" aria-hidden>
        <path
          d="M4.8 34C3.2 30 1.6 26.6 1.6 22.4C1.6 17 5.4 14.6 5.4 10.2C5.4 8 3.9 7.4 3.9 5C3.9 2.8 5.7 1.4 8 1.4C10.3 1.4 12.1 2.8 12.1 5C12.1 7.4 10.6 8 10.6 10.2C10.6 14.6 14.4 17 14.4 22.4C14.4 26.6 12.8 30 11.2 34Z"
          fill="var(--surface)"
          stroke="var(--accent)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M5.6 11.2H10.4M4.8 15H11.2" stroke="var(--pin)" strokeWidth="2.4" />
      </svg>
      나
    </span>
  );
}

/** 작은 표시 (진행 중, 승급 후보 등) */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="type-support inline-flex shrink-0 rounded-inner bg-fill px-2 font-normal">{children}</span>;
}

/** 목록 한 줄: [순위] 제목·설명 [값·보조] [화살표]. href가 있으면 누를 수 있다. */
export function ListRow({
  lead,
  title,
  tag,
  me,
  sub,
  value,
  note,
  href,
  dim,
}: {
  lead?: ReactNode;
  title: ReactNode;
  tag?: ReactNode;
  me?: boolean;
  sub?: ReactNode;
  value?: ReactNode;
  note?: ReactNode;
  href?: string;
  /** 0원, 휴면처럼 힘을 뺄 때 */
  dim?: boolean;
}) {
  const body = (
    <>
      {lead !== undefined && <span className="num-medium w-7 shrink-0">{lead}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className={`type-strong truncate ${dim ? "text-muted" : ""}`}>{title}</span>
          {tag && <Tag>{tag}</Tag>}
          {me && <MeMark />}
        </span>
        {sub && <span className="type-support text-muted">{sub}</span>}
      </span>
      {(value !== undefined || note) && (
        <span className="flex shrink-0 flex-col items-end">
          {value !== undefined && <span className={`num-medium ${dim ? "text-muted" : ""}`}>{value}</span>}
          {note && <span className="type-support text-muted">{note}</span>}
        </span>
      )}
      {href && <Icon name="chevronRight" className="text-faint" />}
    </>
  );
  const cls = "flex min-h-12 items-center gap-3 py-3";
  return href ? (
    <Link href={href} className={`${cls} active:bg-fill`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** 라벨 + 큰 숫자 + 보조 */
export function Stat({ label, value, note }: { label: ReactNode; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="type-support text-muted">{label}</span>
      <span className="num-large">{value}</span>
      {note && <span className="type-support text-muted">{note}</span>}
    </div>
  );
}

/** 화면에서 가장 큰 숫자 + 단위 */
export function BigNumber({ value, unit = "원" }: { value: ReactNode; unit?: string }) {
  return (
    <span className="flex items-baseline gap-1">
      <span className="num-display">{value}</span>
      <span className="type-heading">{unit}</span>
    </span>
  );
}

/** 알려 줄 말이 있을 때의 회색 상자 */
export function Notice({ children }: { children: ReactNode }) {
  return <p className="type-support rounded-control bg-fill px-4 py-3">{children}</p>;
}

export type SegmentOption = { key: string; label: ReactNode; href?: string };

/**
 * 세그먼트 컨트롤: 회색 바탕 + 선택 칸 흰색. href가 있으면 링크, 없으면 onSelect 버튼.
 * (onSelect는 클라이언트 컴포넌트 안에서만 넘길 수 있다)
 */
export function Segmented({
  options,
  value,
  onSelect,
  label,
}: {
  options: SegmentOption[];
  value: string;
  onSelect?: (key: string) => void;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid rounded-control bg-fill p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const selected = o.key === value;
        const cls = `type-support-strong flex h-9 items-center justify-center truncate rounded-inner px-1 transition-colors ${
          selected ? "bg-surface text-foreground" : "text-muted"
        }`;
        return o.href ? (
          <Link key={o.key} href={o.href} role="tab" aria-selected={selected} replace scroll={false} className={cls}>
            {o.label}
          </Link>
        ) : (
          <button
            key={o.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect?.(o.key)}
            className={cls}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
