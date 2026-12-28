import type { CSSProperties } from 'react';
import { itemImage, type ShopItem } from '@/data/rewards';
import { PetArt } from '@/design/ui';
import type { PetKind } from '@/store/state';
import { HANGING_ITEMS, WALL_ITEMS, WEAR_POSITION } from './shopSections';

const standAloneFurniture = new Set(['책장', '옷장', '침대']);

function roomItems(items: ShopItem[], className: string) {
  if (!items.length) return null;
  return (
    <div className={className}>
      {items.map((item) => <img key={item.id} src={itemImage(item.id)} alt="" />)}
    </div>
  );
}

export function RoomScene({ pet, size, label, placed, worn }: {
  pet: PetKind;
  size: number;
  label: string;
  placed: ShopItem[];
  worn: ShopItem[];
}) {
  const props = placed.filter((item) => item.group === '소품' && !HANGING_ITEMS.has(item.id) && !WALL_ITEMS.has(item.id));
  return (
    <div className="tp-room" data-pet={pet} role="img" aria-label={label}
      style={{ '--pet-size': `${size}px` } as CSSProperties}>
      {roomItems(placed.filter((item) => HANGING_ITEMS.has(item.id)), 'tp-room-hanging')}
      {roomItems(placed.filter((item) => WALL_ITEMS.has(item.id)), 'tp-room-wall')}
      {roomItems(placed.filter((item) => item.group === '바닥재'), 'tp-room-rug')}
      {roomItems(placed.filter((item) => standAloneFurniture.has(item.group)), 'tp-room-furniture tp-room-back')}
      {roomItems(placed.filter((item) => item.group === '의자'), 'tp-room-furniture tp-room-left')}
      {roomItems(placed.filter((item) => item.group === '책상'), 'tp-room-furniture tp-room-right')}
      <div className="tp-room-pet">
        <div className="tp-room-art"><PetArt kind={pet} size={size} /></div>
        {worn.map((item) => (
          <img key={item.id} src={itemImage(item.id)} alt=""
            className="tp-room-wear" data-position={WEAR_POSITION[item.id]} />
        ))}
      </div>
      {roomItems(props, 'tp-room-props')}
    </div>
  );
}
