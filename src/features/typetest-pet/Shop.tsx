import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { P } from '@/app/paths';
import { Button, PET_NAMES, Screen, toast } from '@/design/ui';
import { app, useApp, withPoints, type AppState } from '@/store/state';
import { ATTENDANCE, SHOP, TRAINING, itemById, itemImage, type ItemKind, type ShopItem } from '@/data/rewards';
import { RoomScene, type RoomPositions } from './RoomScene';
import { SECTIONS, equippedBySection, replaceInSection, sectionOf, type ShopSection } from './shopSections';

const EMPTY: AppState['rewards'] = { points: 0, owned: [], worn: [], placed: [], log: [] };
type WearPreview = Partial<Record<ShopSection, ShopItem | null>>;

function placeItem(rewards: AppState['rewards'], id: string, position?: RoomPositions[string]) {
  return {
    placed: [...rewards.placed, id],
    roomPositions: position ? { ...rewards.roomPositions, [id]: position } : rewards.roomPositions,
  };
}

/** 저장된 꾸미기와 상점 미리보기에 같은 장면을 쓴다. */
export function PetRoom({ size = 128, preview, roomIds, moved, onArrange }: {
  size?: number;
  preview?: WearPreview;
  roomIds?: string[];
  moved?: RoomPositions;
  onArrange?: (id: string, position: RoomPositions[string]) => void;
}) {
  const pet = useApp((s) => s.pet.kind) ?? 'mongle';
  const r = useApp((s) => s.rewards) ?? EMPTY;
  const placed = (roomIds ?? r.placed).map(itemById).filter((item): item is ShopItem => item?.kind === 'room');
  const worn = Object.values({ ...equippedBySection(r.worn), ...preview })
    .filter((item): item is ShopItem => item != null);
  const label = [
    `${PET_NAMES[pet]}의 공간`,
    worn.length ? `착용: ${worn.map((x) => x.name).join(', ')}` : '',
    placed.length ? `놓아 둔 물건: ${placed.map((x) => x.name).join(', ')}` : '',
    !placed.length && !worn.length ? '아직 꾸미지 않았어요' : '',
  ].filter(Boolean).join('. ');
  return <RoomScene pet={pet} size={size} label={label} placed={placed} worn={worn}
    positions={{ ...r.roomPositions, ...moved }} onArrange={onArrange} />;
}

