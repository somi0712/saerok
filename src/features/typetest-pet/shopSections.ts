import { itemById, type ShopItem } from '@/data/rewards';

export const SECTIONS = {
  room: ['벽', '바닥', '의자', '책상', '소품'],
  wear: ['상의', '모자', '안경', '가방'],
} as const;
export type ShopSection = (typeof SECTIONS.room)[number] | (typeof SECTIONS.wear)[number];

export const HANGING_ITEMS = new Set(['cloud-mobile', 'star-mobile', 'moon-star-mobile', 'star-garland', 'party-garland', 'bulb-lights']);
export const WALL_ITEMS = new Set(['curtain-window', 'cloud-frame', 'sun-clock', 'sprout-clock']);
export const STORAGE_AND_BED_GROUPS = new Set(['책장', '옷장', '침대']);

export const WEAR_POSITION: Record<string, 'head' | 'eyes' | 'neck' | 'bow' | 'cape' | 'bag'> = {
  'ribbon-band': 'head',
  'ribbon-crown-band': 'head',
  crown: 'head',
  'knit-hat': 'head',
  'straw-hat': 'head',
  'sprout-straw-hat': 'head',
  'round-glasses': 'eyes',
  'acorn-glasses': 'bag',
  goggles: 'eyes',
  'bow-tie': 'bow',
  'pink-scarf': 'neck',
  'yellow-scarf': 'neck',
  'winter-cape': 'cape',
};

export function sectionOf(item: ShopItem): ShopSection {
  if (item.kind === 'wear') {
    if (WEAR_POSITION[item.id] === 'head') return '모자';
    if (WEAR_POSITION[item.id] === 'eyes') return '안경';
    if (WEAR_POSITION[item.id] === 'bag') return '가방';
    return '상의';
  }
  if (HANGING_ITEMS.has(item.id) || WALL_ITEMS.has(item.id)) return '벽';
  if (item.group === '바닥재') return '바닥';
  if (item.group === '의자') return '의자';
  if (item.group === '책상' || STORAGE_AND_BED_GROUPS.has(item.group) || item.id === 'star-lamp') return '책상';
  return '소품';
}

export function equippedBySection(ids: string[]) {
  const equipped: Partial<Record<ShopSection, ShopItem>> = {};
  for (const id of ids) {
    const item = itemById(id);
    if (item) equipped[sectionOf(item)] = item;
  }
  return equipped;
}

export function replaceInSection(ids: string[], item: ShopItem, equip: boolean) {
  const section = sectionOf(item);
  const otherSections = ids.filter((id) => {
    const equipped = itemById(id);
    return !equipped || sectionOf(equipped) !== section;
  });
  return equip ? [...otherSections, item.id] : otherSections;
}
