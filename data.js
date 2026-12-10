const PROJECTS=[
{no:"01",series:"score",seriesName:"점수 시리즈",name:"사라지는 동네 탐지기",desc:"인구·학교·상가·집값을 합쳐 동네 소멸 위험을 점수로 보여줍니다. 167개 시·군·구 스캔.",status:"런칭 준비 중",level:"쉬움",score:61,page:"detector.html"},
{no:"02",series:"forecast",seriesName:"예보 · 장터",name:"물때장터",desc:"조석·파고·수온으로 낚시와 바다 타이밍을 알려주는 장터 캘린더.",status:"기획 중",level:"보통",score:null,page:"score.html"},
{no:"03",series:"detective",seriesName:"탐정 시리즈",name:"알약탐정",desc:"낱알 식별과 의약품 정보로 알약의 정체를 밝히는 탐정.",status:"기획 중",level:"보통",score:null,page:"score.html"},
{no:"04",series:"forecast",seriesName:"예보 · 장터",name:"장바구니예보",desc:"도·소매 가격과 날씨로 장보기 타이밍을 예측합니다.",status:"기획 중",level:"쉬움",score:null,page:"score.html"},
{no:"05",series:"score",seriesName:"점수 시리즈",name:"내땅작물점수",desc:"토양검정 데이터로 내 땅에 맞는 작물을 점수로 매깁니다.",status:"런칭 준비 중",level:"쉬움",score:74,page:"score.html"},
{no:"06",series:"score",seriesName:"점수 시리즈",name:"우리동네수돗물점수",desc:"상수도 법정수질과 조류경보로 우리 동네 수돗물을 점수로 보여줍니다.",status:"런칭 준비 중",level:"쉬움",score:82,page:"score.html"},
{no:"07",series:"detective",seriesName:"탐정 시리즈",name:"병원값탐정",desc:"비급여 진료비 데이터를 비교해 병원값의 적정선을 파헤칩니다.",status:"기획 중",level:"보통",score:null,page:"score.html"},
{no:"08",series:"detective",seriesName:"탐정 시리즈",name:"복지놓친돈찾기",desc:"복지로 서비스 데이터로 내가 놓치고 있는 혜택을 찾아줍니다.",status:"기획 중",level:"보통",score:null,page:"score.html"},
{no:"09",series:"detective",seriesName:"탐정 시리즈",name:"상표충돌알림",desc:"출원 상표 데이터를 확인해 내 브랜드와 겹치는 상표를 알려줍니다.",status:"기획 중",level:"보통",score:null,page:"score.html"},
{no:"10",series:"forecast",seriesName:"예보 · 장터",name:"수출타이밍레이더",desc:"품목별 수출입 데이터로 작은 수출의 타이밍을 잡아줍니다.",status:"기획 중",level:"어려움",score:null,page:"score.html"},
{no:"11",series:"score",seriesName:"점수 시리즈",name:"갯벌안전점수",desc:"조석·조위·구급통계로 갯벌 체험의 안전도를 점수로 보여줍니다.",status:"런칭 준비 중",level:"보통",score:58,page:"score.html"},
{no:"12",series:"detective",seriesName:"탐정 시리즈",name:"급식알림이",desc:"학교 급식 식단과 알레르기 정보로 우리 아이 급식을 미리 알려줍니다.",status:"기획 중",level:"쉬움",score:null,page:"score.html"},
{no:"13",series:"detective",seriesName:"탐정 시리즈",name:"고기진품스캐너",desc:"축산물 이력 데이터로 고기의 원산지와 이력을 확인합니다.",status:"기획 중",level:"보통",score:null,page:"score.html"},
{no:"14",series:"detective",seriesName:"탐정 시리즈",name:"헌법시계",desc:"헌재 판례와 미개정 법령으로 법이 바뀌는 시간을 보여줍니다.",status:"기획 중",level:"어려움",score:null,page:"score.html"},
{no:"15",series:"match",seriesName:"매칭 · 지도",name:"유기동물매칭",desc:"보호소 동물 데이터로 나와 맞는 입양 친구를 매칭합니다.",status:"기획 중",level:"보통",score:null,page:"score.html"},
{no:"16",series:"score",seriesName:"점수 시리즈",name:"건물안전점수",desc:"건축물대장과 구급통계로 건물의 안전도를 점수로 매깁니다.",status:"런칭 준비 중",level:"보통",score:71,page:"score.html"},
{no:"17",series:"match",seriesName:"매칭 · 지도",name:"약초밭지도",desc:"산림 약용작물과 토양 데이터로 약초밭의 위치를 지도에 표시합니다.",status:"기획 중",level:"어려움",score:null,page:"score.html"},
{no:"18",series:"match",seriesName:"매칭 · 지도",name:"책취향지도",desc:"사서 추천 도서 데이터로 내 취향에 맞는 책 지도를 그립니다.",status:"기획 중",level:"쉬움",score:null,page:"score.html"},
{no:"19",series:"forecast",seriesName:"예보 · 장터",name:"작은수출상자",desc:"관세·수출입 데이터로 소규모 수출을 시작하는 첫 상자를 꾸립니다.",status:"기획 중",level:"어려움",score:null,page:"score.html"}
];
const REGIONS=[
{name:"화성시",score:82,stage:"양호",rank:1},{name:"세종시",score:79,stage:"양호",rank:2},
{name:"용인시",score:74,stage:"보통",rank:3},{name:"김포시",score:71,stage:"보통",rank:4},
{name:"천안시",score:68,stage:"보통",rank:5},{name:"청주시",score:64,stage:"주의",rank:6},
{name:"군산시",score:52,stage:"주의",rank:7},{name:"영주시",score:47,stage:"위험",rank:8},
{name:"태백시",score:41,stage:"위험",rank:9},{name:"고흥군",score:36,stage:"고위험",rank:10},
{name:"신안군",score:33,stage:"고위험",rank:11},{name:"울릉군",score:29,stage:"고위험",rank:12}
];
