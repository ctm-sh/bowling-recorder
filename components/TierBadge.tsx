/** 티어 0(최상위) ~ 14, 미정 */
export function tierLabel(tier: number | null) {
  return tier === null ? "미정" : `${tier}티어`;
}

/** 티어 심사 후보 이름 */
export const candidateLabel = { up: "승급 후보", down: "강등 후보" } as const;
