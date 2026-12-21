import { LEVEL_BANDS, START_LEVELS, TEST_LIMIT, TIME_BONUS, TIME_MAX, TIME_MIN } from '@/data/rules';
import { ATTENDANCE, SHOP, TRAINING, itemImage, type ItemKind } from '@/data/rewards';
import { MISSIONS } from '@/data/missions';
import { NOTION_ROWS } from '@/features/training/notionItems';
import { INITIAL_TEST } from '@/features/assessment/data';

// 노션 「주차별 계획 & 회의」 5주차(12/15) 결정을 운영자가 한곳에서 확인한다.
// 사용자 화면과 같은 src/data 의 값을 읽으므로, 값을 바꾸면 두 화면이 함께 바뀐다.

const KIND_LABEL: Record<ItemKind, string> = { room: '공간 꾸미기', wear: '캐릭터 꾸미기' };
const AREA_LABEL = { A: '의미기억', B: '일화기억', C: '작업기억', D: '시공간', E: '언어유창성' } as const;

export function Rules() {
  return (
    <div className="admin-content">
      <div className="admin-heading"><h1>운영 기준</h1></div>
      <p className="admin-muted">5주차(12/15)·6주차(12/18) 회의에서 정한 기준이에요. 사용자 웹이 같은 값을 써요.</p>

      <div className="admin-grid">
        <section className="admin-panel">
          <h2>레벨 구간</h2>
          <div className="admin-table-wrap">
          <table className="admin-table admin-bands-table">
            <thead><tr><th>구간</th><th>단계</th><th>설명</th></tr></thead>
            <tbody>
              {LEVEL_BANDS.map((b) => (
                <tr key={b.id}><td>{b.name}</td><td>{b.from}–{b.to}</td><td className="admin-wrap">{b.desc}</td></tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="admin-muted">나의 기억력 찾기(기초 테스트) 15문항의 평균 점수로 시작 단계를 정해요. 문항 점수는 자립도 70%와 속도 30%로 계산해요.</p>
          <ul className="admin-muted">
            {START_LEVELS.map((b) => <li key={b.min}>{b.min}점 이상: {b.from === b.to ? `${b.from}단계` : `${b.from}–${b.to}단계`}</li>)}
          </ul>
        </section>

        <section className="admin-panel">
          <h2>제한 시간</h2>
          <ul className="admin-rules">
            <li>나의 기억력 찾기: 문항마다 {TEST_LIMIT}초 고정</li>
            <li>훈련: 기초 테스트 평균 응답 시간 + {TIME_BONUS}초, {TIME_MIN}–{TIME_MAX}초 안으로 보정</li>
            <li>제한 시간이 지나면 힌트를 볼 수 있고, 같은 레벨을 다시 풀어요</li>
            <li>남은 시간은 줄어드는 게이지로 보여 줘요</li>
          </ul>
          <h2>사용자 화면 표현</h2>
          <ul className="admin-rules">
            <li>원점수(100점 만점)는 내부 계산과 이 관리자 화면에만 써요. 사용자에게는 단계와 구간만 보여요</li>
            <li>다른 사용자나 평균, 지난 결과와 점수로 비교하지 않아요</li>
            <li>‘취약 영역’ 대신 ‘집중해서 키울 영역’이라고 불러요</li>
            <li>기억력 테스트 → 나의 기억력 찾기, 맞춤 훈련 → 맞춤 연습하기</li>
          </ul>
        </section>

        <section className="admin-panel">
          <h2>포인트</h2>
          <ul className="admin-rules">
            <li>출석: {ATTENDANCE.streakFrom}일 이상 연속이면 연속 일수만큼</li>
            <li>출석: 7일 연속마다 +{ATTENDANCE.week}p, 30일 연속마다 +{ATTENDANCE.month}p</li>
            <li>훈련: 다음 단계가 열리면 +{TRAINING.levelUp}p</li>
            <li>훈련: 같은 영역·단계를 지난번보다 빨리 풀면 +{TRAINING.faster}p</li>
          </ul>
          <p className="admin-muted">포인트와 꾸미기는 사용자 기기의 계정에만 저장해서 서버로 보내지 않아요.</p>
        </section>

        <section className="admin-panel">
          <h2>미션 · {MISSIONS.length}개</h2>
          <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>주기</th><th>미션</th><th>목표</th><th>보상</th></tr></thead>
            <tbody>
              {MISSIONS.map((m) => (
                <tr key={m.id}><td>{m.scope === 'daily' ? '매일' : '매주(월요일 시작)'}</td><td className="admin-wrap">{m.title}</td><td>{m.goal}번</td><td>+{m.reward}p</td></tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="admin-muted">미션을 마치면 사용자가 미션 화면에서 보상을 받아요. 같은 기간에는 한 번만 받아요. 노션에 미션 목록이 없어 기본값으로 정했어요.</p>
        </section>

        <section className="admin-panel">
          <h2>문항</h2>
          <ul className="admin-rules">
            <li>나의 기억력 찾기 처음 1회: 6주차 초기 테스트 설계 {INITIAL_TEST.length}문항 (영역마다 3문항)</li>
            <li>훈련: 6주차 문항 샘플 {NOTION_ROWS.length.toLocaleString()}문항을 먼저 내고, 다 풀면 문항 틀로 만든 문항을 내요</li>
            {(Object.keys(AREA_LABEL) as (keyof typeof AREA_LABEL)[]).map((a) => (
              <li key={a}>{AREA_LABEL[a]}: {NOTION_ROWS.filter((r) => r[0] === a).length}문항</li>
            ))}
          </ul>
          <p className="admin-muted">직접 쓰는 서술형과 그림이 있어야 풀 수 있는 시공간 문항은 아직 넣지 않았어요.</p>
        </section>
      </div>

      {(['room', 'wear'] as ItemKind[]).map((kind) => {
        const items = SHOP.filter((x) => x.kind === kind);
        return (
          <section key={kind} className="admin-panel">
            <h2>{KIND_LABEL[kind]} 아이템 · {items.length}개</h2>
            <ul className="admin-items">
              {items.map((x) => (
                <li key={x.id}>
                  <img src={itemImage(x.id)} alt="" width={48} height={48} loading="lazy" />
                  <span>{x.name}</span>
                  <small className="admin-muted">{x.group} · {x.price}p</small>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
