// 노션 「주차별 계획 & 회의」 5주차(12/15) 「즉각적 피드백 & 동기부여」: 출석·훈련·레벨업으로 포인트를 받고,
// 포인트로 캐릭터와 캐릭터의 공간을 꾸민다. 6주차(12/18) 「UI 수정」의 아이템 그림을 쓴다 (public/items).

/** 출석 체크 포인트: 2일 이상 연속이면 연속 일수만큼, 7일마다 +10p, 30일마다 +50p */
export const ATTENDANCE = { streakFrom: 2, week: 10, month: 50 } as const;
/** 훈련 포인트: 레벨이 오르면 +10p, 같은 영역·단계에서 지난번보다 빨리 풀면 +3p */
export const TRAINING = { levelUp: 10, faster: 3 } as const;

export function attendancePoints(streak: number): { points: number; parts: string[] } {
  const parts: string[] = [];
  let points = 0;
  if (streak >= ATTENDANCE.streakFrom) { points += streak; parts.push(`${streak}일 연속 +${streak}p`); }
  if (streak > 0 && streak % 7 === 0) { points += ATTENDANCE.week; parts.push(`일주일 연속 +${ATTENDANCE.week}p`); }
  if (streak > 0 && streak % 30 === 0) { points += ATTENDANCE.month; parts.push(`한 달 연속 +${ATTENDANCE.month}p`); }
  return { points, parts };
}

export type ItemKind = 'room' | 'wear';
export interface ShopItem { id: string; name: string; kind: ItemKind; price: number; group: string }

/** 캐릭터 꾸미기: 하나에 15p */
export const WEAR_PRICE = 15;

const room = (id: string, name: string, group: string, price: number): ShopItem => ({ id, name, kind: 'room', price, group });
const wear = (id: string, name: string): ShopItem => ({ id, name, kind: 'wear', price: WEAR_PRICE, group: '캐릭터' });

/** 회의에서 정한 값: 의자·책상·책장·침대·옷장 5p, 커튼 7p, 창문 10p, 바닥재·벽지 12p, 후우링·인형·꽃병·뜨개실 같은 소품 3p */
export const SHOP: ShopItem[] = [
  room('cloud-sofa', '구름 소파', '의자', 5),
  room('fluffy-sofa', '푹신푹신 소파', '의자', 5),
  room('purple-armchair', '보라 1인 소파', '의자', 5),
  room('sprout-table', '새싹 탁자', '책상', 5),
  room('dining-table', '식탁', '책상', 5),
  room('bookcase', '책장', '책장', 5),
  room('sprout-shelf', '새싹 책선반', '책장', 5),
  room('plant-shelf', '화분 선반', '책장', 5),
  room('acorn-cabinet', '도토리 탁장', '옷장', 5),
  room('star-bed', '별빛 침대', '침대', 5),
  room('curtain-window', '커튼 달린 창문', '창문', 10),
  room('cloud-carpet', '구름 카펫', '바닥재', 12),
  room('sprout-pot', '새싹 화분', '소품', 3),
  room('clover', '네잎클로버', '소품', 3),
  room('cloud-mobile', '구름 모빌', '소품', 3),
  room('star-mobile', '별 모빌', '소품', 3),
  room('moon-star-mobile', '별달 모빌', '소품', 3),
  room('star-garland', '별 가랜드', '소품', 3),
  room('party-garland', '축제 가랜드', '소품', 3),
  room('bulb-lights', '전구 조명', '소품', 3),
  room('star-lamp', '별 무드등', '소품', 3),
  room('star-ornament', '별 장식품', '소품', 3),
  room('star-mirror', '별모양 거울', '소품', 3),
  room('cloud-frame', '구름 액자', '소품', 3),
  room('sun-clock', '해모양 벽시계', '소품', 3),
  room('sprout-clock', '새싹 시계', '소품', 3),
  room('radio', '라디오', '소품', 3),
  room('book-stack', '쌓인 책', '소품', 3),
  room('paper-plane', '종이비행기', '소품', 3),
  room('watering-can', '물뿌리개', '소품', 3),
  room('shovel', '삽', '소품', 3),
  room('sprout-tonic', '새싹 영양제', '소품', 3),
  room('milk', '우유', '소품', 3),
  room('cocoa', '코코아', '소품', 3),
  room('pudding', '푸딩', '소품', 3),
  wear('ribbon-band', '리본 머리띠'),
  wear('ribbon-crown-band', '리본왕관 머리띠'),
  wear('crown', '왕관'),
  wear('knit-hat', '털모자'),
  wear('straw-hat', '밀짚모자'),
  wear('sprout-straw-hat', '새싹 밀짚모자'),
  wear('round-glasses', '동글안경'),
  wear('acorn-glasses', '도토리 안경'),
  wear('goggles', '고글'),
  wear('bow-tie', '나비넥타이'),
  wear('pink-scarf', '핑크 목도리'),
  wear('yellow-scarf', '노랑하늘 목도리'),
  wear('winter-cape', '겨울 망토'),
];

export const itemById = (id: string) => SHOP.find((x) => x.id === id);
export const itemImage = (id: string) => `/items/${id}.png`;
