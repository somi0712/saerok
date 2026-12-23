import { P } from '@/app/paths';
import { Button, Card, Screen, toast } from '@/design/ui';
import { app, useApp } from '@/store/state';
import { getGuestAssessment } from '@/store/guestTrial';
import { Radar } from '@/features/assessment/Radar';
import { areaLevelsOf, weakOf } from '@/features/assessment/LevelScreens';
import { bandOf } from '@/data/rules';
import { MODULES, MODULE_IDS } from '@/features/assessment/data';
import { courseOf } from '@/features/assessment/scoring';
import { MIN_SETS, nextWeekLevel, weekStats } from './logic';
import './analysis.css';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const TWO_WEEKS = 14 * 86_400_000;

/** 분석 — 5개 영역 단계 · 추천 레벨, 이번 주 달성률·정답률, 다음 주 추천 레벨.
 *  5주차(12/15): 원점수는 내부 계산에만 쓰고 화면에는 단계만 보여 준다. 지난 결과나 다른 사람과 점수로 비교하지 않는다. */
export default function Analysis() {
  const assessments = useApp((s) => s.assessments);
  const sessions = useApp((s) => s.sessions);
  const training = useApp((s) => s.training);
  // 게스트는 결과를 저장하지 않으므로 홈과 같이 이번 방문의 결과를 보여 준다
  const last = assessments.at(-1) ?? getGuestAssessment()?.assessment;
  const level = training?.level ?? last?.level ?? 1;
  const week = weekStats(sessions);
  const goal = courseOf(level).perWeek;
  const next = nextWeekLevel(level, week.sets, week.accuracy);

  const accept = () => {
    app.set((s) => ({ ...s, training: { ...(s.training ?? { accepted: true }), level: next.level, at: new Date().toISOString() } }));
    toast(`다음 주는 ${next.level}단계로 연습해요.`);
  };

  return (
    <Screen title="분석" tabs>
      {last ? (
        <Card>
          <span className="eyebrow">나의 기억력 찾기 · {new Date(last.at).toLocaleDateString('ko-KR')}</span>
          <div className="an-top">
            <Radar levels={areaLevelsOf(last)} />
            <dl className="an-nums">
              <div><dt>추천 시작 레벨</dt><dd>{last.level}<small>단계</small></dd></div>
              <div><dt>난이도 구간</dt><dd>{bandOf(last.level).name}</dd></div>
            </dl>
          </div>
          <ul className="an-areas">
            {MODULE_IDS.map((m) => <li key={m}><span>{MODULES[m]}</span><b>{areaLevelsOf(last)[m]}단계</b></li>)}
          </ul>
          <p className="small">집중해서 키울 영역: {weakOf(last).map((m) => MODULES[m]).join(' · ')}. 단계는 연습을 고르는 데만 써요.</p>
          {Date.now() - Date.parse(last.at) > TWO_WEEKS && (
            <Button variant="secondary" to={P.check}>2주가 지났어요 · 중간 점검하기</Button>
          )}
        </Card>
      ) : (
        <Card tone="lavender">
          <h2 className="title">나의 기억력 찾기를 하면 5개 영역의 단계를 보여 드려요.</h2>
          <Button to={P.check}>나의 기억력 찾기 시작하기</Button>
        </Card>
      )}

      <Card>
        <span className="eyebrow">이번 주 훈련</span>
        <div className="an-week">
          <div><b>{week.days} / {goal}일</b><span>달성률 {pct(Math.min(1, week.days / goal))}</span></div>
          <div><b>{week.sets}세트</b><span>정답률 {week.sets ? pct(week.accuracy) : '–'}</span></div>
        </div>
        <div className="an-bar" aria-hidden="true"><i style={{ width: pct(Math.min(1, week.days / goal)) }} /></div>
        <p className="small">지금 {level}단계({bandOf(level).name}) · 권장 {courseOf(level).freq}</p>
      </Card>

      <Card tone="mint">
        <span className="eyebrow">다음 주 추천 레벨</span>
        {week.sets < MIN_SETS ? (
          <p>이번 주 훈련을 {MIN_SETS}세트 이상 하면 다음 주 단계를 제안해 드려요. (지금 {week.sets}세트)</p>
        ) : (
          <>
            <p className="title">{next.level}단계</p>
            <p>{next.change > 0 ? '정답률이 높아요. 한 단계 올려 볼까요?' : next.change < 0 ? '한 단계 편하게 다지며 이어가요.' : '지금 단계가 잘 맞아요. 그대로 이어가요.'}</p>
            {next.change !== 0 && <Button onClick={accept}>{next.level}단계로 바꾸기</Button>}
          </>
        )}
        <p className="small">정답률 85% 이상이면 한 단계 위, 50% 아래면 한 단계 아래를 제안해요. 바꾸는 건 언제나 본인이 정해요.</p>
      </Card>

      <Button to={P.training}>훈련하기</Button>
    </Screen>
  );
}
