// 데이터탐정단 — 지수 2개만 남긴다 (2026-12-13 결정).
// 우리 동네 소멸 지수(사라지는 동네 탐지기) + 우리 동네 수돗물 지수.
const PROJECTS=[
{id:"detector",rank:0,series:"score",seriesName:"점수 시리즈",name:"우리 동네 소멸 지수",hook:"우리 동네, 사라지고 있나?",desc:"학교·상가·집값 현장 신호를 겹쳐 동네 소멸 위험을 점수로 보여줍니다. 인구 신호는 수집 문제로 아직 반영되지 않았습니다.",status:"실제 데이터 연결됨",level:"쉬움",score:75,scoreLabel:"실제 데이터 · 12개 지역 평균 (인구 미반영)",page:"detector.html",launch:"사라지는 동네 탐지기",apis:["행정안전부_법정동별 성/연령별 주민등록 인구수","소상공인시장진흥공단_상가(상권)정보_API","국토교통부_아파트 매매 실거래가 자료","한국교육학술정보원_학교알리미 공시정보"],use:"시·군·구를 고르면 학교·상가·집값 신호를 합친 종합 점수와 단계를 보여줍니다. 슬라이더로 인구 유입 시나리오를 바꿔 점수가 어떻게 달라지는지 계산할 수 있습니다.",why:"인구만 보는 소멸 지수가 아니라, 학교·상가·집값이라는 현장 신호를 함께 읽는 복합 판단입니다.",pay:"지자체·귀농귀촌 상담, 지역 언론"},
{id:"water",rank:1,series:"score",seriesName:"점수 시리즈",name:"우리 동네 수돗물 지수",hook:"우리 집 수돗물, 몇 점인가?",desc:"상수도 법정수질 실제 데이터로 수돗물 안전점수를 냅니다. 2026년 11월 측정 지역 5곳 모두 100점, 화성시는 데이터가 없어 제외했습니다.",status:"실제 데이터 연결됨",level:"쉬움",score:100,scoreLabel:"실제 데이터 · 2026-11",page:"project-water.html",launch:"상수도 법정수질",apis:["한국수자원공사_상수도법정수질정보 조회 서비스","국토교통부_수질측정망하천수지점","기후에너지환경부 국립환경과학원_조류경보제 조회서비스"],use:"월별 법정수질(잔류염소·탁도·경도·THMs 등)을 100점 만점 안전점수로 바꿔 보여줍니다.",why:"수질 수치 나열이 아니라 생활용 점수입니다.",pay:"정수기·필터 업체, 아파트 관리·입주자 B2B"}
];
const SERIES=[
{id:"score",name:"점수 시리즈",tagline:"흩어진 수치를 하나의 지수로 압축해 판단하게 합니다.",page:"index.html",count:2}
];
// 실제 데이터(data/live/detector.json)가 없을 때만 쓰는 예시 지역.
// 실제 배치가 돌면 app.js가 실제 점수로 교체한다.
const REGIONS=[
{name:"화성시",score:82,stage:"양호",rank:1},{name:"세종시",score:79,stage:"양호",rank:2},
{name:"용인시",score:74,stage:"보통",rank:3},{name:"김포시",score:71,stage:"보통",rank:4},
{name:"천안시",score:68,stage:"보통",rank:5},{name:"청주시",score:64,stage:"주의",rank:6},
{name:"군산시",score:52,stage:"주의",rank:7},{name:"영주시",score:47,stage:"위험",rank:8},
{name:"태백시",score:41,stage:"위험",rank:9},{name:"고흥군",score:36,stage:"고위험",rank:10},
{name:"신안군",score:33,stage:"고위험",rank:11},{name:"울릉군",score:29,stage:"고위험",rank:12}
];
if(typeof module!=="undefined") module.exports={PROJECTS,SERIES,REGIONS};
