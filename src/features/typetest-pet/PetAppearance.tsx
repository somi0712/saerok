import { itemImage, type ShopItem } from '@/data/rewards';
import { PetArt } from '@/design/ui';
import type { PetKind } from '@/store/state';
import { WEAR_POSITION } from './shopSections';

// 눈 사이 간격과 눈의 중심을 기준으로 착용 그림과 기본 펫 그림을 맞춘다.
type Eyes = { x: number; y: number; gap: number };
type OutfitArt = Eyes & { width: number };

const baseEyes: Record<PetKind, Eyes & { square: number }> = {
  mongle: { x: 114, y: 108, gap: 59, square: 226 },
  saebom: { x: 110, y: 129, gap: 44, square: 217 },
  banjjak: { x: 115, y: 95, gap: 55, square: 225 },
};

const outfits: Record<PetKind, Partial<Record<string, OutfitArt>>> = {
  mongle: {
    'pink-scarf': { x: 101.5, y: 68, gap: 41, width: 207 },
    'yellow-scarf': { x: 100, y: 68, gap: 42, width: 209 },
    'winter-cape': { x: 102, y: 61, gap: 42, width: 201 },
    'acorn-glasses': { x: 100, y: 67, gap: 42, width: 216 },
  },
  saebom: {
    'pink-scarf': { x: 95, y: 79, gap: 24, width: 187 },
    'yellow-scarf': { x: 92, y: 84, gap: 24, width: 188 },
    'winter-cape': { x: 80, y: 70, gap: 24, width: 171 },
    'acorn-glasses': { x: 80, y: 81, gap: 24, width: 175 },
  },
  banjjak: {
    'pink-scarf': { x: 84.5, y: 69, gap: 39, width: 171 },
    'yellow-scarf': { x: 80.5, y: 75, gap: 39, width: 174 },
    'winter-cape': { x: 91.5, y: 68, gap: 39, width: 188 },
    'acorn-glasses': { x: 84, y: 79, gap: 38, width: 175 },
  },
};

export function PetAppearance({ pet, size, worn }: { pet: PetKind; size: number; worn: ShopItem[] }) {
  const wornArt = outfits[pet];
  const outfit = worn.find(({ id }) => wornArt[id] && id !== 'acorn-glasses')
    ?? worn.find(({ id }) => wornArt[id]);
  const art = outfit && wornArt[outfit.id];
  const base = baseEyes[pet];
  const scale = art ? base.gap / art.gap : 1;
  const percent = (value: number) => `${value / base.square * 100}%`;
  return (
    <>
      <div className="tp-room-art">
        {outfit && art
          ? <img className="tp-room-outfit" src={`/pets/outfits/${pet}/${outfit.id}.png`} alt=""
            data-item={outfit.id} style={{
              width: percent(art.width * scale),
              left: percent(base.x - art.x * scale),
              top: percent(base.y - art.y * scale),
            }} />
          : <PetArt kind={pet} size={size} />}
      </div>
      {worn.filter(({ id }) => id !== outfit?.id).map((item) => (
        <img key={item.id} src={itemImage(item.id)} alt=""
          className="tp-room-wear" data-item={item.id} data-position={WEAR_POSITION[item.id]} />
      ))}
    </>
  );
}
