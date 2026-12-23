import { describe, expect, it } from 'vitest';
import { recalls, script, yesNoOf, type TalkMemory } from './TalkScreen';

describe('캐릭터 대화 (OX · 직접 쓰기)', () => {
  const today = new Date(2026, 11, 23);
  const turns = script(today);

  it('정해 둔 세 가지 대답이 없고, 네/아니요 질문과 직접 쓰는 질문만 있다', () => {
    expect(turns.every((t) => t.kind === 'ox' || t.kind === 'text')).toBe(true);
    expect(turns.some((t) => t.kind === 'ox')).toBe(true);
    expect(turns.some((t) => t.kind === 'text')).toBe(true);
  });

  it('말로 한 대답을 네/아니요로 읽는다', () => {
    expect(yesNoOf('네')).toBe(true);
    expect(yesNoOf('응 먹었어')).toBe(true);
    expect(yesNoOf('아니요')).toBe(false);
    expect(yesNoOf('아직 안 먹었어')).toBe(false);
    expect(yesNoOf('글쎄')).toBeNull();
  });

  it('날짜를 적으면 맞는지 알려 준다', () => {
    const date = turns[1];
    if (date.kind !== 'text') throw new Error('날짜 질문은 직접 쓰기');
    expect(date.r('12월 23일', {})).toContain('맞아요');
    expect(date.r('12월 20일', {})).toContain('오늘은 12월 23일');
    expect(date.r('잘 모르겠어요', {})).toContain('괜찮아요');
  });

  it('내가 적은 약속을 기억했다가 나중에 다시 묻는다', () => {
    const m: TalkMemory = {};
    const [, , hasPlan, writePlan, , recall] = turns;
    if (hasPlan.kind !== 'ox' || writePlan.kind !== 'text' || recall.kind !== 'text') throw new Error('순서');
    hasPlan.r(true, m);
    writePlan.r('내일 10시 병원 가기', m);
    expect(m.plan).toBe('내일 10시 병원 가기');
    expect(recall.r('병원 가는 거', m)).toContain('맞아요');
    expect(recall.r('모르겠어요', m)).toContain('괜찮아요');
  });

  it('약속을 적을 때 잘 모르겠다고 하면 연습용 약속을 쓰고, 마지막에 모르겠다고 하면 맞았다고 하지 않는다', () => {
    const m: TalkMemory = {};
    const [, , hasPlan, writePlan, , recall] = turns;
    if (hasPlan.kind !== 'ox' || writePlan.kind !== 'text' || recall.kind !== 'text') throw new Error('순서');
    hasPlan.r(true, m);
    expect(writePlan.r('잘 모르겠어요', m)).toContain('복지관');
    expect(m.plan).toContain('복지관');
    expect(recall.r('잘 모르겠어요', m)).toContain('괜찮아요');
  });

  it('약속이 없다고 하면 연습용 약속을 기억하게 한다', () => {
    const m: TalkMemory = {};
    const hasPlan = turns[2];
    if (hasPlan.kind !== 'ox') throw new Error('순서');
    expect(hasPlan.r(false, m)).toContain('복지관');
    expect(recalls('3시에 복지관', m.plan!)).toBe(true);
  });
});
