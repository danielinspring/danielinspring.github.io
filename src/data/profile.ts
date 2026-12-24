export const profile = {
  name: '황다니엘',
  nameEn: 'Daniel Hwang',
  role: '소프트웨어 엔지니어',
  email: 'mlldaniel.hwang@gmail.com',
  github: 'https://github.com/danielinspring',
};

/** Months are written YYYY-MM. `end: null` means the job is current. */
export interface Job {
  id: string;
  /** What the work was about, in plain words. Shown on the career stairs. */
  domain: string;
  /** What was built. The headline of the entry. */
  built: string;
  company: string;
  role: string;
  start: string;
  end: string | null;
  place: string;
  partTime?: boolean;
  points: string[];
  /** One line of results, for places that do not list the works themselves. */
  result?: string;
  tech: string;
}

export const jobs: Job[] = [
  {
    id: 'bcl',
    domain: '보안 통신과 기기',
    built: '서버도 대화를 읽을 수 없는 통신 서비스와 가족용 통화 기기',
    company: 'BCL (Newnal)',
    role: '백엔드 엔지니어',
    start: '2025-09',
    end: null,
    place: '서울',
    points: [
      '통신 서비스의 서버와 로그인, 모바일 SDK, 클라우드 인프라를 맡고 있습니다.',
      '최근에는 암호화 통화가 동작하는 전화기 시제품의 펌웨어까지 개발합니다.',
    ],
    result: '실제 기기에서 그룹 통화를 100번 연속으로 성공했고, 이전 클라우드 환경 5개를 사고 없이 종료했습니다.',
    tech: 'Kotlin Multiplatform, TypeScript, Rust, Python, C, Terraform, Kubernetes, AWS',
  },
  {
    id: 'ciel',
    domain: '차량 배차',
    built: '교통 상황을 실시간으로 반영하는 차량 배차 시스템',
    company: 'Ciel Mobility',
    role: '솔루션 엔지니어',
    start: '2024-06',
    end: '2025-07',
    place: '서울',
    points: [
      '새 서비스를 위한 마이크로서비스 인프라와 API를 구축했습니다.',
      '지역별 이동 데이터를 분석해 탑승 수요를 예측했습니다.',
    ],
    tech: 'Kotlin, Spring Boot, Elixir, PostgreSQL, Kafka, OSRM, Valhalla, Kubernetes',
  },
  {
    id: 'plang',
    domain: '영어 학습 앱',
    built: 'AI가 학습자의 문장을 분석하는 영어 학습 앱',
    company: 'Plang',
    role: '시니어 소프트웨어 엔지니어',
    start: '2023-05',
    end: '2024-04',
    place: '원격',
    points: [
      '백엔드 개발을 주도하고, 언어 모델을 쓰는 AI 서버를 만들어 쿠버네티스로 이중화했습니다.',
      '학습자끼리 영어로 대화하는 실시간 음성 통화 기능을 설계했습니다.',
    ],
    tech: 'Ruby on Rails, Python, FastAPI, LLaMA, Google Cloud, Kubernetes, Redis',
  },
  {
    id: 'ssnet',
    domain: '축산 AI',
    built: '약 100개 농장에서 쓰는 축산 영상 분석 서비스',
    company: 'SS.Net',
    role: '테크 리드',
    start: '2023-03',
    end: '2024-01',
    place: '파트타임',
    partTime: true,
    points: [
      '카메라 영상 1,000개 이상을 실시간으로 처리하는 서버를 만들었습니다.',
      '객체 인식 모델의 데이터 수집부터 학습과 개선까지 이끌었습니다.',
      '사내에 설치한 서버 10대를 관리했습니다.',
    ],
    tech: 'Go, TypeScript, Python, PyTorch, YOLO, ClearML, Kubernetes',
  },
  {
    id: 'favorite-medium',
    domain: '건물 카메라 AI',
    built: '얼굴 정보 없이 방문객의 동선을 파악하는 건물용 AI 카메라',
    company: 'Favorite Medium',
    role: '엔지니어링 리드, 스크럼 마스터',
    start: '2022-03',
    end: '2024-01',
    place: '파트타임, 원격',
    partTime: true,
    points: [
      '여러 나라의 팀원과 고객사 프로젝트를 이끌었고, 그동안 팀은 15명까지 늘었습니다.',
      '에너지·제조 현장의 종이 업무를 모바일 앱으로 옮기는 프로젝트도 주도했습니다.',
    ],
    tech: 'Go, Python, Flutter, React, GraphQL, AWS',
  },
  {
    id: 'cochl',
    domain: '소리 인식 AI',
    built: '소리를 인식하는 AI를 외부 개발자가 쓸 수 있게 만든 API',
    company: 'Cochl',
    role: '풀스택 개발자',
    start: '2021-06',
    end: '2023-03',
    place: '원격',
    points: [
      '많은 요청을 동시에 처리하는 음향 분석 API 서버를 설계하고 구축했습니다.',
      '영상 보안 장비에 연결하는 플러그인과 폐쇄망용 분석 앱을 개발했습니다.',
    ],
    tech: 'Go, C++, Python, TensorFlow Lite, AWS EKS, React, Electron',
  },
  {
    id: 'seeso',
    domain: '전문가 매칭',
    built: '고객과 전문가를 연결하는 매칭 플랫폼',
    company: 'Seeso',
    role: '풀스택 개발자',
    start: '2019-12',
    end: '2021-05',
    place: '원격',
    points: [
      '3명으로 이루어진 팀을 이끌며 작업 요청, 실시간 작업 보드, 정산 준비, 슬랙 연동 기능을 만들었습니다.',
      '자동 테스트와 배포 절차를 도입했습니다.',
    ],
    tech: 'Python, Django, TypeScript, React, Spring Boot, PostgreSQL, AWS',
  },
  {
    id: 'onesoftdigm',
    domain: '체성분 기기 연동',
    built: '체성분 측정 기기와 연결되는 API와 웹 애플리케이션',
    company: 'Onesoftdigm',
    role: '풀스택 엔지니어',
    start: '2018-04',
    end: '2019-11',
    place: '포항',
    points: [],
    tech: 'Spring Boot, Node.js, Ruby on Rails, Vue.js, Electron, MySQL',
  },
  {
    id: 'i-know-first',
    domain: '주식 기사 자동화',
    built: '주식 예측 데이터로 기사와 뉴스레터를 자동 생성하는 프로그램',
    company: 'I Know First',
    role: '소프트웨어 엔지니어',
    start: '2016-08',
    end: '2017-11',
    place: '이스라엘 텔아비브',
    points: [],
    tech: 'Java, Python, SQLite',
  },
];

