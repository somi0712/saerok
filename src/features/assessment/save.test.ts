import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app, type Assessment, type PracticeSession } from '@/store/state';
import { saveAssessment } from './CheckScreen';

vi.mock('@/store/account', () => ({
  getAccount: () => ({ userId: 'qa-account' }),
  useAccount: () => ({ userId: 'qa-account' }),
}));

const assessment = { id: 'qa-assessment', at: '2026-12-23', score: 70, level: 4, modules: {} } as Assessment;
const session = { id: 'qa-session', at: '2026-12-23', task: 'check', correct: 10, total: 15, hints: 0, minutes: 5 } as PracticeSession;

describe('평가 기록 저장 동의', () => {
  beforeEach(() => app.reset());
  it('로그인 상태라도 저장 동의가 없으면 평가나 연습을 남기지 않는다', () => {
    expect(saveAssessment(assessment, session)).toBe(false);
    expect(app.get().assessments).toHaveLength(0);
    expect(app.get().sessions).toHaveLength(0);
  });
  it('동의 후 결과를 한 번만 저장한다', () => {
    app.set(s => ({ ...s, consent: { ...s.consent, use: true } }));
    expect(saveAssessment(assessment, session)).toBe(true);
    expect(saveAssessment(assessment, session)).toBe(true);
    expect(app.get().assessments).toEqual([assessment]);
    expect(app.get().sessions).toEqual([session]);
  });
});
