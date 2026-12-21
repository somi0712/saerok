import { describe, expect, it } from 'vitest';
import { avgSecondsOf, bandOf, startLevelOf, trainingLimitOf } from './rules';
import { SHOP, WEAR_PRICE, attendancePoints } from './rewards';

describe('5주차 회의: 레벨 구간', () => {
  it('1–3 입문 · 4–7 중급 · 8–10 고난도', () => {
    expect([1, 3].map((l) => bandOf(l).name)).toEqual(['입문', '입문']);
    expect([4, 7].map((l) => bandOf(l).name)).toEqual(['중급', '중급']);
    expect([8, 10].map((l) => bandOf(l).name)).toEqual(['고난도', '고난도']);
  });
  it('시작 단계는 입문 1–3, 일반 성인 4–6', () => {
    expect(startLevelOf(0)).toBe(1);
    expect(startLevelOf(34)).toBe(1);
    expect(startLevelOf(35)).toBe(2);
    expect(startLevelOf(54)).toBe(2);
    expect(startLevelOf(55)).toBe(3);
    expect(startLevelOf(74)).toBe(4);
    expect(startLevelOf(75)).toBe(5);
    expect(startLevelOf(89)).toBe(7);
    expect(startLevelOf(90)).toBe(8);
    expect(startLevelOf(100)).toBe(10);
  });
});

describe('5주차 회의: 훈련 제한 시간', () => {
  it('평균 응답 시간 + 3초, 10–30초로 보정, 테스트 전에는 15초', () => {
    expect(trainingLimitOf(undefined)).toBe(15);
    expect(trainingLimitOf(9)).toBe(12);
    expect(trainingLimitOf(4)).toBe(10);
    expect(trainingLimitOf(40)).toBe(30);
  });
  it('평균 응답 시간은 전체 응답 시간 ÷ 문항 수', () => {
    expect(avgSecondsOf({ A: { total: 2, ms: 10000 }, B: { total: 2, ms: 6000 } })).toBe(4);
    expect(avgSecondsOf({ A: { total: 0, ms: 0 } })).toBeUndefined();
  });
});

describe('5주차 회의: 포인트', () => {
  it('출석: 2일 이상 연속이면 연속 일수만큼, 7일마다 +10p, 30일마다 +50p', () => {
    expect(attendancePoints(1).points).toBe(0);
    expect(attendancePoints(2).points).toBe(2);
    expect(attendancePoints(7).points).toBe(17);
    expect(attendancePoints(30).points).toBe(80);
  });
  it('캐릭터 아이템은 15p, 아이템 id는 겹치지 않음', () => {
    expect(SHOP.filter((x) => x.kind === 'wear').every((x) => x.price === WEAR_PRICE)).toBe(true);
    expect(new Set(SHOP.map((x) => x.id)).size).toBe(SHOP.length);
  });
});
