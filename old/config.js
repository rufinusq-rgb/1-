/**
 * CPLA 1차 4과목 통합 학습 웹 앱 설정 파일 (config.js) - v2
 *
 * Google Cloud Console 공개 웹 OAuth 2.0 클라이언트 ID만 포함합니다.
 * (Client Secret은 절대 브라우저 코드에 넣지 않습니다.)
 * 모든 파일은 Google Drive에만 저장되며 브라우저 저장소를 사용하지 않습니다.
 */
window.APP_CONFIG = {
  GOOGLE_CLIENT_ID: "224428141720-v1r224ikgc9to43deh6hbo763gebn2gj.apps.googleusercontent.com",

  // 기본 Google Drive 동기화 폴더명 (고정 정규 폴더)
  DRIVE_FOLDER_NAME: "CPLA_1차_학습앱",

  // 백업 하위 폴더명
  DRIVE_BACKUP_FOLDER_NAME: "backups",

  // drive.file: 앱 생성/저장 파일 관리
  // drive.readonly: 기존 Drive의 .pdf / .zip 파일(Flexcil 백업 등) 직접 읽기
  DRIVE_SCOPES: "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly",

  // 자동 저장 디바운스 시간 (ms)
  AUTO_SAVE_DEBOUNCE_MS: 1800,

  // 과목별 기본 일일 목표 문제 수
  DEFAULT_DAILY_TARGET: 20,

  // 앱 버전
  APP_VERSION: "2.2.0-option-b-drive-only"
};
