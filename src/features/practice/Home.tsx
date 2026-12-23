import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { P } from '@/app/paths';
import { greeting, useAccount } from '@/store/account';
import { getGuestAssessment, hasUsedGuestTest } from '@/store/guestTrial';
import { loginLink } from '@/features/account/routes';
import { AnnouncementFeed } from '@/features/announcements/AnnouncementFeed';
import { Button, Card, Icon, PET_NAMES, PetArt, Ring, Screen, toast } from '@/design/ui';
import { useApp, WEEKDAYS } from '@/store/state';
import { attendanceDate } from '@/features/missions/logic';
import { practicedWeekdays } from './logic';
import { arrivedUnread, letterLink } from '@/features/records-settings/letterStore';
import { run, useRun } from './store';
import './practice.css';

const DEFAULT_DAYS = ['월', '수', '금'];
const SIX_DAYS = 6 * 86_400_000;
const SHOWN_KEY = 'saerok-attendance-shown';

/** 5주차(12/15): 로그인 후 홈에 들어오면 그날 처음 한 번은 출석 체크 화면을 먼저 보여 준다 */
function firstVisitToday(userId: string, today: string) {
  try {
    const key = `${SHOWN_KEY}:${userId}`;
    if (sessionStorage.getItem(key) === today) return false;
    sessionStorage.setItem(key, today);
  } catch {
    return false;
  }
  return true;
}

// 01 오늘의 연습 (하단 탭: 홈)
export function Home() {
  const s = useApp();
  const account = useAccount();
  const { userId } = account;
  const reviewedAt = useRun((r) => r.reviewedAt);
  const nav = useNavigate();
  const attendedToday = s.attendance.includes(attendanceDate(new Date()));
  useEffect(() => {
    if (userId && !attendedToday && firstVisitToday(userId, attendanceDate(new Date()))) nav(P.missions);
  }, [userId, attendedToday, nav]);
  const heading = greeting(account);
  const days = s.plan.days.length ? s.plan.days : DEFAULT_DAYS;
  const done = practicedWeekdays(s.sessions);
  // 계획한 요일 + 계획 밖에 연습한 요일도 함께 보여 준다
  const shownDays = WEEKDAYS.filter((d) => days.includes(d) || done.has(d));
  const last = s.assessments[s.assessments.length - 1] ?? getGuestAssessment()?.assessment;
  const showReview = s.plan.goals.length > 0 && s.plan.at && (!reviewedAt || Date.now() - Date.parse(reviewedAt) > SIX_DAYS)
    && Date.now() - Date.parse(s.plan.at) > 86_400_000;


  const answerReview = (tried: boolean) => {
    run.set((r) => ({ ...r, reviewedAt: new Date().toISOString() }));
    toast(tried ? '생활에서 써 보셨군요. 잘하셨어요.' : '괜찮아요. 이번 주에 한 번 써 봐요.');
  };

  return (
    <Screen brand tabs>
      <div className="stack" style={{ gap: 4 }}>
        <h1 className="title">{heading}</h1>
        {!userId && <p className="sub">로그인 없이 체험 중 · <Link to={P.login}>로그인</Link></p>}
      </div>

      <AnnouncementFeed />

      {arrivedUnread(s.letters ?? []).map((l) => (
        <Link key={l.id} to={letterLink(l.id)} className="card card-mint pr-link">
          <span className="pr-ico" aria-hidden="true"><Icon name="mailbox" size={22} /></span>
          <span><strong>미래의 나에게서 편지가 도착했어요</strong><span>눌러서 편지를 열어 보세요</span></span>
          <span className="pr-go"><Icon name="back" /></span>
        </Link>
      ))}

      {showReview && (
        <Card tone="mint">
          <strong>지난주 목표, 써 보셨나요?</strong>
          <p className="sub">{s.plan.goals.join(' · ')}</p>
          <div className="pr-two">
            <Button onClick={() => answerReview(true)}>써 봤어요</Button>
            <Button variant="secondary" onClick={() => answerReview(false)}>아직이에요</Button>
          </div>
        </Card>
      )}

      <div className="pr-home-grid">
        <Link to={s.pet.kind ? P.petCare : P.petPick} className="card card-pet pr-pet">
          <div className="stack">
            <span className="pr-name">{s.pet.kind ? s.pet.name || PET_NAMES[s.pet.kind] : '기억 친구'}</span>
            <strong>{s.pet.kind ? `${s.pet.name || PET_NAMES[s.pet.kind]}${josa(s.pet.name || PET_NAMES[s.pet.kind])} 함께해요.` : '기억 친구를 골라 보세요.'}</strong>
            <span>씨앗 {s.pet.seeds}개 · 포인트 {s.rewards?.points ?? 0}p</span>
          </div>
          <PetArt kind={s.pet.kind} size={120} />
        </Link>

        <Card>
          <div className="pr-week">
            <strong>이번 주 함께한 날</strong>
            <Ring value={done.size} total={days.length} size={88} />
            <div className="pr-days">
              {shownDays.map((d) => (
                <span key={d}>
                  <Icon name={done.has(d) ? 'check' : 'calendar'} size={22} /> {d}
                </span>
              ))}
            </div>
          </div>
        </Card>

        <div className="pr-home-actions">
          <Button to={s.consent.use ? P.practice : P.consent}>오늘의 연습 시작하기</Button>
          <Button variant="secondary" to={P.learn}>기억 방법 배우기</Button>
          <Button variant="secondary" to={P.typeIntro}>유형 테스트 · 펫 고르기</Button>
        </div>

        <Link to={P.talk} className="card pr-link">
          <span className="pr-ico" aria-hidden="true"><Icon name="mic" size={22} /></span>
          <span><strong>기억 친구와 이야기하기</strong><span>천천히 말하는 대화로 오늘을 떠올려요</span></span>
          <span className="pr-go"><Icon name="back" /></span>
        </Link>

        <Link to={P.training} className="card pr-link">
          <span className="pr-ico" aria-hidden="true">{s.training?.level ?? last?.level ?? 1}</span>
          <span><strong>훈련하기</strong><span>영역과 레벨 1–10(입문·중급·고난도)을 골라 문제를 풀어요</span></span>
          <span className="pr-go"><Icon name="back" /></span>
        </Link>
        {last ? (
          <Link to={P.checkResult} className="card pr-link">
            <span className="pr-ico" aria-hidden="true">{last.level}</span>
            <span><strong>나의 기억 단계</strong><span>{`최근 테스트 결과 ${last.level}단계 · 결과지 보기`}</span></span>
            <span className="pr-go"><Icon name="back" /></span>
          </Link>
        ) : !userId && hasUsedGuestTest() ? (
          <Link to={loginLink(P.check)} className="card pr-link">
            <span className="pr-ico" aria-hidden="true">5</span>
            <span><strong>게스트 테스트를 완료했어요</strong><span>로그인하고 내 기억 단계를 다시 찾아요</span></span>
            <span className="pr-go"><Icon name="back" /></span>
          </Link>
        ) : (
          <Link to={P.check} className="card pr-link">
            <span className="pr-ico" aria-hidden="true">5</span>
            <span><strong>처음 테스트를 아직 안 했어요</strong><span>15문제로 나에게 맞는 시작 단계를 찾아요</span></span>
            <span className="pr-go"><Icon name="back" /></span>
          </Link>
        )}
      </div>
    </Screen>
  );
}

/** 받침에 따라 '와/과' — 몽글이와 → '몽글이와'처럼 부르는 시안 문구를 따른다 */
function josa(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code % 28 !== 0 ? '이와' : '와';
}
