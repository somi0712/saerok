import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { P } from '@/app/paths';
import { Button, Icon, PET_NAMES, PetArt, Screen } from '@/design/ui';
import { app, useApp } from '@/store/state';
import './assessment.css';

// 노션 2주차 「음성 대화 UX 시나리오」: 평가자가 아닌 다정한 동반자, 1.2배 느린 말, 5~7초 넉넉한 대기,
// 부정적 피드백 금지, 한 번에 질문 하나, 작은 대답에도 즉각 칭찬. 점수는 보여 주지 않는다.
const IDLE_MS = 7000;
const IDLE_TEXT = '천천히 생각하셔도 돼요. 편하게 떠오르는 대로 말씀해 주세요.';
const END_TEXT = '오늘 이야기 나눠 주셔서 고마워요. 편안한 하루 보내세요.';

// 2차 수정(12/23): 정해 둔 세 가지 대답 중에서 고르게 하면 내 상황과 맞지 않을 때가 있어,
// 네/아니요(OX)로 답할 수 있는 질문과 내 말로 직접 쓰는 질문으로만 대화한다.
export interface TalkMemory { plan?: string }
export type Turn =
  | { kind: 'ox'; q: (m: TalkMemory) => string; r: (yes: boolean, m: TalkMemory) => string }
  | { kind: 'text'; q: (m: TalkMemory) => string; placeholder: string; r: (text: string, m: TalkMemory) => string };
interface Msg { who: 'ai' | 'me'; text: string }

const DONT_KNOW = /모르|몰라|기억\s*안|생각\s*안/;
/** 말로 한 대답을 네/아니요로 읽는다. 알 수 없으면 null */
export function yesNoOf(said: string): boolean | null {
  const t = said.replace(/\s/g, '');
  if (/아니|안했|안먹|못했|못먹|없어|없습|싫/.test(t)) return false;
  if (/^(네|넵|예|응|어|그래|맞아|했|먹었|있어|있습|좋아)/.test(t) || /(했어|했어요|먹었어|먹었어요|있어|있어요)$/.test(t)) return true;
  return null;
}
/** 두 글자 이상 낱말이 하나라도 겹치면 떠올린 것으로 본다 */
export const recalls = (said: string, target: string) => {
  const words = (x: string) => x.replace(/[.,!?~]/g, ' ').split(/\s+/).map((w) => w.replace(/(에서|에게|으로|를|을|이|가|은|는|에|와|과|랑|하고|만나기|만나러|만나)$/, '')).filter((w) => w.length >= 2);
  const t = words(target);
  return words(said).some((w) => t.some((x) => x.includes(w) || w.includes(x)));
};

