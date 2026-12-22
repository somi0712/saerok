// 미션 — 출석·맞춤 연습·기억 일기를 하면 포인트를 받고, 포인트로 캐릭터 옷과 공간을 꾸민다.
// 노션에 미션 목록이 따로 정해져 있지 않아, 5주차(12/15) 「즉각적 피드백 & 동기부여」의 포인트 원칙에 맞춰 기본값을 정했다.
// 사용자 화면(미션)과 관리자 화면(운영 기준)이 이 목록을 같이 읽는다.
import type { AppState } from '@/store/state';

export type MissionScope = 'daily' | 'weekly';
export interface Mission {
  id: string;
  scope: MissionScope;
  title: string;
  goal: number; // 이만큼 하면 완료
  reward: number; // 받는 포인트
  kind: 'attend' | 'train' | 'diary';
  to: 'missions' | 'training' | 'diary'; // 하러 가는 화면
}

export const MISSIONS: Mission[] = [
  { id: 'attend', scope: 'daily', title: '오늘 출석 체크하기', goal: 1, reward: 2, kind: 'attend', to: 'missions' },
  { id: 'train', scope: 'daily', title: '맞춤 연습 1세트 하기', goal: 1, reward: 5, kind: 'train', to: 'training' },
  { id: 'diary', scope: 'daily', title: '기억 일기 한 줄 쓰기', goal: 1, reward: 5, kind: 'diary', to: 'diary' },
  { id: 'attend5', scope: 'weekly', title: '이번 주 5일 출석하기', goal: 5, reward: 10, kind: 'attend', to: 'missions' },
  { id: 'train3', scope: 'weekly', title: '이번 주 맞춤 연습 3세트 하기', goal: 3, reward: 15, kind: 'train', to: 'training' },
  { id: 'diary3', scope: 'weekly', title: '이번 주 기억 일기 3번 쓰기', goal: 3, reward: 10, kind: 'diary', to: 'diary' },
];

const ymd = (d: Date) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

/** 미션 기간: 오늘(자정부터) 또는 이번 주(월요일부터). key는 기간의 첫날. */
export function periodOf(scope: MissionScope, now: Date): { from: Date; to: Date; key: string } {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (scope === 'weekly') from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
  const to = new Date(from);
  to.setDate(to.getDate() + (scope === 'weekly' ? 7 : 1));
  return { from, to, key: ymd(from) };
}

const inRange = (iso: string, from: Date, to: Date) => {
  const t = new Date(iso).getTime();
  return t >= from.getTime() && t < to.getTime();
};

export type MissionState = Pick<AppState, 'attendance' | 'sessions' | 'diary'> & { rewards?: Pick<AppState['rewards'], 'claims'> };

/** 기간 안에 한 횟수 */
export function progressOf(m: Mission, s: MissionState, now: Date): number {
  const { from, to } = periodOf(m.scope, now);
  if (m.kind === 'attend') return s.attendance.filter((d) => { const [y, mo, da] = d.split('-').map(Number); return inRange(new Date(y, mo - 1, da).toISOString(), from, to); }).length;
  if (m.kind === 'train') return s.sessions.filter((x) => x.task === 'training' && inRange(x.at, from, to)).length;
  return s.diary.filter((x) => inRange(x.at, from, to)).length;
}

export const claimKey = (m: Mission, now: Date) => `${m.id}:${periodOf(m.scope, now).key}`;

export type MissionStatus = 'todo' | 'ready' | 'claimed';
export function statusOf(m: Mission, s: MissionState, now: Date): MissionStatus {
  if (s.rewards?.claims?.includes(claimKey(m, now))) return 'claimed';
  return progressOf(m, s, now) >= m.goal ? 'ready' : 'todo';
}
