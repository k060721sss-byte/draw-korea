# 한국인이면 그려봐

한반도를 기억만으로 한 붓에 그리면 실제 지도와 몇 % 일치하는지 채점해 주는 게임.

![한국인이면 그려봐](og.png)

## 실행

`index.html` 하나로 돌아간다. 설치나 빌드는 필요 없다.

## 채점 (100점)

| 항목 | 점수 | 기준 |
|---|---|---|
| 본토 | 92 | 땅 겹침 60% + 해안선 거리 40%. 위치와 크기는 자동으로 맞추고, 기울기와 비율은 그대로 본다 |
| 제주도 | 4 | 위치 |
| 독도 | 3 | 위치. 동해에 점이 하나면 독도로 인정 |
| 울릉도 | 1 | 위치 |

## 구성

- 시작 화면: 펄럭이는 태극기(WebGL). 문지르면 바람이 일고, 시작하면 날아간다. WebGL이 없거나 움직임 줄이기를 켠 기기에서는 멈춘 태극기
- 눈 뜨고 / 눈 감고 모드
- 지역 첨삭, 팔도 성적표, 닮은 나라 판정
- 도전장 링크: 점수와 그림을 주소(`vs.html#vs-...`)에 담는다. `vs.html`은 단톡방 미리보기만 따로 보여주고 바로 게임으로 넘긴다
- 인앱 브라우저: 카톡이나 안드로이드 인앱에서 저장이 막히면 그림을 주소(`?my=...`)에 담아 바깥 브라우저로 연다
- 그림(1080×1350)과 세로 영상 저장
- 전국 순위: Supabase 함수 `draw_korea_submit`. 채점할 때 임의 번호, 모드, 점수만 보낸다
- 방문자 집계: `5bunman.kr`에서만 켜진다. 이벤트는 `korea_start`, `korea_grade`, `korea_share`, `korea_save_image`, `korea_save_video`, `korea_challenge_open`, `korea_open_browser`

## 배포할 때

주소는 `https://5bunman.kr/draw-korea/` 기준이다. 다른 곳에 올리면 `index.html`과 `vs.html`의 `og:url`, `og:image`, `canonical`을 바꾼다.

미리보기 그림은 `og.png`(기본), `og-vs.png`(도전장) 두 장이다.

## 출처

지도 데이터: [Natural Earth](https://www.naturalearthdata.com/) 1:10m (퍼블릭 도메인)
