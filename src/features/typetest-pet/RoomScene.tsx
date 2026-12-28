import { useRef, useState, type CSSProperties } from 'react';
import { SHOP, itemImage, type ShopItem } from '@/data/rewards';
import { Button } from '@/design/ui';
import type { AppState, PetKind } from '@/store/state';
import { HANGING_ITEMS, STORAGE_AND_BED_GROUPS, WALL_ITEMS } from './shopSections';
import { PetAppearance } from './PetAppearance';

type Point = { x: number; y: number };
export type RoomPositions = NonNullable<AppState['rewards']['roomPositions']>;
type Arrangement = RoomPositions[string];
type Piece = {
  item: ShopItem;
  arrangement: Arrangement;
  baseWidth: number;
  baseHeight: number;
  grounded: boolean;
  layer: number;
};

const MIN_SCALE = 50;
const MAX_SCALE = 160;
const SCALE_STEP = 10;
const catalogOrder = new Map(SHOP.map((item, index) => [item.id, index]));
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

function layoutItems(items: ShopItem[], positions: RoomPositions, area: [number, number, number, number],
  maxColumns: number, maxWidth: number, layerBand: number, grounded = false): Piece[] {
  if (!items.length) return [];
  const [left, top, areaWidth, areaHeight] = area;
  const columns = Math.min(items.length, maxColumns);
  const rows = Math.ceil(items.length / columns);
  const columnWidth = areaWidth / columns;
  const baseWidth = Math.min(columnWidth, maxWidth);
  const baseHeight = areaHeight / rows;
  return items.map((item, index) => {
    const saved = positions[item.id];
    const scale = (saved?.scale ?? 100) / 100;
    const center = clampPosition(saved ?? {
      x: left + (index % columns + 0.5) * columnWidth,
      y: top + (Math.floor(index / columns) + 0.5) * baseHeight,
    }, baseWidth * scale, baseHeight * scale);
    const order = catalogOrder.get(item.id) ?? 0;
    return {
      item, baseWidth, baseHeight, grounded,
      arrangement: { ...saved, ...center },
      layer: saved?.layer ?? (layerBand * SHOP.length + order),
    };
  });
}

