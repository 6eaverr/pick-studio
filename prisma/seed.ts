// 시드 데이터 — npm run reset (migrate reset → prisma db seed) 가 실행
// 테이블을 비운 뒤 순서대로 넣으므로 id가 항상 같습니다.
//   사용자 1 에디터A (a@pick.test / pick1234)  ← requests.http의 사용자 A
//   사용자 2 에디터B (b@pick.test / pick5678)  ← requests.http의 사용자 B
//   매거진 1 (A, DRAFT)     검정치마 큐레이션 — 카드 6장, 출처 4개(3번만 미확인) → 고유 기능 시연용
//   매거진 2 (A, APPROVED)  인디 신곡 브리핑
//   매거진 3 (B, REVIEW)    가을밤 재즈 입문
//   매거진 4 (B, PUBLISHED) 연말 공연 가이드
// 계정은 테스트용입니다(실제 이메일·비밀번호 아님).

import { readFileSync } from 'node:fs';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const SALT_ROUNDS = 12; // services/user.service.mjs 와 같은 값 → 시드 계정도 로그인 가능

type Status = 'DRAFT' | 'REVIEW' | 'APPROVED' | 'PUBLISHED';
type Layout = 'cover' | 'story' | 'type' | 'end';
interface SeedCard { label: string; headline: string; body: string; footer: string; photoUrl?: string | null; layout: Layout }
interface SeedSource { outlet: string; title: string; url: string; verified: boolean }
interface SeedMagazine {
  author: 'a' | 'b';
  title: string; keyword: string; type: 'CURATION' | 'ISSUE'; status: Status;
  theme: string; category: string; caption: string;
  cards: SeedCard[]; sources: SeedSource[];
}

const users = [
  { key: 'a', email: 'a@pick.test', password: 'pick1234', nickname: '에디터A' },
  { key: 'b', email: 'b@pick.test', password: 'pick5678', nickname: '에디터B' },
] as const;

// 매거진 1: 기존 1인용 앱의 예시 원고(seed.json)를 새 모델(Card · Source)로 옮김
interface LegacySeed {
  keyword: string; category: string; theme: string; caption: string;
  cards: { label: string; title: string; body: string; note: string; image: string; layout: Layout }[];
  sources: { title: string; url: string; publisher: string }[];
}
const legacy: LegacySeed = JSON.parse(readFileSync(new URL('../seed.json', import.meta.url), 'utf8'));

