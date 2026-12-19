# 공인노무사 1차 4과목 통합 학습 웹 앱 (Option B) 배포·연동 가이드

이 패키지는 **브라우저 저장소(`localStorage`, `IndexedDB`, `sessionStorage`)를 전혀 사용하지 않고**, Google Drive API(`CPLA_1차_학습앱/` 폴더)에만 학습 기록·문제·설정을 자동 동기화하는 정적 웹 앱입니다.

## 1. 파일 구성

- `index.html` — 메인 앱 화면 (PC/태블릿 분할 화면 + 모바일 하단 탭)
- `styles.css` — 반응형 스타일시트
- `config.js` — Google OAuth 2.0 Client ID 및 동기화 기본 설정 (배포 후 매번 입력하지 않도록 코드에 저장)
- `data/toc-labor1.js` — **2027 손승주 WIN 객관식 노동법 「법필문 I」** 검증 목차 + 나머지 3과목 편집 가능 기본 목차 + `[샘플 연습 지문]`
- `app.js` — Drive API 전용 자동 동기화, Anti-Wipe(초기화 방지), PDF.js 뷰어, 퀴즈·대시보드 엔진
- `SETUP_GUIDE.md` — 본 안내서

> 개인 문제 원문 파일(`json_노동법1.txt`, `json_노동법2.txt`)은 포함되어 있지 않습니다. 앱 상단의 **+ 문제 등록/가져오기**로 OCR 텍스트, JSON, CSV를 직접 추가하면 Drive에 자동 저장됩니다.

---

## 2. Google Cloud Console OAuth 2.0 설정

### 2-1. 프로젝트 생성 및 Google Drive API 활성화
1. [Google Cloud Console](https://console.cloud.google.com/) 접속 → 상단 프로젝트 선택 → **새 프로젝트** 생성 (예: `cpla-study-app`)
2. 왼쪽 메뉴 **API 및 서비스 → 라이브러리**
3. **Google Drive API** 검색 → **사용(Enable)** 클릭

### 2-2. OAuth 동의 화면 구성 (필수: 테스트 사용자 등록)
1. **API 및 서비스 → OAuth 동의 화면**
2. User Type: **외부(External)** 선택 → **만들기**
3. 앱 이름(예: `CPLA Study App`), 사용자 지원 이메일, 개발자 연락처 이메일 입력 후 저장
4. **범위(Scopes)** 단계: `.../auth/drive.file` 추가 (기존 드라이브 PDF를 File ID로 직접 읽고 싶다면 `.../auth/drive.readonly`도 선택적으로 추가)
5. **테스트 사용자(Test users)** 단계: **반드시 본인 Gmail 주소 추가** → 저장
   *(테스트 사용자를 추가하지 않으면 로그인 시 `액세스 차단됨(Error 403)` 오류가 발생합니다.)*

### 2-3. 웹 애플리케이션용 OAuth 클라이언트 ID 발급
1. **API 및 서비스 → 사용자 인증 정보 → + 사용자 인증 정보 만들기 → OAuth 클라이언트 ID**
2. 애플리케이션 유형: **웹 애플리케이션**
3. 이름: 예) `CPLA Study Web`
4. **승인된 자바스크립트 원본(Authorized JavaScript origins)**에 아래에서 배포할 **정확한 HTTPS 도메인**을 추가 (경로 없이 도메인만 입력):
   - GitHub Pages 예시: `https://본인아이디.github.io`
   - Vercel 예시: `https://본인프로젝트.vercel.app`
5. **만들기** 클릭 후 발급된 **클라이언트 ID**(`xxxx.apps.googleusercontent.com`) 복사

---

## 3. 무료 HTTPS 배포 (GitHub Pages 또는 Vercel)

### 방법 A: GitHub Pages (추천)
1. GitHub에서 새 저장소 생성 (예: `cpla-study-app`)
2. `config.js` 파일을 열어 `GOOGLE_CLIENT_ID`에 복사한 클라이언트 ID를 붙여넣고 저장합니다.
   ```js
   GOOGLE_CLIENT_ID: "여기에-발급받은-클라이언트ID.apps.googleusercontent.com",
   ```
3. 압축을 푼 폴더 안의 모든 파일(`index.html`, `styles.css`, `config.js`, `app.js`, `data/toc-labor1.js`, `SETUP_GUIDE.md`)을 저장소에 업로드(Commit/Push)
4. 저장소 **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` / `/ (root)` → **Save**
5. 약 1~2분 뒤 `https://본인아이디.github.io/cpla-study-app/` 주소로 폰·태블릿·PC 어디서든 접속 가능