/** Finished work for clients beside the jobs. Only the years are on record. */
export const freelance = {
  id: 'freelance',
  domain: '외주 개발',
  built: '외주로 만든 프로그램과 웹사이트 5건',
  start: '2016',
  end: '2021',
  points: [
    '코딩 로봇을 블록 코딩 프로그램에 연동하고 설치 파일까지 제작했습니다.',
    '쇼핑몰 웹사이트의 서버와 화면을 개발했습니다.',
    '여러 클라우드 저장소를 한곳에서 쓰는 데스크톱 앱의 화면을 개발했습니다.',
    '영상을 이미지로 나누고 좌표를 기록하는 AI 학습용 라벨링 도구를 개발했습니다.',
    '웹사이트 개편 작업에 참여했습니다.',
  ],
  tech: 'JavaScript, Electron, Node.js, Vue.js, Java, Ruby on Rails, Tailwind CSS',
};

/** Counts are drawn one to one, so they must stay equal to what was measured. */
export const works = {
  calls: {
    job: 'bcl',
    title: '가족용 통화 기기',
    body: '가족끼리 통화하는 전화기 시제품입니다. 작은 칩에서 종단간 암호화와 그룹 통화, 에코 제거가 함께 동작합니다.',
    count: 100,
    legend: '작은 블록 하나가 그룹 통화 한 번입니다.',
    check: '실제 기기에서 100번 연속으로 걸어 모두 성공했습니다.',
    tech: 'C, Rust, ESP-IDF, LiveKit',
  },
  farm: {
    job: 'ssnet',
    title: '축산 영상 분석',
    body: '농장 카메라 영상을 AI로 분석하는 서비스입니다. 실시간 처리 서버를 만들고, 인식 모델의 데이터 수집부터 학습과 개선까지 이끌었습니다.',
    count: 1000,
    legend: '블록 하나가 카메라 영상 하나입니다.',
    check: '약 100개 농장에서 쓰며, 영상 1,000개 이상을 실시간으로 처리합니다.',
    tech: 'Go, Python, PyTorch, YOLO, Kubernetes',
  },
  chat: {
    job: 'bcl',
    title: '서버도 읽을 수 없는 메신저와 로그인',
    body: '대화 내용은 보내는 사람과 받는 사람만 읽을 수 있습니다. 로그인부터 암호화 백업까지 서버 전반을 개발했습니다.',
    check: '암호화 백업이 규격대로 동작하는지 시험 데이터 29종으로 확인했습니다.',
    tech: 'Matrix, DID, Python, TypeScript, Rust',
  },
  sdk: {
    job: 'bcl',
    title: '안드로이드와 아이폰이 함께 쓰는 SDK',
    body: '로그인과 암호화 기능을 한 번 개발해 두 플랫폼의 앱에 함께 넣을 수 있게 했습니다.',
    count: 14,
    legend: '작은 블록 하나가 시험 하나입니다.',
    check: '안드로이드 실제 기기에서 핵심 기능 시험 14개를 모두 통과했습니다.',
    tech: 'Kotlin Multiplatform, Maven, XCFramework',
  },
  cloud: {
    job: 'bcl',
    title: '한국과 미국의 클라우드 인프라',
    body: '환경마다 따로 관리하던 서버 구성을 공통 모듈 하나로 모았습니다. 개발 환경에서 확인한 구성을 두 나라의 운영 환경에 배포합니다.',
    count: 5,
    legend: '점선은 종료한 환경의 자리입니다.',
    check: '이전 환경 5개를 모두 사고 없이 종료했습니다.',
    tech: 'Terraform, Helm, AWS EKS, GitHub Actions',
  },
};