export function script(today = new Date()): Turn[] {
  const t = `${today.getMonth() + 1}월 ${today.getDate()}일`;
  const PRACTICE_PLAN = '오후 3시에 복지관에서 친구 만나기';
  return [
    { kind: 'ox', q: () => '안녕하세요. 오늘 아침 식사는 하셨어요?',
      r: (yes) => yes ? '잘 챙겨 드셨군요. 든든하시겠어요.' : '그러셨군요. 이따가 따뜻한 걸로 꼭 챙겨 드세요.' },
    { kind: 'text', q: () => '오늘이 몇 월 며칠인지 적어 주시겠어요?', placeholder: '예: 12월 23일',
      r: (text) => {
        const m = text.match(/(\d{1,2})\s*월\D*(\d{1,2})/) ?? text.match(/(\d{1,2})\s*[./-]\s*(\d{1,2})/);
        if (m && Number(m[1]) === today.getMonth() + 1 && Number(m[2]) === today.getDate()) return `맞아요. 오늘은 ${t}이에요. 날짜를 또렷하게 기억하시네요.`;
        if (DONT_KNOW.test(text) || !m) return `괜찮아요. 오늘은 ${t}이에요. 저도 가끔 날짜를 깜빡해요.`;
        return `요즘 날이 비슷해서 헷갈릴 수 있죠. 오늘은 ${t}이에요. 괜찮아요.`;
      } },
    { kind: 'ox', q: () => '오늘이나 내일, 약속이나 해야 할 일이 있으세요?',
      r: (yes, m) => {
        if (yes) return '좋아요. 그 일을 다음 질문에서 짧게 적어 주세요.';
        m.plan = PRACTICE_PLAN;
        return `편히 쉬는 날도 좋죠. 연습 삼아 하나만 기억해 주세요. ${PRACTICE_PLAN}예요.`;
      } },
    { kind: 'text', q: (m) => m.plan ? `방금 기억해 달라고 한 약속을 한 번 소리 내어 읽고 적어 주세요.` : '어떤 약속이나 할 일인지, 언제·어디서인지 짧게 적어 주세요.',
      placeholder: '예: 오후 3시 복지관에서 친구 만나기',
      r: (text, m) => {
        if (!m.plan && (DONT_KNOW.test(text) || !text.trim())) {
          m.plan = PRACTICE_PLAN;
          return `괜찮아요. 그럼 연습 삼아 하나만 기억해 주세요. ${PRACTICE_PLAN}예요. 조금 뒤에 다시 여쭤볼게요.`;
        }
        if (!m.plan) m.plan = text.trim();
        return `‘${m.plan}’, 잘 기억해 둘게요. 조금 뒤에 다시 여쭤볼게요.`;
      } },
    { kind: 'text', q: () => '요즘 드시고 싶은 음식이나 제철 과일을 두 가지만 적어 주세요.', placeholder: '예: 귤, 군고구마',
      r: (text) => DONT_KNOW.test(text) || !text.trim() ? '괜찮아요. 요즘은 귤이랑 군고구마가 참 맛있어요.' : `${text.trim()}, 생각만 해도 맛있겠어요. 잘 떠올리셨어요.` },
    { kind: 'text', q: () => '아까 말씀하신 약속을 다시 떠올려 적어 주시겠어요?', placeholder: '떠오르는 만큼 적어 주세요',
      r: (text, m) => {
        const plan = m.plan ?? PRACTICE_PLAN;
        if (!DONT_KNOW.test(text) && recalls(text, plan)) return `맞아요. ‘${plan}’였어요. 정말 꼼꼼하게 기억하셨어요.`;
        return `괜찮아요. ‘${plan}’였어요. 천천히 떠올려 주셔서 고마워요.`;
      } },
  ];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SR: any = typeof window !== 'undefined' && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
const tts = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

/** 받침이 있으면 a, 없으면 b (몽글과 / 새봄과 / 반짝과, 몽글이 / …) */
export const josa = (word: string, a: string, b: string) => {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c <= 11171 && c % 28 !== 0 ? a : b);
};

