import { useRef, useState, type CSSProperties } from 'react';
import { itemImage, type ShopItem } from '@/data/rewards';
import { PetArt } from '@/design/ui';
import type { PetKind } from '@/store/state';
import { HANGING_ITEMS, WALL_ITEMS, WEAR_POSITION } from './shopSections';

type Point = { x: number; y: number };
export type RoomPositions = Record<string, Point>;

const standAloneFurniture = new Set(['책장', '옷장', '침대']);
const direction: Record<string, Point> = {
  ArrowLeft: { x: -3, y: 0 },
  ArrowRight: { x: 3, y: 0 },
  ArrowUp: { x: 0, y: -3 },
  ArrowDown: { x: 0, y: 3 },
};

function clampPosition(point: Point, width: number, height: number): Point {
  return {
    x: Math.max(width / 2, Math.min(100 - width / 2, point.x)),
    y: Math.max(height / 2, Math.min(100 - height / 2, point.y)),
  };
}

export function RoomScene({ pet, size, label, placed, worn, positions, onMove }: {
  pet: PetKind;
  size: number;
  label: string;
  placed: ShopItem[];
  worn: ShopItem[];
  positions: RoomPositions;
  onMove?: (id: string, position: Point) => void;
}) {
  const room = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; id: string; offset: Point; start: Point; moving: boolean }>();
  const [selected, setSelected] = useState<string>();
  const pieces: { item: ShopItem; center: Point; width: number; height: number }[] = [];

  function roomItems(items: ShopItem[], area: [number, number, number, number], maxColumns: number, maxWidth: number, grounded = false) {
    if (!items.length) return null;
    const [left, top, areaWidth, areaHeight] = area;
    const columns = Math.min(items.length, maxColumns);
    const rows = Math.ceil(items.length / columns);
    const columnWidth = areaWidth / columns;
    const width = Math.min(columnWidth, maxWidth);
    const height = areaHeight / rows;
    return items.map((item, index) => {
      const center = clampPosition(positions[item.id] ?? {
        x: left + (index % columns + 0.5) * columnWidth,
        y: top + (Math.floor(index / columns) + 0.5) * height,
      }, width, height);
      const piece = { item, center, width, height };
      pieces.push(piece);
      const style = { left: `${center.x}%`, top: `${center.y}%`, width: `${width}%`, height: `${height}%` };
      const art = <img src={itemImage(item.id)} alt="" draggable={false} className={grounded ? 'tp-room-grounded' : undefined} />;
      if (!onMove) return <div className="tp-room-piece" key={item.id} style={style}>{art}</div>;
      return (
        <button key={item.id} type="button" className="tp-room-piece tp-room-movable" style={style}
          aria-label={`${item.name} 위치`} aria-pressed={selected === item.id}
          onClick={(event) => {
            event.stopPropagation();
            setSelected(item.id);
          }}
          onPointerDown={(event) => {
            const point = pointerPosition(event);
            if (!point || event.button !== 0 || drag.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              pointer: event.pointerId, id: item.id, start: point, moving: false,
              offset: { x: center.x - point.x, y: center.y - point.y },
            };
            setSelected(item.id);
          }}
          onPointerMove={(event) => {
            const moving = drag.current;
            if (!moving || moving.pointer !== event.pointerId || moving.id !== item.id) return;
            const point = pointerPosition(event);
            if (!point || (!moving.moving && Math.hypot(point.x - moving.start.x, point.y - moving.start.y) < 0.75)) return;
            moving.moving = true;
            onMove(item.id, clampPosition({ x: point.x + moving.offset.x, y: point.y + moving.offset.y }, width, height));
          }}
          onLostPointerCapture={() => { drag.current = undefined; }}
          onKeyDown={(event) => {
            const step = direction[event.key];
            if (!step) return;
            event.preventDefault();
            setSelected(item.id);
            onMove(item.id, clampPosition({ x: center.x + step.x, y: center.y + step.y }, width, height));
          }}>
          {art}
        </button>
      );
    });
  }

  function pointerPosition(event: { clientX: number; clientY: number }): Point | undefined {
    const bounds = room.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    return {
      x: (event.clientX - bounds.left) / bounds.width * 100,
      y: (event.clientY - bounds.top) / bounds.height * 100,
    };
  }

  return (
    <div ref={room} className="tp-room" data-pet={pet} role={onMove ? 'group' : 'img'} aria-label={label}
      onClick={onMove && ((event) => {
        const piece = pieces.find(({ item }) => item.id === selected);
        const point = pointerPosition(event);
        if (piece && point) onMove(piece.item.id, clampPosition(point, piece.width, piece.height));
      })}
      style={{ '--pet-size': `${size}px` } as CSSProperties}>
      {roomItems(placed.filter((item) => HANGING_ITEMS.has(item.id)), [9, 0, 82, 23], 5, 26)}
      {roomItems(placed.filter((item) => WALL_ITEMS.has(item.id)), [51, 17, 44, 33], 3, 32)}
      {roomItems(placed.filter((item) => item.group === '바닥재'), [24, 58, 52, 40], 2, 52)}
      {roomItems(placed.filter((item) => standAloneFurniture.has(item.group)), [5, 33, 38, 41], 3, 33, true)}
      {roomItems(placed.filter((item) => item.group === '의자'), [1, 43, 40, 43], 2, 36, true)}
      {roomItems(placed.filter((item) => item.group === '책상'), [63, 47, 36, 41], 2, 34, true)}
      <div className="tp-room-pet">
        <div className="tp-room-art"><PetArt kind={pet} size={size} /></div>
        {worn.map((item) => (
          <img key={item.id} src={itemImage(item.id)} alt=""
            className="tp-room-wear" data-item={item.id} data-position={WEAR_POSITION[item.id]} />
        ))}
      </div>
      {roomItems(placed.filter((item) => item.group === '소품' && !HANGING_ITEMS.has(item.id) && !WALL_ITEMS.has(item.id)),
        [5, 77, 90, 20], 7, 19, true)}
    </div>
  );
}
