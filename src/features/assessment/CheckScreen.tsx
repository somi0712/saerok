import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { P } from '@/app/paths';
import { Button, Card, Icon, Screen, Steps, toast } from '@/design/ui';
import { app, createPersisted, uid, useApp, type Assessment, type ModuleId, type PracticeSession } from '@/store/state';
import { getAccount, useAccount } from '@/store/account';
import { clearGuestPreview, finishGuestTest, setGuestAssessment } from '@/store/guestTrial';
import { loginLink } from '@/features/account/routes';
import { MODULES, MODULE_IDS, RECALL_QUESTION, RECALL_WORDS, INITIAL_TEST, pickTest } from './data';
import { T_M, areaScores, totalOf, type Answer } from './scoring';
import { startLevelOf } from '@/data/rules';
import './assessment.css';

// 이 기기에서 이미 본 테스트 문항 — 다음 테스트(2주 뒤 중간 점검 등)는 같은 영역의 새 문항부터 낸다
const seenTest = createPersisted<Record<string, string[]>>('saerok-check-seen-v2', {});

const HINT_DELAY = T_M * 1000; // 11/26 회의: 답변 제한 15초가 지나면 힌트를 볼 수 있다

const shuffle = <T,>(list: T[]) => list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export function saveAssessment(assessment: Assessment, session: PracticeSession) {
  if (!getAccount().userId || !app.get().consent.use) return false;
  app.set((s) => s.assessments.some(({ id }) => id === assessment.id) ? s : ({
    ...s,
    assessments: [...s.assessments, assessment],
    sessions: [...s.sessions, session],
  }));
  return true;
}

function complete(answers: Answer[]) {
  const areas = areaScores(answers);
  const score = totalOf(areas);
  const modules = Object.fromEntries(
    MODULE_IDS.map((m) => {
      const rs = answers.filter((a) => a.m === m);
      return [m, {
        correct: rs.filter((a) => a.correct).length,
        total: rs.length,
        ms: Math.round(rs.reduce((s, a) => s + a.seconds, 0) * 1000),
        hints: rs.filter((a) => a.hint).length,
        score: areas[m],
      }];
    }),
  ) as Assessment['modules'];
  const at = new Date().toISOString();
  const assessment: Assessment = { id: uid(), at, score, level: startLevelOf(score), modules };
  const session: PracticeSession = {
    id: uid(), at, task: 'check',
    correct: answers.filter((a) => a.correct).length, total: answers.length,
    hints: answers.filter((a) => a.hint).length,
    minutes: Math.max(1, Math.round(answers.reduce((t, a) => t + a.seconds, 0) / 60)),
  };
  if (getAccount().userId) {
    if (!saveAssessment(assessment, session)) return false;
    clearGuestPreview();
    return true;
  }
  if (!finishGuestTest(P.checkResult)) return false;
  setGuestAssessment(assessment, session);
  return true;
}

/** 결과를 기록에 남기므로 연습·훈련과 같이 이용 동의 뒤에만 테스트를 연다 (AGENTS.md) */
export function CheckScreen() {
  const consented = useApp((s) => s.consent.use);
  const { userId } = useAccount();
  if (!consented) return <Navigate to={P.consent} state={{ resume: P.check }} replace />;
  return <CheckFlow key={userId ?? "guest"} />;
}