export function TalkScreen() {
  const turns = useMemo(() => script(), []);
  const kind = useApp((s) => s.pet.kind) ?? 'mongle';
  const name = useApp((s) => s.pet.name) || PET_NAMES[kind];
  const soundOn = useApp((s) => s.settings.soundOn) && !!tts;
  const rate = useApp((s) => s.settings.voiceRate) || 0.85;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [idx, setIdx] = useState(0);
  const [busy, setBusy] = useState(true);
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [draft, setDraft] = useState('');
  const memory = useRef<TalkMemory>({});
  const lastAi = useRef('');
  const finishSpeech = useRef<(() => void) | undefined>();
  const recognition = useRef<{ abort: () => void }>();
  const idle = useRef<ReturnType<typeof setTimeout>>();
  const idleShown = useRef(false);
  const editing = useRef(false); // 지금 질문에 직접 입력을 시작했으면 더 기다림 안내를 하지 않는다
  const typingId = useRef(0); // 가장 최근에 "말하는 중…"을 켠 대사 번호
  const question = useRef(0); // 지금 기다리는 질문 번호: 대답하면 바뀌어 이전 질문의 대기 타이머가 시작되지 않는다
  const run = useRef(0); // 대화 회차: 다시 시작하거나 화면을 떠나면 이전 회차의 남은 대사를 버린다
  const logEnd = useRef<HTMLDivElement>(null);
  const sound = useRef(soundOn);
  sound.current = soundOn;

  const speak = useCallback((text: string, force = false) => new Promise<void>((done) => {
    if (!tts || (!sound.current && !force)) return done();
    finishSpeech.current?.();
    tts.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR';
    u.rate = rate;
    u.pitch = 0.95;
    const v = tts.getVoices().find((x) => /^ko/i.test(x.lang));
    if (v) u.voice = v;
    let fired = false;
    const fin = () => { if (!fired) { fired = true; clearTimeout(timer); if (finishSpeech.current === fin) finishSpeech.current = undefined; done(); } };
    finishSpeech.current = fin;
    u.onend = fin;
    u.onerror = fin;
    // ponytail: 일부 브라우저는 onend 를 건너뛰어 글자당 0.35초로 상한을 둔다. 긴 문장이 잘리면 늘린다.
    const timer = setTimeout(fin, 2000 + text.length * 350);
    try { tts.speak(u); } catch { fin(); }
  }), [rate]);

  /** 대사를 보여 주고 읽기 시작한다. 읽기가 끝나면 풀리는 약속을, 그사이 회차가 바뀌었으면 null 을 돌려준다 */
  const show = useCallback(async (text: string, still?: () => boolean) => {
    const my = run.current;
    const mine = ++typingId.current;
    setTyping(true);
    await sleep(700);
    if (my !== run.current) return null;
    if (still && !still()) {
      // 취소된 안내는 "말하는 중…"을 지우되, 그사이 시작된 새 대사의 표시는 건드리지 않는다
      if (typingId.current === mine) setTyping(false);
      return null;
    }
    setTyping(false);
    lastAi.current = text;
    setMsgs((m) => [...m, { who: 'ai', text }]);
    return { spoken: speak(text) };
  }, [speak]);

  /** 보여 주고 다 읽을 때까지 기다린다. 회차가 바뀌었으면 false */
  const say = useCallback(async (text: string) => {
    const my = run.current;
    const shown = await show(text);
    if (!shown) return false;
    await shown.spoken;
    return my === run.current;
  }, [show]);

  const clearIdle = () => clearTimeout(idle.current);
  const startIdle = useCallback(() => {
    clearIdle();
    if (idleShown.current || editing.current) return;
    const turn = question.current;
    // 기다리는 사이 대답하면 질문 번호가 바뀌어, 대답 뒤에 재촉하는 말이 끼어들지 않는다
    idle.current = setTimeout(() => { idleShown.current = true; show(IDLE_TEXT, () => turn === question.current && !editing.current); }, IDLE_MS);
  }, [show]);

  const ask = useCallback(async (i: number) => {
    idleShown.current = false;
    editing.current = false;
    setIdx(i);
    if (i >= turns.length) {
      if (await say(END_TEXT)) setBusy(false);
      return;
    }
    const turn = ++question.current;
    const shown = await show(turns[i].q(memory.current));
    if (!shown) return;
    // 읽는 동안에도 바로 대답할 수 있고, 다 읽은 뒤부터 7초 기다린다.
    setBusy(false);
    shown.spoken.then(() => { if (turn === question.current) startIdle(); });
  }, [say, show, startIdle, turns]);

  const begin = useCallback(() => {
    run.current++;
    clearIdle();
    finishSpeech.current?.();
    recognition.current?.abort();
    tts?.cancel();
    setMsgs([]);
    setDraft('');
    memory.current = {};
    setTyping(false);
    setBusy(true);
    ask(0);
  }, [ask]);

  useEffect(() => {
    begin();
    return () => { run.current++; question.current++; clearIdle(); finishSpeech.current?.(); recognition.current?.abort(); tts?.cancel(); };
  }, [begin]);

  useEffect(() => { logEnd.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [msgs, typing]);

  /** 네/아니요 또는 직접 쓴 말로 대답한다 */
  const answer = async (input: { yes: boolean } | { text: string }, shownText?: string) => {
    if (busy || idx >= turns.length) return;
    const turn = turns[idx];
    if ('text' in input && !input.text.trim()) return;
    setBusy(true);
    question.current++;
    clearIdle();
    tts?.cancel();
    const mine = shownText ?? ('yes' in input ? (input.yes ? '⭕ 네' : '❌ 아니요') : input.text.trim());
    setMsgs((m) => [...m, { who: 'me', text: mine }]);
    setDraft('');
    const reply = turn.kind === 'ox'
      ? turn.r('yes' in input ? input.yes : yesNoOf(input.text) ?? false, memory.current)
      : turn.r('text' in input ? input.text : input.yes ? '네' : '아니요', memory.current);
    const my = run.current;
    if (!(await say(reply))) return;
    await sleep(500);
    if (my === run.current) ask(idx + 1);
  };

  const listen = () => {
    if (!SR || busy || listening) return;
    const listenTurn = ++question.current; // invalidate pending read-aloud idle callback before cancelling speech
    finishSpeech.current?.();
    tts?.cancel();
    clearIdle();
    const rec = new SR();
    recognition.current = rec;
    rec.lang = 'ko-KR';
    rec.interimResults = false;
    rec.onresult = (e: { results: { 0: { transcript: string } }[] }) => {
      const said = e.results[0][0].transcript.trim();
      if (!said) return;
      if (turns[idx].kind === 'ox') {
        const yes = yesNoOf(said);
        if (yes === null) { setDraft(said); return; } // 네/아니요로 알아듣지 못하면 버튼을 눌러 달라고 남겨 둔다
        answer({ yes }, said);
      } else {
        answer({ text: said });
      }
    };
    const ended = () => {
      setListening(false);
      if (listenTurn === question.current) startIdle();
    };
    rec.onend = ended;
    rec.onerror = ended;
    try { rec.start(); setListening(true); } catch { ended(); }
  };

  const toggleSound = () => {
    if (soundOn) { finishSpeech.current?.(); tts?.cancel(); }
    app.set((s) => ({ ...s, settings: { ...s.settings, soundOn: !s.settings.soundOn } }));
  };

  const done = idx >= turns.length && !busy;

  return (
    <Screen title={`${josa(name, "과", "와")} 이야기하기`} back={P.home}>
      <div className="as-talk-head">
        <PetArt kind={kind} size={96} />
        <div className="stack">
          <button type="button" className="chip" aria-pressed={soundOn} onClick={toggleSound} disabled={!tts}>
            <Icon name="speaker" size={20} /> {!tts ? '소리 지원 안 됨' : soundOn ? '소리 켜짐' : '소리 꺼짐'}
          </button>
          <button type="button" className="chip" onClick={() => lastAi.current && speak(lastAi.current, true)} disabled={!tts || !msgs.length || typing}>다시 듣기</button>
        </div>
      </div>
      <div className="as-log" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`as-msg ${m.who}`}>
            {m.who === 'ai' && <b>{name}</b>}
            {m.text}
          </div>
        ))}
        {typing && <div className="as-typing" aria-hidden="true">{josa(name, "이", "가")} 말하는 중…</div>}
        <div ref={logEnd} />
      </div>
      <div className="stack">
        {busy && !typing && msgs.length > 0 && <Button variant="secondary" onClick={() => { finishSpeech.current?.(); tts?.cancel(); }}>읽기 건너뛰기</Button>}
        {!done && idx < turns.length && turns[idx].kind === 'ox' && (
          <div className="as-ox" role="group" aria-label="네 또는 아니요로 대답하기">
            <button type="button" className="choice as-ox-yes" disabled={busy || listening} onClick={() => answer({ yes: true })}><strong>⭕ 네</strong></button>
            <button type="button" className="choice as-ox-no" disabled={busy || listening} onClick={() => answer({ yes: false })}><strong>❌ 아니요</strong></button>
            {draft && <p className="small" role="status">‘{draft}’라고 들었어요. 네 또는 아니요를 눌러 주세요.</p>}
          </div>
        )}
        {!done && idx < turns.length && (() => { const turn = turns[idx]; return turn.kind === 'text' ? (
          <form className="as-write" onSubmit={(e) => { e.preventDefault(); answer({ text: draft }); }}>
            <label className="small" htmlFor="talk-input">내 말로 대답하기</label>
            <textarea id="talk-input" rows={2} value={draft} placeholder={turn.placeholder} disabled={busy || listening}
              onChange={(e) => { editing.current = true; setDraft(e.target.value); clearIdle(); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); answer({ text: draft }); } }} />
            <div className="as-write-actions">
              <Button onClick={() => answer({ text: draft })} disabled={busy || listening || !draft.trim()}>보내기</Button>
              <Button variant="ghost" onClick={() => answer({ text: '잘 모르겠어요' })} disabled={busy || listening}>잘 모르겠어요</Button>
            </div>
          </form>
        ) : null; })()}
        {!done && SR && (
          <Button variant="secondary" onClick={listen} disabled={busy || listening}>
            <Icon name="mic" /> {listening ? '듣는 중…' : '말로 대답하기'}
          </Button>
        )}
        {done && <>
          <Button onClick={begin}>처음부터 다시 이야기하기</Button>
          <Button variant="secondary" to={P.home}>홈으로</Button>
        </>}
      </div>
      <p className="small">정해진 질문 순서로 진행되는 데모예요. 네·아니요로 답하거나 내 말로 적어 주세요.</p>
    </Screen>
  );
}
