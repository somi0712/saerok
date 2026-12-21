import type { ModuleId } from '@/store/state';

// 노션 「테스트&훈련」 A안 › 핵심 구현 수식. 영역 이름만 11/26 회의 결정(의미기억·일화기억·작업기억·시공간·언어유창성)을 따른다.

export interface Answer {
  m: ModuleId;
  correct: boolean;
  seconds: number;
  hint: boolean;
}

/** 적정 시간 T_o, 기준 제한 시간 T_m (11/26 회의: 답변 제한 15초) */
export const T_O = 5;
export const T_M = 15;
if (!(T_M > T_O)) throw new Error('제한 시간은 적정 시간보다 길어야 해요');

/** 속도 점수 = 1 − (T_a − T_o)/(T_m − T_o), 0~1로 제한. 적정 시간 안이면 1, 제한 시간을 넘으면 0. */
export const speedOf = (seconds: number) => Math.min(1, Math.max(0, 1 - (seconds - T_O) / (T_M - T_O)));

/** 자립도 (6주차 「초기 테스트 설계」): 힌트 없이 15초 안에 정답 1.0 · 힌트를 보거나 15초가 지난 뒤 정답 0.6 · 오답·건너뜀 0 */
export const autonomyOf = (a: Answer) => (!a.correct ? 0 : a.hint || a.seconds > T_M ? 0.6 : 1);

/** 문항 점수 = 자립도 70% + 속도 30%. 속도는 맞힌 문항에만 준다. */
export const itemScore = (a: Answer) => 0.7 * autonomyOf(a) + 0.3 * (a.correct ? speedOf(a.seconds) : 0);

/** 영역 점수 = 그 영역 문항 점수의 평균 × 100 */
export function areaScore(answers: Answer[]): number {
  if (!answers.length) return 0;
  return Math.round((answers.reduce((s, a) => s + itemScore(a), 0) / answers.length) * 100);
}

/** 영역 가중치 — 취약 영역이 같은 점수일 때 일화기억·작업기억을 먼저 고른다 (합 1) */
export const WEIGHTS: Record<ModuleId, number> = { A: 0.15, B: 0.3, C: 0.25, D: 0.15, E: 0.15 };

export function areaScores(answers: Answer[]): Record<ModuleId, number> {
  return Object.fromEntries((Object.keys(WEIGHTS) as ModuleId[]).map((m) => [m, areaScore(answers.filter((a) => a.m === m))])) as Record<ModuleId, number>;
}

/** 영역 점수의 평균 (문항 수가 영역마다 같으면 전체 문항 점수의 평균과 같다) */
export const totalOf = (areas: Record<ModuleId, number>) => {
  const ids = Object.keys(WEIGHTS) as ModuleId[];
  return Math.round(ids.reduce((s, m) => s + areas[m], 0) / ids.length);
};

/** 최종 점수 = 15문항 문항 점수의 평균 × 100 */
export const scoreOf = (answers: Answer[]) =>
  answers.length ? Math.round((answers.reduce((s, a) => s + itemScore(a), 0) / answers.length) * 100) : 0;

/** L_t = ⌈S_t/10⌉, 0점은 1단계 */
export const levelOf = (score: number) => Math.min(10, Math.max(1, Math.ceil(score / 10)));

/** 취약 영역: 점수가 가장 낮은 두 영역 (같으면 가중치가 큰 영역 먼저) */
export const weakAreas = (areas: Record<ModuleId, number>): ModuleId[] =>
  (Object.keys(WEIGHTS) as ModuleId[]).sort((a, b) => areas[a] - areas[b] || WEIGHTS[b] - WEIGHTS[a]).slice(0, 2);

export interface Course {
  questions: number; // 1회 문항 수
  perWeek: number; // 권장 주간 훈련 일수
  freq: string;
  minutes: string;
  difficulty: string;
}

/** 종합 레벨 → 훈련 강도·주기 (A안 훈련 메커니즘 매핑) */
export function courseOf(level: number): Course {
  if (level <= 2) return { questions: 3, perWeek: 7, freq: '매일 가볍게', minutes: '5분 안쪽', difficulty: '쉬움' };
  if (level <= 4) return { questions: 5, perWeek: 3, freq: '주 3회', minutes: '10분', difficulty: '쉬움' };
  if (level <= 6) return { questions: 6, perWeek: 4, freq: '주 4회', minutes: '12~15분', difficulty: '중간' };
  if (level <= 8) return { questions: 8, perWeek: 5, freq: '주 5회', minutes: '15~20분', difficulty: '중간' };
  return { questions: 10, perWeek: 7, freq: '원하는 만큼 매일', minutes: '20분', difficulty: '어려움' };
}
