// 노션 「주차별 계획 & 회의」 5주차(12/15) 결정 — 사용자 화면과 관리자 화면이 같은 기준을 읽는다.

/** 레벨 1–10 난이도 구간. 타깃이 전 연령으로 넓어져 위쪽 상한을 올리고 구간별 역할을 다시 정했다. */
export const LEVEL_BANDS = [
  { id: 'intro', name: '입문', from: 1, to: 3, desc: '일상생활 소재로 부담 없이 기억 방법을 익혀요.' },
  { id: 'middle', name: '중급', from: 4, to: 7, desc: '작업기억과 집중력을 본격적으로 쓰고, 정보의 양과 복합도가 점점 늘어요.' },
  { id: 'challenge', name: '고난도', from: 8, to: 10, desc: '제한 시간 안에 빠르게 처리하고 깊이 떠올리는 챌린지 구간이에요.' },
] as const;
export type LevelBand = (typeof LEVEL_BANDS)[number];

export const bandOf = (level: number): LevelBand =>
  LEVEL_BANDS.find((b) => level >= b.from && level <= b.to) ?? (level > 10 ? LEVEL_BANDS[2] : LEVEL_BANDS[0]);

/**
 * 나의 기억력 찾기(기초 테스트) 결과로 정하는 시작 단계 — 6주차 「초기 테스트 설계」 3. 시작 레벨 판정.
 * 평균 점수 90점 이상 8~10단계, 75~89점 5~7단계, 55~74점 3~4단계, 35~54점 2단계, 35점 미만 1단계.
 * 구간 안에서는 점수가 높을수록 위 단계에서 시작한다.
 */
export const START_LEVELS = [
  { min: 90, from: 8, to: 10 },
  { min: 75, from: 5, to: 7 },
  { min: 55, from: 3, to: 4 },
  { min: 35, from: 2, to: 2 },
  { min: 0, from: 1, to: 1 },
] as const;

export function startLevelOf(score: number): number {
  const s = Math.min(100, Math.max(0, score));
  const i = START_LEVELS.findIndex((b) => s >= b.min);
  const b = START_LEVELS[i];
  const top = i === 0 ? 100 : START_LEVELS[i - 1].min - 1;
  const steps = b.to - b.from + 1;
  const width = (top - b.min + 1) / steps;
  return Math.min(b.to, b.from + Math.floor((s - b.min) / width));
}

/** 훈련 제한 시간 (초): 기초 테스트 평균 응답 시간 + 여유 3초, 10–30초 안으로 보정. 기초 테스트는 15초 고정. */
export const TEST_LIMIT = 15;
export const TIME_BONUS = 3;
export const TIME_MIN = 10;
export const TIME_MAX = 30;

export function trainingLimitOf(avgSeconds: number | undefined): number {
  if (avgSeconds == null || !Number.isFinite(avgSeconds) || avgSeconds <= 0) return TEST_LIMIT;
  return Math.min(TIME_MAX, Math.max(TIME_MIN, Math.round(avgSeconds + TIME_BONUS)));
}

/** 테스트 기록(영역별 응답 시간 합 ms · 문항 수)의 평균 응답 시간 (초) */
export function avgSecondsOf(modules: Record<string, { total: number; ms: number }> | undefined): number | undefined {
  if (!modules) return undefined;
  const rows = Object.values(modules);
  const total = rows.reduce((n, r) => n + r.total, 0);
  return total ? rows.reduce((n, r) => n + r.ms, 0) / 1000 / total : undefined;
}
