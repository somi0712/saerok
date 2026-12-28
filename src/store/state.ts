import { useSyncExternalStore } from 'react';

// 여러 기능이 함께 읽는 앱 상태. 기능 하나만 쓰는 상태는 그 기능 폴더에서 createPersisted 로 만든다.
// ponytail: 기기 안 localStorage 저장 — 계정·가족 실시간 공유가 필요해지면 서버 저장소로 옮긴다.

/** 글자 크기 단계 (2차 수정: 폰에서 한 화면에 문제가 다 보이도록 보통보다 작은 두 단계를 더했다) */
export type FontSize = 16 | 18 | 20 | 22 | 24;
export const FONT_SIZES: FontSize[] = [16, 18, 20, 22, 24];
/** 단계별 본문 글자 크기(px) — design/tokens.css 의 :root[data-font] 와 같은 값 */
export const FONT_PX: Record<FontSize, number> = { 16: 13, 18: 14.5, 20: 16, 22: 18, 24: 20 };
export type PetKind = 'mongle' | 'saebom' | 'banjjak';
export type ModuleId = 'A' | 'B' | 'C' | 'D' | 'E';

export interface PracticeSession {
  id: string;
  at: string; // ISO
  task: 'order' | 'recall' | 'training' | 'check';
  correct: number;
  total: number;
  hints: number;
  strategy?: string; // 사용한 전략 (예: 묶기)
  burden?: 'easy' | 'ok' | 'hard'; // 느낀 부담
  minutes?: number;
  seconds?: number; // 훈련 세트의 평균 응답 시간 (초) — 이 기기에만 남긴다
  area?: string; // 훈련 세트의 영역 (A–E, mix)
  level?: number; // 훈련 세트의 단계
}

export interface Assessment {
  id: string;
  at: string;
  score: number; // 0–100
  level: number; // 1–10
  modules: Record<ModuleId, { correct: number; total: number; ms: number; hints: number; score?: number }>; // score: A안 영역 점수 S_i
}

export interface DiaryEntry {
  id: string;
  at: string;
  mood: string;
  text: string;
  photo?: string; // data URL (축소본)
  audio?: string; // data URL
}

/** 미래의 나에게 보내는 편지 — 이 기기에만 저장 */
export interface Letter {
  id: string;
  at: string; // 쓴 때
  sendAt: string; // 받을 때 (ISO)
  text: string;
  openedAt?: string;
}

export interface FamilyProposal {
  id: string;
  at: string;
  from: string; // 예: '딸 수진'
  kind: string; // 예: '횟수 줄이기'
  detail: string;
  status: 'pending' | 'accepted' | 'changed' | 'declined';
  answer?: string;
}

export interface AppState {
  version: 1;
  onboarded: boolean; // 체험 시작(13–16, 28)을 마쳤는지
  member: boolean; // 32 가입 완료 (데모 가입)
  profile: { name: string; ageBand: string; gender: string; methodFamiliarity: string };
  settings: { fontSize: FontSize; soundOn: boolean; voiceRate: number };
  consent: { use: boolean; share: boolean; research: boolean; cloud: boolean; at?: string }; // cloud: 내 기록을 서버에 보관
  typeResult?: { code: string; title: string; strategy: string; answers: Record<string, string> };
  pet: { kind?: PetKind; name?: string; seeds: number; snacks: number; grown: boolean };
  sessions: PracticeSession[];
  plan: { days: string[]; goals: string[]; at?: string; history: { at: string; days: string[]; goals: string[] }[] };
  assessments: Assessment[];
  attendance: string[];
  /** 포인트와 꾸미기 아이템 (5주차 회의) — 이 기기의 계정에만 저장 */
  rewards: {
    points: number;
    owned: string[];
    worn: string[];
    placed: string[];
    roomPositions?: Record<string, { x: number; y: number; scale?: number; layer?: number }>;
    log: { at: string; n: number; why: string }[];
    claims?: string[]; // 받은 미션 보상 (미션 id:기간 첫날)
  };
  training?: { level: number; accepted: boolean; at: string; areas?: Partial<Record<ModuleId, number>> }; // areas: 영역별 훈련 레벨
  diary: DiaryEntry[];
  letters: Letter[];
  family: {
    phone?: string; // 보호자 전화번호 (숫자만, 이 기기에만 저장)
    linked: boolean;
    share: { access: boolean; practice: boolean; diary: boolean };
    proposals: FamilyProposal[];
  };
}

