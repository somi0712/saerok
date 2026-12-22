import { describe, expect, it } from 'vitest';
import { MISSIONS, claimKey, periodOf, progressOf, statusOf, type MissionState } from './missions';

const mon = new Date(2026, 11, 21, 10); // 2026-12-21 월요일
const wed = new Date(2026, 11, 23, 20);
const at = (d: number, h = 9) => new Date(2026, 11, d, h).toISOString();
const byId = (id: string) => MISSIONS.find((m) => m.id === id)!;
const base: MissionState = { attendance: [], sessions: [], diary: [] };

describe('미션', () => {
  it('일일 미션은 오늘, 주간 미션은 월요일부터 센다', () => {
    expect(periodOf('daily', wed).key).toBe('2026-12-23');
    expect(periodOf('weekly', wed).key).toBe('2026-12-21');
    expect(periodOf('weekly', new Date(2026, 11, 27, 23)).key).toBe('2026-12-21'); // 일요일
  });

  it('맞춤 연습 세트와 일기, 출석 날짜로 진행도를 센다', () => {
    const s: MissionState = {
      attendance: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'],
      sessions: [
        { id: '1', at: at(21), task: 'training', correct: 3, total: 3, hints: 0, minutes: 2 },
        { id: '2', at: at(23), task: 'training', correct: 3, total: 3, hints: 0, minutes: 2 },
        { id: '3', at: at(23), task: 'check', correct: 3, total: 3, hints: 0, minutes: 2 },
      ],
      diary: [{ id: 'd', at: at(23, 21), mood: '', text: '산책' }],
    };
    expect(progressOf(byId('train'), s, wed)).toBe(1);
    expect(progressOf(byId('train3'), s, wed)).toBe(2);
    expect(progressOf(byId('attend5'), s, wed)).toBe(3); // 20일(일요일)은 지난주
    expect(statusOf(byId('diary'), s, wed)).toBe('ready');
    expect(statusOf(byId('train3'), s, wed)).toBe('todo');
  });

  it('받은 보상은 같은 기간에 다시 받을 수 없다', () => {
    const s: MissionState = { ...base, attendance: ['2026-12-21'], rewards: { claims: [claimKey(byId('attend'), mon)] } };
    expect(statusOf(byId('attend'), s, mon)).toBe('claimed');
    expect(statusOf(byId('attend'), { ...s, attendance: [...s.attendance, '2026-12-22'] }, new Date(2026, 11, 22, 9))).toBe('ready');
  });
});
