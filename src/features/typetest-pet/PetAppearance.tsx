import { itemImage, type ShopItem } from '@/data/rewards';
import { PetArt } from '@/design/ui';
import type { PetKind } from '@/store/state';
import { WEAR_POSITION } from './shopSections';

// 눈 사이 간격과 눈의 중심을 기준으로 착용 그림과 기본 펫 그림을 맞춘다.
type Eyes = { x: number; y: number; gap: number };
type OutfitArt = Eyes & { width: number };

const BAG = 'acorn-glasses';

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

// 착용 원본에서 가방과 끈만 드러내는 경계. 상의 위에도 같은 가방을 걸 수 있다.
const bagMasks: Record<PetKind, { width: number; height: number; outline: [number, number][] }> = {
  mongle: {
    width: 216, height: 146,
    outline: [
      [39, 56], [42, 56], [45, 63], [51, 70], [62, 79], [77, 88], [96, 98], [110, 102], [124, 107],
      [130, 99], [136, 95], [135, 91], [137, 87], [140, 87], [141, 91], [140, 94], [149, 93],
      [157, 96], [163, 101], [163, 109], [164, 121], [161, 129], [154, 136], [140, 134], [131, 129],
      [127, 121], [123, 117], [123, 112], [110, 110], [92, 104], [74, 96], [60, 86], [48, 76], [40, 66], [38, 62],
    ],
  },
  saebom: {
    width: 175, height: 161,
    outline: [
      [50, 89], [53, 89], [57, 97], [64, 104], [75, 112], [87, 119], [96, 122],
      [99, 118], [104, 114], [104, 108], [108, 106], [110, 110], [109, 113], [115, 112],
      [122, 115], [126, 121], [126, 135], [124, 141], [118, 147], [109, 145], [104, 142], [100, 136],
      [98, 131], [95, 128], [95, 125], [86, 123], [73, 116], [61, 107], [55, 101], [51, 96],
    ],
  },
  banjjak: {
    width: 175, height: 151,
    outline: [
      [34, 88], [42, 94], [52, 100], [63, 106], [76, 111], [90, 115], [105, 118],
      [109, 111], [114, 108], [114, 104], [116, 101], [119, 101], [120, 106], [124, 106],
      [124, 100], [126, 99], [129, 101], [131, 107], [136, 110], [139, 114], [138, 124], [139, 134],
      [136, 140], [131, 144], [121, 144], [113, 140], [108, 136], [105, 130], [104, 125], [103, 123],
      [89, 120], [75, 116], [61, 111], [49, 105], [39, 98], [34, 93],
    ],
  },
};

function outfitStyle(pet: PetKind, art: OutfitArt) {
  const base = baseEyes[pet];
  const scale = base.gap / art.gap;
  const percent = (value: number) => `${value / base.square * 100}%`;
  return {
    width: percent(art.width * scale),
    left: percent(base.x - art.x * scale),
    top: percent(base.y - art.y * scale),
  };
}

export function PetAppearance({ pet, size, worn }: { pet: PetKind; size: number; worn: ShopItem[] }) {
  const wornArt = outfits[pet];
  const outfit = worn.find(({ id }) => wornArt[id] && id !== BAG)
    ?? worn.find(({ id }) => wornArt[id]);
  const art = outfit && wornArt[outfit.id];
  const showBagOverlay = outfit?.id !== BAG && worn.some(({ id }) => id === BAG);
  const bagArt = wornArt[BAG];
  const { width, height, outline } = bagMasks[pet];
  return (
    <>
      <div className="tp-room-art">
        {outfit && art
          ? <img className="tp-room-outfit" src={`/pets/outfits/${pet}/${outfit.id}.png`} alt=""
            data-item={outfit.id} style={outfitStyle(pet, art)} />
          : <PetArt kind={pet} size={size} />}
        {showBagOverlay && bagArt && (
          <img className="tp-room-outfit" src={`/pets/outfits/${pet}/${BAG}.png`} alt=""
            data-item={BAG} data-position="bag" style={{
              ...outfitStyle(pet, bagArt),
              clipPath: `polygon(${outline.map(([x, y]) => `${x / width * 100}% ${y / height * 100}%`).join(', ')})`,
            }} />
        )}
      </div>
      {worn.filter(({ id }) => id !== outfit?.id && id !== BAG).map((item) => (
        <img key={item.id} src={itemImage(item.id)} alt=""
          className="tp-room-wear" data-item={item.id} data-position={WEAR_POSITION[item.id]} />
      ))}
    </>
  );
}