export const initialState: AppState = {
  version: 1,
  onboarded: false,
  member: false,
  profile: { name: '', ageBand: '', gender: '', methodFamiliarity: '' },
  settings: { fontSize: 20, soundOn: true, voiceRate: 0.85 },
  consent: { use: false, share: false, research: false, cloud: false },
  pet: { seeds: 2, snacks: 0, grown: false },
  sessions: [],
  plan: { days: [], goals: [], history: [] },
  assessments: [],
  attendance: [],
  rewards: { points: 0, owned: [], worn: [], placed: [], log: [] },
  diary: [],
  letters: [],
  family: { linked: true, share: { access: true, practice: true, diary: false }, proposals: [] },
};

/** localStorage 에 저장되는 작은 상태 저장소. 저장이 막힌 브라우저에서도 메모리로 동작한다. */
function readStorage<T extends object>(key: string | null, initial: T): T {
  try {
    const raw = key && localStorage.getItem(key);
    if (raw) return { ...initial, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    /* 저장소를 못 쓰면 기본값으로 시작 */
  }
  return initial;
}

export function createPersisted<T extends object>(key: string | null, initial: T) {
  let storageKey = key;
  let value = readStorage(key, initial);
  const listeners = new Set<() => void>();
  const get = () => value;
  const set = (next: T | ((prev: T) => T)) => {
    value = typeof next === 'function' ? (next as (p: T) => T)(value) : next;
    try {
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* 용량 초과 등: 화면 상태는 유지 */
    }
    listeners.forEach((l) => l());
  };
  // For large user-authored entries: do not commit to memory or claim success on quota failure.
  // Write to the currently open account's key, never to the old shared migration key.
  const trySet = (next: T): 'saved' | 'memory' | 'quota' => {
    let result: 'saved' | 'memory' = storageKey ? 'saved' : 'memory';
    try {
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));
    } catch (e) {
      if (e instanceof DOMException && /quota/i.test(e.name)) return 'quota';
      result = 'memory';
    }
    value = next;
    listeners.forEach((l) => l());
    return result;
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  function use(): T;
  function use<S>(select: (s: T) => S): S;
  function use<S>(select?: (s: T) => S) {
    return useSyncExternalStore(subscribe, () => (select ? select(value) : value));
  }
  const reset = () => set(initial);
  const open = (key: string | null, seed = initial) => {
    storageKey = key;
    value = readStorage(key, seed);
    listeners.forEach((l) => l());
  };
  return { get, set, trySet, use, subscribe, reset, open };
}

export function readGuestPreferences() {
  const legacy = readStorage('saerok-app-v1', initialState);
  const guest = readStorage('saerok-guest-v2', legacy);
  const { onboarded, profile, settings, consent, pet } = guest;
  // 이름은 계정 닉네임으로만 부른다 — 이 브라우저에서 적은 이름을 로그인한 계정으로 옮기지 않는다
  return { onboarded, profile: { ...profile, name: '' }, settings, consent, pet: { ...initialState.pet, kind: pet.kind, name: pet.name } };
}

export const app = createPersisted<AppState>('saerok-guest-v2', { ...initialState, ...readGuestPreferences() });
export const useApp = app.use;

/** 포인트 더하기·쓰기. 기록은 최근 100개만 둔다. */
export function withPoints(s: AppState, n: number, why: string): AppState {
  if (!n) return s;
  const r = s.rewards ?? initialState.rewards;
  return { ...s, rewards: { ...r, points: Math.max(0, r.points + n), log: [...r.log, { at: new Date().toISOString(), n, why }].slice(-100) } };
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** 이번 주(월요일 시작)의 날짜인지 */
export function isThisWeek(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const next = new Date(monday);
  next.setDate(monday.getDate() + 7);
  return d >= monday && d < next;
}

export const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'] as const;