const magazines: SeedMagazine[] = [
  {
    author: 'a', title: '검정치마의 사랑노래 3곡', keyword: legacy.keyword, type: 'CURATION', status: 'DRAFT',
    theme: legacy.theme, category: legacy.category, caption: legacy.caption,
    cards: legacy.cards.map((c) => ({
      label: c.label, headline: c.title, body: c.body, footer: c.note,
      photoUrl: c.image || null, layout: c.layout,
    })),
    // 3번 출처만 미확인 → 승인(APPROVED) 거부 시연용
    sources: legacy.sources.map((s, i) => ({ outlet: s.publisher, title: s.title, url: s.url, verified: i !== 2 })),
  },
  {
    author: 'a', title: '비 오는 밤의 인디 신곡 브리핑', keyword: '인디 신곡', type: 'ISSUE', status: 'APPROVED',
    theme: 'cobalt', category: 'MUSIC BRIEFING',
    caption: '이번 주 PICK 에디터가 고른 인디 신곡 브리핑입니다.\n\n#pick매거진 #인디 #신곡',
    cards: [
      { label: 'MUSIC BRIEFING', headline: '비 오는 밤,\n새로 나온 노래 네 곡', body: '창밖 빗소리와 어울리는 이번 주 인디 신곡.', footer: '넘겨서 확인하기 →', layout: 'cover' },
      { label: 'TRACK 01', headline: '느린 기타로\n시작하는 노래', body: '첫 소절이 조용히 깔리는 곡. 이어폰으로 들을 때 더 좋다.', footer: 'PICK의 감상', layout: 'story' },
      { label: 'TRACK 02', headline: '가사가 먼저\n들리는 노래', body: '짧은 문장 하나가 오래 남는 곡.', footer: 'PICK의 감상', layout: 'type' },
      { label: 'TRACK 03', headline: '드럼이\n밤을 깨우는 노래', body: '후렴에서 템포가 올라가는 곡. 퇴근길에 추천.', footer: 'PICK의 감상', layout: 'story' },
      { label: 'YOUR PICK', headline: '오늘 밤의 한 곡은?', body: '댓글로 남겨 주세요.', footer: '@_pick.kr', layout: 'end' },
    ],
    sources: [
      { outlet: 'PICK 에디터 노트', title: '11월 인디 신곡 청취 기록', url: 'https://example.com/pick/notes/indie-2026-11', verified: true },
      { outlet: '음원 서비스', title: '인디 최신 발매 목록', url: 'https://example.com/music/new-releases', verified: true },
    ],
  },
  {
    author: 'b', title: '가을밤 재즈 입문 플레이리스트', keyword: '재즈 입문', type: 'CURATION', status: 'REVIEW',
    theme: 'paper', category: 'MUSIC CURATION',
    caption: '재즈가 처음이라면 이 순서로 들어 보세요.\n\n#pick매거진 #재즈 #플레이리스트',
    cards: [
      { label: 'JAZZ 101', headline: '재즈가 어렵다면,\n이 다섯 곡부터', body: '가을밤에 틀어 두기 좋은 입문 플레이리스트.', footer: '넘겨서 듣기 →', layout: 'cover' },
      { label: 'STEP 01', headline: '피아노 트리오로\n귀를 열기', body: '피아노 · 베이스 · 드럼, 세 악기만으로 충분하다.', footer: 'PICK의 감상', layout: 'story' },
      { label: 'STEP 02', headline: '보컬 재즈로\n가까워지기', body: '익숙한 멜로디를 다르게 부르는 재미.', footer: 'PICK의 감상', layout: 'type' },
      { label: 'STEP 03', headline: '빅밴드로\n크게 듣기', body: '여러 악기가 한꺼번에 몰려오는 순간.', footer: 'PICK의 감상', layout: 'story' },
      { label: 'YOUR TURN', headline: '당신의 첫 재즈는?', body: '처음 들은 재즈 곡을 알려 주세요.', footer: '@_pick.kr', layout: 'end' },
    ],
    sources: [
      { outlet: 'PICK 에디터 노트', title: '재즈 입문 플레이리스트 선곡 기록', url: 'https://example.com/pick/notes/jazz-101', verified: false },
    ],
  },
  {
    author: 'b', title: '연말 공연 라이브 가이드', keyword: '연말 공연', type: 'ISSUE', status: 'PUBLISHED',
    theme: 'midnight', category: 'LIVE GUIDE',
    caption: '연말 공연 가기 전에 챙길 것.\n\n#pick매거진 #공연 #라이브',
    cards: [
      { label: 'LIVE GUIDE', headline: '연말 공연,\n가기 전에 챙길 것', body: '처음 가는 공연도 편하게.', footer: '넘겨서 확인 →', layout: 'cover' },
      { label: 'CHECK 01', headline: '입장 시간보다\n30분 먼저', body: '물품 보관과 대기 줄을 생각하면 여유 있게.', footer: 'PICK 팁', layout: 'story' },
      { label: 'CHECK 02', headline: '셋리스트는\n미리 한 번', body: '아는 노래가 많을수록 더 즐겁다.', footer: 'PICK 팁', layout: 'type' },
      { label: 'CHECK 03', headline: '귀마개도\n챙겨 두기', body: '스탠딩 공연이라면 특히.', footer: 'PICK 팁', layout: 'story' },
      { label: 'SEE YOU', headline: '올해 마지막 공연은\n어디로?', body: '가는 공연을 댓글로 알려 주세요.', footer: '@_pick.kr', layout: 'end' },
    ],
    sources: [
      { outlet: 'PICK 에디터 노트', title: '공연 관람 체크리스트', url: 'https://example.com/pick/notes/live-guide', verified: true },
    ],
  },
];

async function main(): Promise<void> {
  // npm run reset 은 테이블을 비운 뒤 실행하므로, 데이터가 있으면 중복 입력하지 않음
  if (await prisma.user.count() > 0) {
    console.log('이미 데이터가 있음 — npm run reset 으로 초기화한 뒤 다시 실행');
    return;
  }

  // 비밀번호는 bcrypt 해시로 저장 (평문 저장 X)
  const ids: Record<string, number> = {};
  for (const u of users) {
    const created = await prisma.user.create({
      data: { email: u.email, password: await bcrypt.hash(u.password, SALT_ROUNDS), nickname: u.nickname },
    });
    ids[u.key] = created.id;
  }

  // 순서대로 한 개씩 → 매거진 · 카드 · 출처 id가 항상 같은 값
  for (const m of magazines) {
    const { author, cards, sources, ...fields } = m;
    const magazine = await prisma.magazine.create({
      data: {
        ...fields,
        authorId: ids[author]!,
        cards: { create: cards.map((c, order) => ({ ...c, order })) },
      },
    });
    // 출처는 등록 순서대로 id가 붙도록 한 개씩
    for (const s of sources) await prisma.source.create({ data: { ...s, magazineId: magazine.id } });
  }

  console.log(`시드 입력 완료: 사용자 ${users.length}명, 매거진 ${magazines.length}개`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