### 방법 B: Vercel
1. [Vercel](https://vercel.com/) 로그인 → **Add New → Project**
2. 위 GitHub 저장소 연결 → Framework Preset: **Other** → **Deploy**
3. 발급된 `https://xxx.vercel.app` 주소를 Google Cloud Console의 **승인된 자바스크립트 원본**에 추가

---

## 4. Google Drive 자동 생성 폴더 구조

앱에서 **Drive 연결**을 누르면 Google Drive 내 가장 오래된 기존 `CPLA_1차_학습앱` 폴더를 찾아 재사용하며(중복 생성 방지), 없을 때만 새로 만듭니다.

```text
CPLA_1차_학습앱/
├── settings.json                 # 과목별 PDF fileId/파일명/오프셋, 일일 목표(20), 마지막 과목, 추가 단원
├── questions_labor1.json         # 노동법 I 문제
├── questions_civil.json          # 민법 문제
├── questions_social.json         # 사회보험법 문제
├── questions_mgmt.json           # 경영학개론 문제
├── progress_labor1.json          # 노동법 I 학습 기록
├── progress_civil.json           # 민법 학습 기록
├── progress_social.json          # 사회보험법 학습 기록
├── progress_mgmt.json            # 경영학개론 학습 기록
└── backups/
    └── progress_<과목>_YYYY-MM-DD.json   # 하루 1회 자동 일일 스냅샷
```

### 교재 PDF 연결 방법
- **권장 (`drive.file` 기본 권한)**: 앱 우측 PDF 패널에서 **로컬 PDF**로 파일을 한 번 연 뒤 **Drive에 연결** 버튼을 누르면 `CPLA_1차_학습앱/` 폴더에 업로드되고 `fileId`가 `settings.json`에 자동 저장됩니다.
- **선택 (`drive.readonly` 추가 시)**: 이미 Google Drive에 올려둔 PDF를 쓰고 싶다면 앱 **설정 → OAuth 권한 범위**에서 `drive.file + drive.readonly`를 선택하고 해당 파일의 `fileId`를 입력해 불러올 수 있습니다.
- 과목을 전환하면 이전 과목의 PDF를 메모리에서 즉시 해제(`destroy()`)해 스마트폰·태블릿에서 느려지지 않습니다.

---

## 5. 기록 초기화 방지(Anti-Wipe) 안전장치 및 복구 방법

1. **로드 우선 가드 (`hydrationState`)**
   - 앱을 열면 Drive에서 모든 파일을 먼저 읽어온 뒤(`hydrated`)에만 저장 버튼과 자동 저장이 활성화됩니다.
   - 네트워크 오류, 토큰 만료(401), JSON 파싱 오류 시 **즉시 중단하고 오류 배너**를 표시하며 빈 파일로 덮어쓰지 않습니다.
2. **최초 1회 생성 원칙**
   - `CPLA_1차_학습앱/` 폴더 안에 해당 파일이 **명시적으로 0건**일 때만 새 JSON 파일을 생성합니다.
3. **충돌 감지 다이얼로그**
   - 저장 직전 원격 파일의 `modifiedTime`과 기록 수를 비교합니다. 다른 기기(예: PC vs 아이패드)에서 먼저 수정된 기록이 있으면 저장을 멈추고 **드라이브 최신 기록 불러오기** / **현재 내용으로 덮어쓰기(백업 후)** 선택 창을 띄웁니다.
4. **자동 저장 + 이탈 경고**
   - 변경 후 약 1.8초 뒤 디바운스 자동 저장되며, 상단 상태 표시(`저장됨 · HH:MM` / `저장 중...` / `미저장 변경 있음`)와 **지금 저장** 버튼을 제공합니다. 미저장 상태로 탭을 닫으려 하면 브라우저 확인 창이 뜹니다.
5. **`backups/` 폴더에서 복구하기**
   - 앱 **설정 → 백업 복구 → 백업 목록 불러오기**를 눌러 원하는 날짜의 `progress_<과목>_YYYY-MM-DD.json` 옆 **복구** 버튼을 클릭하세요.
   - 충돌 시 덮어쓰기를 선택해도 직전 원격 파일이 `conflict_backup_<시각>_<파일명>`으로 자동 보관됩니다.

---

## 6. 단축키 및 사용 팁

- **PC / 태블릿 키보드**: `O` 또는 `1` (O), `X` 또는 `2` (X), `H` (△ 헷갈림 표시), `Enter` (다음 문제)
- **스마트폰 (<900px)**: 하단 탭으로 `퀴즈` / `교재 PDF` / `목차·대시보드`를 빠르게 전환
- **오프셋 보정**: 인쇄 쪽수와 PDF 페이지가 다를 때 PDF 상단 **오프셋** 칸에 차이(`PDF 페이지 - 인쇄 쪽수`)를 입력하면 목차·문제 클릭 시 정확한 페이지로 이동합니다.