export function RoomScene({ pet, size, label, placed, worn, positions, onArrange }: {
  pet: PetKind;
  size: number;
  label: string;
  placed: ShopItem[];
  worn: ShopItem[];
  positions: RoomPositions;
  onArrange?: (positions: RoomPositions) => void;
}) {
  const room = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; id: string; offset: Point; start: Point; moving: boolean }>();
  const [selected, setSelected] = useState<string>();
  const pieces = [
    ...layoutItems(placed.filter((item) => HANGING_ITEMS.has(item.id)), positions, [9, 0, 82, 23], 5, 26, -6),
    ...layoutItems(placed.filter((item) => WALL_ITEMS.has(item.id)), positions, [51, 17, 44, 33], 3, 32, -5),
    ...layoutItems(placed.filter((item) => item.group === '바닥재'), positions, [24, 58, 52, 40], 2, 52, -4),
    ...layoutItems(placed.filter((item) => STORAGE_AND_BED_GROUPS.has(item.group)), positions, [5, 33, 38, 41], 3, 33, -3, true),
    ...layoutItems(placed.filter((item) => item.group === '의자'), positions, [1, 43, 40, 43], 2, 36, -2, true),
    ...layoutItems(placed.filter((item) => item.group === '책상'), positions, [63, 47, 36, 41], 2, 34, -1, true),
    ...layoutItems(placed.filter((item) => item.group === '소품' && !HANGING_ITEMS.has(item.id) && !WALL_ITEMS.has(item.id)),
      positions, [5, 77, 90, 20], 7, 19, 1, true),
  ].sort((a, b) => a.layer - b.layer);
  const petIndex = pieces.filter(({ layer }) => layer < 0).length;
  const stack = [...pieces.slice(0, petIndex), null, ...pieces.slice(petIndex)];
  const active = pieces.find(({ item }) => item.id === selected);
  const activeIndex = active ? stack.indexOf(active) : -1;
  const scale = active?.arrangement.scale ?? 100;

  function pointerPosition(event: { clientX: number; clientY: number }): Point | undefined {
    const bounds = room.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    return {
      x: (event.clientX - bounds.left) / bounds.width * 100,
      y: (event.clientY - bounds.top) / bounds.height * 100,
    };
  }

  function move(piece: Piece, point: Point) {
    const ratio = (piece.arrangement.scale ?? 100) / 100;
    const center = clampPosition(point, piece.baseWidth * ratio, piece.baseHeight * ratio);
    onArrange?.({ [piece.item.id]: { ...piece.arrangement, ...center } });
  }

  function resize(piece: Piece, nextScale: number) {
    const center = clampPosition(piece.arrangement, piece.baseWidth * nextScale / 100, piece.baseHeight * nextScale / 100);
    onArrange?.({ [piece.item.id]: { ...piece.arrangement, ...center, scale: nextScale } });
  }

  function moveLayer(step: -1 | 1) {
    const nextIndex = activeIndex + step;
    if (!active || nextIndex < 0 || nextIndex >= stack.length) return;

    const reordered = [...stack];
    [reordered[activeIndex], reordered[nextIndex]] = [reordered[nextIndex], active];
    const below = nextIndex > 0 ? reordered[nextIndex - 1]?.layer ?? 0 : -Infinity;
    const above = nextIndex < reordered.length - 1 ? reordered[nextIndex + 1]?.layer ?? 0 : Infinity;
    const layer = below === -Infinity ? above - 1 : above === Infinity ? below + 1 : (below + above) / 2;
    if (below < layer && layer < above) {
      onArrange?.({ [active.item.id]: { ...active.arrangement, layer } });
      return;
    }

    // 숨겼던 아이템을 다시 놓으면 같은 순서 값이 있을 수 있다.
    const pet = reordered.indexOf(null);
    const updated: RoomPositions = {};
    reordered.forEach((piece, index) => {
      if (piece) updated[piece.item.id] = { ...piece.arrangement, layer: index - pet };
    });
    onArrange?.(updated);
  }

  function renderPiece(piece: Piece, index: number) {
    const { item, arrangement: center, baseWidth, baseHeight, grounded, layer } = piece;
    const ratio = (center.scale ?? 100) / 100;
    const style = {
      left: `${center.x}%`, top: `${center.y}%`,
      width: `${baseWidth * ratio}%`, height: `${baseHeight * ratio}%`,
      zIndex: index + (layer < 0 ? 1 : 2),
    };
    const art = <img src={itemImage(item.id)} alt="" draggable={false} className={grounded ? 'tp-room-grounded' : undefined} />;
    if (!onArrange) return <div className="tp-room-piece" key={item.id} style={style}>{art}</div>;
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
          move(piece, { x: point.x + moving.offset.x, y: point.y + moving.offset.y });
        }}
        onLostPointerCapture={() => { drag.current = undefined; }}
        onKeyDown={(event) => {
          const step = direction[event.key];
          if (!step) return;
          event.preventDefault();
          setSelected(item.id);
          move(piece, { x: center.x + step.x, y: center.y + step.y });
        }}>
        {art}
      </button>
    );
  }

  return (
    <>
      <div ref={room} className="tp-room" data-pet={pet} role={onArrange ? 'group' : 'img'} aria-label={label}
        onClick={onArrange && ((event) => {
          const point = pointerPosition(event);
          if (active && point) move(active, point);
        })}
        style={{ '--pet-size': `${size}px` } as CSSProperties}>
        {pieces.map(renderPiece)}
        <div className="tp-room-pet" style={{ zIndex: petIndex + 1 }}>
          <PetAppearance pet={pet} size={size} worn={worn} />
        </div>
      </div>
      {onArrange && pieces.length > 0 && (
        <div className="tp-room-controls">
          <select aria-label="배치할 아이템" value={active?.item.id ?? ''} onChange={(event) => setSelected(event.target.value)}>
            <option value="">배치할 아이템 선택</option>
            {placed.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {active && (
            <div className="tp-room-adjustments" role="group" aria-label={`${active.item.name} 배치 조절`}>
              <div className="tp-room-control-row">
                <Button variant="secondary" disabled={scale <= MIN_SCALE} onClick={() => resize(active, Math.max(MIN_SCALE, scale - SCALE_STEP))}>작게</Button>
                <span className="small" role="status">크기 {scale}%</span>
                <Button variant="secondary" disabled={scale >= MAX_SCALE} onClick={() => resize(active, Math.min(MAX_SCALE, scale + SCALE_STEP))}>크게</Button>
              </div>
              <div className="tp-room-control-row">
                <Button variant="secondary" disabled={activeIndex === 0} onClick={() => moveLayer(-1)}>뒤로 보내기</Button>
                <Button variant="secondary" disabled={activeIndex === stack.length - 1} onClick={() => moveLayer(1)}>앞으로 보내기</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