export function PetShop() {
  const pet = useApp((s) => s.pet.kind);
  const r = useApp((s) => s.rewards) ?? EMPTY;
  const [tab, setTab] = useState<ItemKind>('room');
  const [section, setSection] = useState<ShopSection>(SECTIONS.room[0]);
  const [preview, setPreview] = useState<WearPreview>({});
  const [roomPreview, setRoomPreview] = useState<Record<string, boolean>>({});
  const [moved, setMoved] = useState<RoomPositions>({});
  if (!pet) return <Navigate to={P.petPick} replace />;

  const roomIds = [...new Set([...r.placed, ...Object.keys(roomPreview)])]
    .filter((id) => roomPreview[id] !== false);
  const savedMoves = Object.fromEntries(r.placed.filter((id) => roomIds.includes(id) && moved[id])
    .map((id) => [id, moved[id]]));
  const hasSavedMoves = Object.keys(savedMoves).length > 0;

  const resetPreview = () => {
    setPreview({});
    setRoomPreview({});
    setMoved({});
  };
  const savePositions = () => {
    app.set((s) => ({
      ...s,
      rewards: { ...s.rewards, roomPositions: { ...s.rewards.roomPositions, ...savedMoves } },
    }));
    setMoved((previous) => Object.fromEntries(Object.entries(previous).filter(([id]) => !savedMoves[id])));
    toast('배치를 저장했어요.');
  };
  const switchTab = (kind: ItemKind) => {
    setTab(kind);
    setSection(SECTIONS[kind][0]);
  };
  const clearPreview = (item: ShopItem) => {
    if (item.kind === 'room') {
      setRoomPreview(({ [item.id]: _, ...previous }) => previous);
      setMoved(({ [item.id]: _, ...previous }) => previous);
      return;
    }
    setPreview((previous) => {
      const next = { ...previous };
      delete next[sectionOf(item)];
      return next;
    });
  };
  const buy = (item: ShopItem) => {
    if (r.owned.includes(item.id) || r.points < item.price) return;
    app.set((s) => {
      const cur = s.rewards ?? EMPTY;
      if (cur.owned.includes(item.id) || cur.points < item.price) return s;
      const next = withPoints(s, -item.price, `${item.name} 구매`);
      return {
        ...next,
        rewards: {
          ...next.rewards,
          owned: [...cur.owned, item.id],
          ...(item.kind === 'room'
            ? placeItem(cur, item.id, moved[item.id])
            : { worn: replaceInSection(cur.worn, item, true) }),
        },
      };
    });
    clearPreview(item);
    toast(`${item.name}을(를) 들였어요.`);
  };
  const use = (item: ShopItem) => {
    app.set((s) => {
      const cur = s.rewards ?? EMPTY;
      if (!cur.owned.includes(item.id)) return s;
      if (item.kind === 'room') {
        if (cur.placed.includes(item.id)) {
          return { ...s, rewards: { ...cur, placed: cur.placed.filter((id) => id !== item.id) } };
        }
        return { ...s, rewards: { ...cur, ...placeItem(cur, item.id, moved[item.id]) } };
      }
      const equipped = equippedBySection(cur.worn)[sectionOf(item)];
      return { ...s, rewards: { ...cur, worn: replaceInSection(cur.worn, item, equipped?.id !== item.id) } };
    });
    clearPreview(item);
  };

  const items = SHOP.filter((item) => sectionOf(item) === section);
  const equipped = equippedBySection(r.worn)[section];
  const selected = preview[section] === undefined ? equipped : preview[section];
  return (
    <Screen title="꾸미기" back={P.petCare}>
      <div className="tp-shop-layout">
        <section className="card tp-preview" aria-labelledby="pet-preview-title">
          <div className="tp-preview-header">
            <h2 id="pet-preview-title">미리보기</h2>
            <Button variant="secondary" onClick={resetPreview}
              disabled={!Object.keys(preview).length && !Object.keys(roomPreview).length && !Object.keys(moved).length}>초기화</Button>
            <p className="tp-points">내 포인트 <b>{r.points}p</b></p>
          </div>
          <PetRoom preview={preview} roomIds={roomIds} moved={moved} size={164}
            onArrange={tab === 'room' ? (id, position) => setMoved((previous) => ({ ...previous, [id]: position })) : undefined} />
          {tab === 'room' && roomIds.length > 0 && (
            <div className="tp-placement-actions">
              <p className="small">아이템을 끌거나 선택한 뒤 빈 자리를 눌러 옮겨요. 방향키도 쓸 수 있어요.</p>
              <Button variant="secondary" disabled={!hasSavedMoves} onClick={savePositions}>위치 저장</Button>
            </div>
          )}
        </section>
        <div className="tp-shop-content">
          <div className="tp-tabs" role="group" aria-label="꾸미기 종류">
            <button type="button" aria-pressed={tab === 'room'} onClick={() => switchTab('room')}>공간 꾸미기</button>
            <button type="button" aria-pressed={tab === 'wear'} onClick={() => switchTab('wear')}>캐릭터 꾸미기</button>
          </div>
          <div className="tp-sections" role="group" aria-label="아이템 섹션">
            {SECTIONS[tab].map((name) => (
              <button key={name} type="button" className="chip" aria-pressed={section === name}
                onClick={() => setSection(name)}>{name}</button>
            ))}
          </div>
          <ul className="tp-shop" aria-label={`${section} 아이템`}>
            {items.map((item) => {
              const owned = r.owned.includes(item.id);
              const on = item.kind === 'room' ? r.placed.includes(item.id) : equipped?.id === item.id;
              const showing = item.kind === 'room' ? roomIds.includes(item.id) : selected?.id === item.id;
              return (
                <li key={item.id} className="card tp-item">
                  <button type="button" className="tp-item-preview" aria-pressed={showing}
                    onClick={() => {
                      if (item.kind === 'room') {
                        setRoomPreview(({ [item.id]: _, ...previous }) =>
                          on === !showing ? previous : { ...previous, [item.id]: !showing });
                      } else {
                        setPreview(({ [section]: _, ...previous }) => {
                          const next = showing ? null : item;
                          return next?.id === equipped?.id ? previous : { ...previous, [section]: next };
                        });
                      }
                    }}>
                    <img src={itemImage(item.id)} alt="" width={72} height={72} loading="lazy" />
                    <strong>{item.name}</strong>
                    <span className="small">{item.price}p</span>
                  </button>
                  {owned
                    ? <Button variant={on ? 'secondary' : 'primary'} onClick={() => use(item)}>{on ? (tab === 'room' ? '치우기' : '벗기') : (tab === 'room' ? '놓기' : '쓰기')}</Button>
                    : <Button variant="secondary" disabled={r.points < item.price} onClick={() => buy(item)}>{r.points < item.price ? `${item.price - r.points}p 더 모아요` : `${item.price}p로 들이기`}</Button>}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <p className="small">
        출석은 {ATTENDANCE.streakFrom}일 이상 연속이면 연속 일수만큼 · 7일 연속 +{ATTENDANCE.week}p · 30일 연속 +{ATTENDANCE.month}p,
        훈련은 다음 단계가 열리면 +{TRAINING.levelUp}p · 지난번보다 빨리 풀면 +{TRAINING.faster}p를 받아요.
      </p>
    </Screen>
  );
}
