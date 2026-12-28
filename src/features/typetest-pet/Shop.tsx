import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { P } from '@/app/paths';
import { Button, Card, PET_NAMES, PetArt, Screen, toast } from '@/design/ui';
import { app, useApp, withPoints, type AppState } from '@/store/state';
import { ATTENDANCE, SHOP, TRAINING, itemById, itemImage, type ItemKind, type ShopItem } from '@/data/rewards';

// 노션 5주차(12/15) 「즉각적 피드백 & 동기부여」: 포인트로 캐릭터의 공간을 꾸미는 가구·물건과 캐릭터를 꾸미는 아이템을 산다.
// 6주차(12/18) 「UI 수정」: 새 캐릭터 그림과 아이템 그림을 쓴다.

const EMPTY: AppState['rewards'] = { points: 0, owned: [], worn: [], placed: [], log: [] };
const MAX_WORN = 3;

function toggle(list: string[], id: string, max = Infinity) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-max);
}

/** 캐릭터와 꾸민 공간. 착용 아이템은 캐릭터 옆에, 공간 아이템은 방 안에 놓는다. */
export function PetRoom({ size = 128, preview }: { size?: number; preview?: ShopItem }) {
  const pet = useApp((s) => s.pet.kind);
  const r = useApp((s) => s.rewards) ?? EMPTY;
  const placedIds = preview?.kind === 'room' && !r.placed.includes(preview.id)
    ? [...r.placed, preview.id]
    : r.placed;
  const wornIds = preview?.kind === 'wear' && !r.worn.includes(preview.id)
    ? toggle(r.worn, preview.id, MAX_WORN)
    : r.worn;
  const placed = placedIds.map(itemById).filter((x): x is ShopItem => !!x);
  const worn = wornIds.map(itemById).filter((x): x is ShopItem => !!x);
  const label = [
    `${PET_NAMES[pet ?? 'mongle']}의 공간`,
    worn.length ? `착용: ${worn.map((x) => x.name).join(', ')}` : '',
    placed.length ? `놓아 둔 물건: ${placed.map((x) => x.name).join(', ')}` : '',
    !worn.length && !placed.length ? '아직 꾸미지 않았어요' : '',
  ].filter(Boolean).join('. ');
  return (
    <div className="tp-room" role="img" aria-label={label}>
      <div className="tp-room-pet">
        <PetArt kind={pet} size={size} />
        {worn.length > 0 && (
          <div className="tp-room-worn">{worn.map((x) => <img key={x.id} src={itemImage(x.id)} alt="" width={44} height={44} />)}</div>
        )}
      </div>
      {placed.length > 0 && (
        <div className="tp-room-things">{placed.map((x) => <img key={x.id} src={itemImage(x.id)} alt="" width={56} height={56} />)}</div>
      )}
    </div>
  );
}

/** 포인트 상점 · 꾸미기 */
export function PetShop() {
  const pet = useApp((s) => s.pet.kind);
  const r = useApp((s) => s.rewards) ?? EMPTY;
  const [tab, setTab] = useState<ItemKind>('room');
  const [preview, setPreview] = useState<ShopItem>();
  const previewDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (preview) previewDialog.current?.showModal();
  }, [preview]);
  if (!pet) return <Navigate to={P.petPick} replace />;

  const buy = (item: ShopItem) => {
    if (r.owned.includes(item.id) || r.points < item.price) return;
    app.set((s) => {
      const cur = s.rewards ?? EMPTY;
      if (cur.owned.includes(item.id) || cur.points < item.price) return s;
      const next = withPoints(s, -item.price, `${item.name} 구매`);
      const rewards = { ...next.rewards, owned: [...cur.owned, item.id] };
      if (item.kind === 'room') rewards.placed = [...cur.placed, item.id];
      else rewards.worn = toggle(cur.worn, item.id, MAX_WORN);
      return { ...next, rewards };
    });
    toast(`${item.name}을(를) 들였어요.`);
  };
  const use = (item: ShopItem) => {
    app.set((s) => {
      const cur = s.rewards ?? EMPTY;
      return { ...s, rewards: item.kind === 'room' ? { ...cur, placed: toggle(cur.placed, item.id) } : { ...cur, worn: toggle(cur.worn, item.id, MAX_WORN) } };
    });
  };

  const items = SHOP.filter((x) => x.kind === tab);
  const using = tab === 'room' ? r.placed : r.worn;
  return (
    <Screen title="꾸미기" back={P.petCare}>
      <Card tone="pet">
        <PetRoom />
        <p className="tp-points">내 포인트 <b>{r.points}p</b></p>
      </Card>
      <p className="small">
        출석은 {ATTENDANCE.streakFrom}일 이상 연속이면 연속 일수만큼 · 7일 연속 +{ATTENDANCE.week}p · 30일 연속 +{ATTENDANCE.month}p,
        훈련은 다음 단계가 열리면 +{TRAINING.levelUp}p · 지난번보다 빨리 풀면 +{TRAINING.faster}p를 받아요.
      </p>
      <div className="tp-tabs" role="tablist" aria-label="꾸미기 종류">
        <button type="button" role="tab" aria-selected={tab === 'room'} onClick={() => setTab('room')}>공간 꾸미기</button>
        <button type="button" role="tab" aria-selected={tab === 'wear'} onClick={() => setTab('wear')}>캐릭터 꾸미기</button>
      </div>
      {tab === 'wear' && <p className="small">캐릭터 아이템은 한 번에 {MAX_WORN}개까지 쓸 수 있어요.</p>}
      <ul className="tp-shop">
        {items.map((item) => {
          const owned = r.owned.includes(item.id);
          const on = using.includes(item.id);
          return (
            <li key={item.id} className={`card tp-item${on ? ' on' : ''}`}>
              <img src={itemImage(item.id)} alt="" width={72} height={72} loading="lazy" />
              <strong>{item.name}</strong>
              <span className="small">{item.group} · {item.price}p</span>
              <button type="button" className="btn btn-ghost" aria-label={`${item.name} 미리보기`}
                aria-haspopup="dialog" onClick={() => setPreview(item)}>미리보기</button>
              {owned
                ? <Button variant={on ? 'secondary' : 'primary'} onClick={() => use(item)}>{on ? (tab === 'room' ? '치우기' : '벗기') : (tab === 'room' ? '놓기' : '쓰기')}</Button>
                : <Button variant="secondary" disabled={r.points < item.price} onClick={() => buy(item)}>{r.points < item.price ? `${item.price - r.points}p 더 모아요` : `${item.price}p로 들이기`}</Button>}
            </li>
          );
        })}
      </ul>
      <dialog ref={previewDialog} className="tp-preview" aria-labelledby="pet-preview-title"
        onClose={() => setPreview(undefined)}>
        <div className="card">
          <h2 id="pet-preview-title" className="title">{preview?.name} 미리보기</h2>
          {preview && <Card tone="pet" as="div"><PetRoom preview={preview} /></Card>}
          <Button variant="secondary" onClick={() => previewDialog.current?.close()}>닫기</Button>
        </div>
      </dialog>
    </Screen>
  );
}