function CheckFlow() {
  const nav = useNavigate();
  const { userId } = useAccount();
  const seenKey = userId ? `account:${userId}` : 'guest';
  const questions = useMemo(() => {
    const ids = app.get().assessments.length
      ? [...INITIAL_TEST.map((q) => q.id), ...(seenTest.get()[seenKey] ?? [])]
      : [];
    return pickTest(ids).map((q) => ({ ...q, options: q.order ?? shuffle([q.a, ...q.o]) }));
  }, [seenKey]);
  const recall = questions.some((q) => q.id === RECALL_QUESTION.id);
  const [phase, setPhase] = useState<'intro' | 'memorize' | 'ask'>('intro');
  const [i, setI] = useState(0);
  const [memoDone, setMemoDone] = useState(false);
  const showMemo = phase === 'ask' && !!questions[i]?.memo && !memoDone;
  const [hintReady, setHintReady] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const answers = useRef<Answer[]>([]);
  const started = useRef(0);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => { if (picked !== null) feedback.current?.scrollIntoView({ block: "nearest" }); }, [picked]);
  useEffect(() => { window.scrollTo(0, 0); }, [i, showMemo]);

  useEffect(() => {
    if (phase !== 'ask' || showMemo) return;
    started.current = performance.now();
    setHintReady(false);
    setHintShown(false);
    setPicked(null);
    const t = setTimeout(() => setHintReady(true), HINT_DELAY);
    return () => clearTimeout(t);
  }, [phase, i, showMemo]);

  if (phase === 'intro') {
    return (
      <Screen title="나의 기억력 찾기" back footer={<Button onClick={() => setPhase(recall ? 'memorize' : 'ask')}>시작할게요</Button>}>
        <span className="demo-badge">데모 · 진단 도구가 아니에요</span>
        <h2 className="title">나의 기억력을 함께 찾아봐요</h2>
        <Card>
          {!userId && <p className="small">이 브라우저에서 로그인 없이 테스트 1회를 완료할 수 있어요. 결과를 저장하려면 로그인해 주세요.</p>}
          <p>다섯 가지 영역에서 짧은 질문 {questions.length}개를 드릴게요. 10분쯤 걸려요.</p>
          <ul className="as-modules">
            {MODULE_IDS.map((m) => <li key={m}><b>{m}</b> {MODULES[m]}</li>)}
          </ul>
          <p className="small">정답보다 편안하게 푸는 게 더 중요해요. 답하면 맞았는지와 해설을 바로 알려 드리고, 15초가 지나면 힌트를 볼 수 있어요. 결과는 다른 사람과 비교하지 않고, 나에게 맞는 연습 단계만 알려 드려요.</p>
        </Card>
      </Screen>
    );
  }

  if (phase === 'memorize') {
    return (
      <Screen title="먼저 기억해 주세요" back footer={<Button onClick={() => setPhase('ask')}>기억했어요</Button>}>
        <h2 className="title">나중에 여쭤볼게요</h2>
        <Card tone="lavender">
          <p>아래 세 가지를 천천히 읽고 기억해 주세요.</p>
          <div className="as-words">{RECALL_WORDS.map((w) => <span key={w.text}><Icon name={w.icon} size={32} />{w.text}</span>)}</div>
          <p className="small">테스트 마지막에 다시 여쭤볼게요.</p>
        </Card>
      </Screen>
    );
  }

  const q = questions[i];
  if (showMemo) {
    return (
      <Screen title={`${q.m} · ${MODULES[q.m]}`} back={P.home} footer={<Button onClick={() => setMemoDone(true)}>기억했어요 · 문제 보기</Button>}>
        <Steps now={i + 1} total={questions.length} />
        <h2 className="title">잘 보고 기억해 주세요</h2>
        <Card tone="lavender"><p className="as-memo">{q.memo}</p></Card>
        <p className="small">문제가 나오면 이 내용은 사라져요.</p>
      </Screen>
    );
  }
  const last = i + 1 >= questions.length;
  // 2차 수정(12/23): 테스트에서도 훈련처럼 맞았는지 바로 보여 주고 정답과 해설을 알려 준다. 점수는 처음 고른 답으로 매긴다.
  const choose = (value: string) => {
    if (picked || answers.current.length > i) return;
    setPicked(value);
    answers.current.push({ m: q.m as ModuleId, correct: value === q.a, seconds: (performance.now() - started.current) / 1000, hint: hintShown });
  };
  const next = () => {
    if (!last) { setMemoDone(false); setI(i + 1); return; }
    toast('마지막까지 함께해 주셔서 고마워요.');
    seenTest.set((s) => ({ ...s, [seenKey]: [...new Set([...(s[seenKey] ?? []), ...questions.map((x) => x.id)])] }));
    nav(complete(answers.current) ? P.checkResult : loginLink(P.check), { replace: true });
  };
  const num = (k: number) => '①②③④⑤'[k] + ' ';
  const iyeyo = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 !== 0 ? '이에요' : '예요'; };

  return (
    <Screen title={`${q.m} · ${MODULES[q.m]}`} back={P.home}>
      <Steps now={i + 1} total={questions.length} />
      <h2 className="title">{q.q}</h2>
      {!picked && <div className="as-timer" key={q.id} aria-hidden="true"><i /></div>}
      {q.compass && (
        <div className="as-compass" role="img" aria-label="가운데 집, 위쪽 나무, 오른쪽 우체통, 아래쪽 자동차, 왼쪽 의자">
          <i /><span><Icon name="tree" size={32} /><small>북</small></span><i />
          <span><Icon name="chair" size={32} /><small>서</small></span>
          <span className="as-center"><Icon name="house" size={32} /></span>
          <span><Icon name="mailbox" size={32} /><small>동</small></span>
          <i /><span><Icon name="car" size={32} /><small>남</small></span><i />
        </div>
      )}
      {q.icon && <div className="as-visual" aria-hidden="true"><Icon name={q.icon} size={72} /></div>}
      {q.img && <img className="as-img" src={q.img} alt="문제 그림: 왼쪽은 기준(조건), 오른쪽은 번호가 붙은 보기예요." loading="eager" />}
      {q.shapes && (
        <div className="as-visual as-shapes" role="img" aria-label="동그라미, 네모, 동그라미, 네모, 빈칸">
          <i className="circle" /><i className="square" /><i className="circle" /><i className="square" /><i className="blank">?</i>
        </div>
      )}
      <div className="stack as-options" role="radiogroup" aria-label="보기">
        {q.options.map((o, k) => {
          const state = !picked ? '' : o === q.a ? ' as-yes' : o === picked ? ' as-no' : '';
          return (
            <button key={o} type="button" role="radio" aria-checked={picked === o} className={`choice${state}`} disabled={!!picked} onClick={() => choose(o)}>
              <strong>{q.img ? num(k) : ''}{o}</strong>
            </button>
          );
        })}
      </div>
      <div ref={feedback} aria-live="polite">
        {picked && (
          <Card tone={picked === q.a ? 'mint' : 'lavender'}>
            <strong>{picked === q.a ? '맞았어요!' : `아쉬워요. 정답은 ‘${q.a}’${iyeyo(q.a)}.`}</strong>
            {q.fb && <p className="small">{q.fb}</p>}
            <Button onClick={next}>{last ? '결과 보기' : '다음 문제'}</Button>
          </Card>
        )}
        {hintReady && !picked && (
          <Card tone="mint">
            <p>조금 더 생각해 볼까요? 힌트도 있어요~</p>
            {hintShown ? <p className="as-hint"><Icon name="bulb" size={20} /> {q.h}</p> : <Button variant="secondary" onClick={() => setHintShown(true)}>힌트 보기</Button>}
          </Card>
        )}
      </div>
    </Screen>
  );
}
