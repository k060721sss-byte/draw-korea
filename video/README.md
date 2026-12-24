# 홍보 영상 제작 코드

게임 화면을 헤드리스 브라우저로 한 장씩 그려 1080×1920, 60fps mp4로 만든다. 게임 배포와는 상관없다.

- `falling/`: 낙하 영상(23.8초). `quiz/`: 퀴즈 영상(21.2초)
- `confident/`: 직접 그리는 영상(15초). 게임 화면을 가짜 시계로 돌리면서 포인터 입력으로 그리고, 게임의 `grade()`로 낙하·채점까지 간다. `OUT=작업폴더 sh make.sh`면 `$OUT/confident.mp4`까지 나온다. 앞에 `HOOK=1`을 붙이면 후킹 강화판(10.9초)이다. 아래 합치기는 필요 없다
- 퀴즈는 `PART=1`이면 문제편(20.6초, 마지막 답을 댓글로 받음), `PART=2`면 정답편(9.3초), 안 붙이면 한 편짜리다. 소리만 고쳤으면 `node render.js sound`로 `a.pcm`만 다시 만든다
- `node render.js still 0 1 2` → `st/*.jpg`, `node render.js all` → `fr/%04d.jpg`와 소리 `a.pcm`(44100Hz, 16bit, 스테레오), `python3 sheet.py` → 확인용 모음 그림
- 합치기: `ffmpeg -y -framerate 60 -i fr/%04d.jpg -f s16le -ar 44100 -ac 2 -i a.pcm -af "volume=3dB,alimiter=limit=0.8:level=false:attack=2:release=50" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart OUT.mp4`

글자는 인스타·숏츠 화면에 가려지지 않게 1080×1920 기준 위 250, 아래 1600 안에 두고, y 1050 아래에서는 오른쪽 930을 넘기지 않는다. `quiz/`는 `FIT`이 장면 전체를 이 안으로 줄인다.

주의: 두 영상은 게임 `f6e6682` 판에 맞춰 만들었다. `quiz/render.js`는 그 판을 git에서 꺼내 쓴다. 그 뒤 `index.html`에 낙하 장면이 들어가면서 `FALL` 같은 이름이 겹쳐, 지금 판에 그대로 얹으면 오류가 난다. 새 영상은 게임의 `gradeOf`, `dropPlan`, `dropPaint`(2초 낙하), `paintMap(..., END())`(채점 지도)를 바로 쓰는 편이 쉽다.

예시 그림: `shapes.js`의 `cr`, `wob`과 `falling/reel.js`의 `RP`, `AP`, `BP`, `mkS`로 만든다. 지금 채점기로 `mkS(BP,0)`은 44.1%(여권 확인 부탁드립니다, 생존 5/7), `mkS(AP,.6)`은 40.4%(같은 판정, 생존 6/7)가 나온다.
