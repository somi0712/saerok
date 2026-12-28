import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { P } from '@/app/paths';
import { Button, PET_NAMES, Screen, toast } from '@/design/ui';
import { app, useApp, withPoints, type AppState } from '@/store/state';
import { ATTENDANCE, SHOP, TRAINING, itemImage, type ItemKind, type ShopItem } from '@/data/rewards';
import { RoomScene } from './RoomScene';
import { SECTIONS, equippedBySection, replaceInSection, sectionOf, type ShopSection } from './shopSections';

const EMPTY: AppState['rewards'] = { points: 0, owned: [], worn: [], placed: [], log: [] };
type Outfit = Partial<Record<ShopSection, ShopItem>>;

/** 저장된 꾸미기와 상점 미리보기에 같은 장면을 쓴다. */
export function PetRoom({ size = 128, preview }: { size?: number; preview?: Outfit }) {
  const pet = useApp((s) => s.pet.kind) ?? 'mongle';
  const r = useApp((s) => s.rewards) ?? EMPTY;
  const outfit = { ...equippedBySection(r.placed), ...equippedBySection(r.worn), ...preview };
  const items = Object.values(outfit);
  const placed = items.filter((item) => item.kind === 'room');
  const worn = items.filter((item) => item.kind === 'wear');
  const label = [
    `${PET_NAMES[pet]}의 공간`,
    worn.length ? `착용: ${worn.map((x) => x.name).join(', ')}` : '',
    placed.length ? `놓아 둔 물건: ${placed.map((x) => x.name).join(', ')}` : '',
    !items.length ? '아직 꾸미지 않았어요' : '',
  ].filter(Boolean).join('. ');
  return <RoomScene pet={pet} size={size} label={label} placed={placed} worn={worn} />;
}

export function PetShop() {
  const pet = useApp((s) => s.pet.kind);
  const r = useApp((s) => s.rewards) ?? EMPTY;
  const [tab, setTab] = useState<ItemKind>('room');
  const [section, setSection] = useState<ShopSection>(SECTIONS.room[0]);
  const [preview, setPreview] = useState<Outfit>({});
  if (!pet) return <Navigate to={P.petPick} replace />;

  const switchTab = (kind: ItemKind) => {
    setTab(kind);
    setSection(SECTIONS[kind][0]);
  };
  const clearPreview = (item: ShopItem) => {
    setPreview((previous) => {
      const next = { ...previous };
      delete next[sectionOf(item)];
      return next;
    });
  };
  const buy = (item: ShopItem) => {
    if (r.owned.includes(item.id) || r.points < item.price) return;
    const slot = item.kind === 'room' ? 'placed' : 'worn';
    app.set((s) => {
      const cur = s.rewards ?? EMPTY;
      if (cur.owned.includes(item.id) || cur.points < item.price) return s;
      const next = withPoints(s, -item.price, `${item.name} 구매`);
      return {
        ...next,
        rewards: {
          ...next.rewards,
          owned: [...cur.owned, item.id],
          [slot]: replaceInSection(cur[slot], item, true),
        },
      };
    });
    clearPreview(item);
    toast(`${item.name}을(를) 들였어요.`);
  };
  const use = (item: ShopItem) => {
    const slot = item.kind === 'room' ? 'placed' : 'worn';
    app.set((s) => {
      const cur = s.rewards ?? EMPTY;
      if (!cur.owned.includes(item.id)) return s;
      const equipped = equippedBySection(cur[slot])[sectionOf(item)];
      return { ...s, rewards: { ...cur, [slot]: replaceInSection(cur[slot], item, equipped?.id !== item.id) } };
    });
    clearPreview(item);
  };

  const items = SHOP.filter((item) => sectionOf(item) === section);
  const equipped = equippedBySection(tab === 'room' ? r.placed : r.worn)[section];
  const selected = preview[section] ?? equipped;
  return (
    <Screen title="꾸미기" back={P.petCare}>
      <div className="tp-shop-layout">
        <section className="card tp-preview" aria-labelledby="pet-preview-title">
          <div className="tp-preview-header">
            <h2 id="pet-preview-title">미리보기</h2>
            <Button variant="secondary" disabled={Object.keys(preview).length === 0} onClick={() => setPreview({})}>초기화</Button>
            <p className="tp-points">내 포인트 <b>{r.points}p</b></p>
          </div>
          <PetRoom preview={preview} size={164} />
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
              const on = equipped?.id === item.id;
              return (
                <li key={item.id} className="card tp-item">
                  <button type="button" className="tp-item-preview" aria-pressed={selected?.id === item.id}
                    onClick={() => setPreview((previous) => ({ ...previous, [section]: item }))}>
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
