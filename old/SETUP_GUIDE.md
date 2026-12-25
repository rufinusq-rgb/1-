# 공인노무사 1차 4과목 통합 학습 웹 앱 v2 (Drive 전용) 안내서

v2는 **모든 파일을 Google Drive에서만 다루고 PC 다운로드가 전혀 필요 없도록** 업그레이드되었습니다.

## 1. v2 주요 변경사항
1. **`config.js` 사전 설정 완료**
   - 공개 웹 OAuth 2.0 Client ID(`224428141720-v1r224ikgc9to43deh6hbo763gebn2gj.apps.googleusercontent.com`)가 기본 내장되었습니다. (Client Secret 미포함)
   - `DRIVE_SCOPES`에 `drive.readonly`가 포함되어 Google Drive의 기존 `.pdf` 및 `.zip`(Flexcil 백업 등)을 앱에서 직접 읽을 수 있습니다.
2. **`드라이브 변환기` 탭 통합**
   - Google Drive 파일 브라우저에서 `.pdf` 또는 `.zip`을 선택해 메모리로 직접 엽니다. (ZIP 내부 PDF 선택 시 **JSZip**으로 메모리 해제, 300MB 초과 대용량 ZIP은 PC 브라우저 권장 경고 표시)
   - **법필문 I OCR PDF → `questions_labor1.json` 변환기** 내장:
     - 페이지 범위 선택(권장: `10~30` 먼저 테스트), 일시정지/취소, 진행률 표시
     - 인쇄 쪽수 ↔ PDF 오프셋으로 정확한 `법필문 I` 목차 자동 매핑
     - **노란 형광펜(강사풀이) 듀얼 감지**: PDF Highlight/Ink 주석 검사 + 캔버스 노란 픽셀 샘플링(민감도 조절 슬라이더) + 문항별 수동 토글 & `강사풀이만 보기` 필터
     - 안정적 ID(`l1-p{쪽수}-{해시}`)로 기존 Drive `questions_labor1.json`과 **자동 병합** (수동 수정, 검증된 O/X 정답, 해설, `progress_labor1.json` 안전 보존)
     - **구글 드라이브에 바로 저장 (`questions_labor1.json`)** 버튼 지원
3. **PDF 뷰어 직접 연결**
   - 우측 PDF 패널의 **드라이브에서 PDF 선택** 버튼으로 기존 Drive PDF(또는 ZIP 내부 PDF)를 과목에 바로 연결해 `settings.json`에 `fileId`와 오프셋을 자동 저장합니다.
4. **기존 안전장치 전부 유지**
   - 브라우저 영구 저장소 0 사용, `hydrationState` 로드 우선 가드, 충돌 감지 모달, `backups/` 일일 자동 백업, `json_노동법1.txt` / `json_노동법2.txt` 미포함.

## 2. GitHub Pages (`rufinusq-rgb/1-`) 빠른 업데이트 방법
1. `cpla-drive-study-app-v2.zip` 압축을 풉니다.
2. GitHub 저장소 `rufinusq-rgb/1-` → **Add file → Upload files**
3. 압축 해제된 폴더 안의 파일(`index.html`, `styles.css`, `config.js`, `app.js`, `data/toc-labor1.js`, `SETUP_GUIDE.md`)을 모두 드래그하여 덮어쓰기 업로드 후 **Commit changes**
4. 약 1~2분 뒤 배포 주소 새로고침(`Ctrl+F5` 또는 모바일 강력 새로고침) → 상단 `v2` 표시 확인 후 **Drive 연결** 클릭
5. *(최초 1회)* `drive.readonly` 권한이 추가되었으므로 Google 권한 동의 화면이 다시 뜨면 허용을 눌러주세요.
