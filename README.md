# 노무사 1차 회독
개인 공부용 웹앱. 교재 그림과 문제, 공부 기록은 이 저장소에 올리지 않는다(기기와 구글드라이브에만 있다).
- index.html, app.js: 화면 / js/core.js: 기기 저장, 교재 묶음, 드라이브 / sw.js: 오프라인
- 교재 묶음 zip: `u/<단원>/meta.json`(id, sub, title, count, ord, ver, files), 자료 js, `p/*.jpg`. 선택: `backup.json`
- 앱을 고치면 sw.js의 SHELL 숫자를 올린다. 저장 이름(cpla1…)과 기록 형식은 바꾸지 않는다.
- old/: 2026-12 이전에 만들던 앱
