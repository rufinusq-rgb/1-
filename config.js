/**
 * CPLA 1차 4과목 통합 학습 웹 앱 설정 파일 (config.js)
 *
 * 배포(GitHub Pages / Vercel 등) 시 아래 GOOGLE_CLIENT_ID에 본인의
 * Google Cloud Console 웹 애플리케이션 OAuth 2.0 클라이언트 ID를 입력하세요.
 * (브라우저 localStorage를 전혀 사용하지 않으므로 코드 설정으로 유지합니다.)
 */
window.APP_CONFIG = {
  // 예: "123456789012-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com"
  GOOGLE_CLIENT_ID: "224428141720-v1r224ikgc9to43deh6hbo763gebn2gj.apps.googleusercontent.com",

  // 기본 Google Drive 동기화 폴더명 (고정 정규 폴더)
  DRIVE_FOLDER_NAME: "CPLA_1차_학습앱",

  // 백업 하위 폴더명
  DRIVE_BACKUP_FOLDER_NAME: "backups",

  // 기본 권장 스코프: 앱이 생성·선택한 파일만 접근 (최소 권한)
  // 기존 드라이브 PDF를 File ID로 직접 불러오려면 SETUP_GUIDE.md의 drive.readonly 안내 참고
  DRIVE_SCOPES: "https://www.googleapis.com/auth/drive.file",

  // 자동 저장 디바운스 시간 (ms)
  AUTO_SAVE_DEBOUNCE_MS: 1800,

  // 과목별 기본 일일 목표 문제 수
  DEFAULT_DAILY_TARGET: 20,

  // 앱 버전
  APP_VERSION: "1.0.0-option-b"
};
