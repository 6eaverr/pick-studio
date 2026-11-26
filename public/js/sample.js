// 시연용 예시 원고 (목업 데이터)
// 새 매거진 화면의 [예시 원고로 빠르게 시작]이 이 내용으로 제목·키워드·카드 6장·캡션·출처 1개를 채웁니다.
// DB 시드(prisma/seed.ts)와는 별개라 requests.http 의 id 순서에 영향을 주지 않습니다.
// 출처는 등록할 때 항상 미확인(verified=false)이라, 시연에서 "승인 거부 → 출처 확인 → 승인" 흐름을 그대로 보여 줄 수 있습니다.
export const SAMPLE_MAGAZINE = {
  title: '퇴근길 30분, 인디 신곡 다섯 곡',
  keyword: '인디 신곡 퇴근길 플레이리스트',
  type: 'CURATION',
  template: 'playlist',
  theme: 'paper',
  category: 'MUSIC CURATION',
  caption: '지하철 두 정거장마다 한 곡씩.\nPICK 에디터의 이번 주 퇴근길 반복 재생 목록, 인디 신곡 다섯 곡.\n\n내일 퇴근길엔 1번부터 순서대로.\n\n#pick매거진 #인디 #퇴근길플레이리스트 #신곡추천',
  cards: [
    { layout: 'cover', label: 'PLAYLIST', headline: '퇴근길 30분,\n인디 신곡 다섯 곡', body: '', footer: '넘겨서 듣기 →' },
    { layout: 'story', label: 'TRACK 01', headline: '첫 곡은\n볼륨을 조금만', body: '조용한 기타로 시작해서 후렴에서 확 열리는 곡. 개찰구를 지날 즈음 딱 후렴.', footer: '3분 40초' },
    { layout: 'type', label: 'TRACK 02', headline: '[가사 한 줄에]\n멈춰 선 곡', body: '"오늘도 무사히"가 세 번 반복된다. 하루를 닫는 데 이만한 문장이 없다.', footer: '4분 05초' },
    { layout: 'story', label: 'TRACK 03', headline: '중간쯤엔\n템포를 올려서', body: '드럼이 빨라지는 구간이 길다. 갈아타는 계단에서 걸음이 저절로 빨라지는 곡.', footer: '3분 12초' },
    { layout: 'type', label: 'TRACK 04-05', headline: '마지막 두 곡은\n[이어서]', body: '같은 앨범의 4번, 5번 트랙이라 끊김 없이 넘어가요. 집 앞 정류장까지 딱 맞는 길이.', footer: '7분 30초' },
    { layout: 'end', label: 'YOUR TURN', headline: '퇴근길 첫 곡,\n뭐 들어요?', body: '댓글로 한 곡만. 다음 플레이리스트에 담을게요.', footer: '@_pick.kr' },
  ],
  sources: [
    { outlet: 'PICK 에디터 노트', title: '11월 퇴근길 청취 기록', url: 'https://example.com/pick/notes/commute-2026-11' },
  ],
};