export const personal = [
  { title: '비영리 단체용 후원 관리', state: '정식 운영 전', body: '후원자 관리, 정기 결제, 기부금영수증을 한곳에서 다루는 웹 시스템입니다.', tech: 'NestJS, Next.js, PostgreSQL' },
  { title: '학습 콘텐츠 서비스', state: '소규모 시험 운영', body: '문서를 넣으면 AI가 퀴즈형 수업 초안을 만들고, 작성자가 다듬어 게시합니다.', tech: 'Next.js, AT Protocol, SQLite' },
  { title: '캐릭터 3D 제작 자동화', state: '개인 실험', body: '글로 적은 사양에서 모델, 질감, 움직임을 만들고 게임 엔진에서 검사합니다.', tech: 'Python, Blender, Godot' },
];

/** What the opening leads with. Each line is a fact from the records above and links to where it is shown. */
export const proofs = [
  { to: '#calls', text: '그룹 통화를 100번 연속으로 성공한 통화 기기' },
  { to: '#cloud', text: '한국과 미국에서 운영하는 클라우드 인프라' },
  { to: '#farm', text: '영상 1,000개 이상을 실시간으로 처리하는 서버' },
  { to: '#favorite-medium', text: '15명까지 성장한 팀을 이끈 엔지니어링 리드' },
];

/** Fields of work, each with the skills that the career chart does not show. */
export const fields = [
  { name: '서버와 클라우드', skills: 'NestJS, FastAPI, Django, Phoenix, Redis, Kafka, Terraform, Helm, Google Cloud, Grafana' },
  { name: '웹과 모바일 앱', skills: 'Next.js, Vue.js, Flutter, Android Compose, SwiftUI' },
  { name: 'AI', skills: 'PyTorch, YOLO, TensorFlow Lite, LLM 응용, 음성 인식과 합성' },
  { name: '기기와 펌웨어', skills: 'C, Rust, ESP-IDF, KiCad, 종단간 암호화, 기기 무결성 검증' },
];

/** A personal experiment, shown as the 3D scene. */
export const device = [
  { title: '사진과 영상, 음성을 받아 재생하는 원형 기기', body: '휴대폰에서 무선으로 파일을 받는 작은 배지입니다. 회사 제품과 별개로 진행한 개인 실험이며, 제가 방향을 정하고 설계는 AI 에이전트가 했습니다.' },
  { title: 'AI 에이전트가 회로와 케이스, 펌웨어까지 설계했습니다', body: '회로부터 제조 파일까지 만들 수 있는지 알아본 실험입니다. 단계마다 검사를 통과해야 다음으로 넘어갔습니다.' },
  { title: '기판을 실제로 제작해 동작을 확인했습니다', body: '지름 56mm 기판에 부품 101개가 올라갑니다. 화면과 터치, 무선 전송, 스피커, 진동이 실물에서 동작합니다.', tech: 'KiCad, C, Python, 3D 기구 설계' },
];

export const facts = [
  { name: '학력', lines: ['한동대학교 학사, 2011\u00a0–\u00a02018', '컴퓨터공학과 전자공학 복수전공'] },
  { name: '언어', lines: ['한국어와 영어로 업무를 진행합니다.', '프랑스어와 크메르어로 대화할 수 있습니다.'] },
  { name: '자격과 활동', lines: ['스크럼 마스터 인증, LearnQuest', '방글라데시 NGO 전산 지원, 2019\u00a0–\u00a02024', '대학 보안 동아리 GHOST, 2015: CMS 개발, 네트워크와 웹 보안 교육'] },
];
