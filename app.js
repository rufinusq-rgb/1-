/*
 * 공인노무사 1차 4과목 통합 학습 웹 앱 (Option B: Google Drive API 전용)
 * 핵심 원칙:
 *   1. 브라우저 영구 저장소(웹 스토리지, 인라인 DB 등) 미사용 — 순수 메모리 + Google Drive 동기화
 *   2. Anti-Wipe 로드 우선 가드(hydrationState === 'hydrated' 이전 저장 절대 차단)
 *   3. 저장 직전 원격 modifiedTime 충돌 검사 및 일일 자동 백업(backups/)
 *   4. 과목 전환 시 이전 PDF 인스턴스 destroy()로 모바일/태블릿 메모리 보호
 */
(function () {
  "use strict";

  const CFG = window.APP_CONFIG || {
    GOOGLE_CLIENT_ID: "",
    DRIVE_FOLDER_NAME: "CPLA_1차_학습앱",
    DRIVE_BACKUP_FOLDER_NAME: "backups",
    DRIVE_SCOPES: "https://www.googleapis.com/auth/drive.file",
    AUTO_SAVE_DEBOUNCE_MS: 1800,
    DEFAULT_DAILY_TARGET: 20
  };

  const SUBJECT_IDS = ["labor1", "civil", "social", "mgmt"];
  const SUBJECT_LABELS = {
    labor1: "노동법 I (법필문)",
    civil: "민법",
    social: "사회보험법",
    mgmt: "경영학개론"
  };

  // --- PDF.js Worker 설정 ---
  if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }

  // --- 전역 인메모리 상태 (브라우저 영구 저장소 사용 없음) ---
  const state = {
    activeSubject: "labor1",
    activeMode: "daily", // daily | rapid | wrong | dashboard
    wrongFilter: "wrong1", // wrong1 | wrong2 | unsure | srs
    selectedThemeFilter: null, // null or { chapterId, themeId, page }
    tocCollapsed: false,
    mobilePane: "paneStudy",

    // OAuth & Drive 동기화 상태
    clientId: CFG.GOOGLE_CLIENT_ID || "",
    scopes: CFG.DRIVE_SCOPES || "https://www.googleapis.com/auth/drive.file",
    accessToken: null,
    tokenExpiresAt: 0,
    tokenClient: null,
    driveFolderId: null,
    backupFolderId: null,
    hydrationState: "idle", // idle | loading | hydrated | error
    lastSyncTime: null,
    dirtyFiles: new Set(), // e.g. "settings", "progress:labor1", "questions:labor1"
    isSaving: false,
    autoSaveTimer: null,
    pendingConflict: null,

    // Drive 파일 메타데이터 (fileId, modifiedTime, remoteCount)
    fileMeta: {
      settings: null,
      questions: { labor1: null, civil: null, social: null, mgmt: null },
      progress: { labor1: null, civil: null, social: null, mgmt: null }
    },

    // 사용자 설정 (Drive settings.json)
    settings: {
      dailyTarget: CFG.DEFAULT_DAILY_TARGET || 20,
      lastActiveSubject: "labor1",
      pdfs: {
        labor1: { fileId: "", fileName: "", offset: 0 },
        civil: { fileId: "", fileName: "", offset: 0 },
        social: { fileId: "", fileName: "", offset: 0 },
        mgmt: { fileId: "", fileName: "", offset: 0 }
      },
      customTocAdditions: {
        labor1: [],
        civil: [],
        social: [],
        mgmt: []
      }
    },

    // 과목별 문제 Bank (초기 시드는 샘플 연습 지문)
    questions: {
      labor1: cloneDeep(window.SEED_QUESTIONS.labor1 || []),
      civil: cloneDeep(window.SEED_QUESTIONS.civil || []),
      social: cloneDeep(window.SEED_QUESTIONS.social || []),
      mgmt: cloneDeep(window.SEED_QUESTIONS.mgmt || [])
    },

    // 과목별 학습 기록 (Drive progress_<subj>.json)
    progress: {
      labor1: { attempts: {}, dailyHistory: {}, lastBackupDate: "" },
      civil: { attempts: {}, dailyHistory: {}, lastBackupDate: "" },
      social: { attempts: {}, dailyHistory: {}, lastBackupDate: "" },
      mgmt: { attempts: {}, dailyHistory: {}, lastBackupDate: "" }
    },

    // 퀴즈 세션 상태
    quizQueue: [],
    quizIndex: 0,
    quizAnswered: false,
    quizChosen: null,
    quizSessionSeed: "",

    // PDF 상태 (현재 과목 1개만 유지)
    pdf: {
      subjectId: null,
      doc: null,
      rawBytes: null,
      fileName: "",
      page: 1,
      numPages: 0,
      scale: 1.0,
      rendering: false,
      searchHits: []
    },

    // 목차 펼침 상태
    collapsedChapters: {}
  };

  // --- 유틸리티 ---
  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function timeHHMM(dateObj) {
    const d = dateObj || new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function escHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function showToast(msg, duration = 2400) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), duration);
  }

  function countAttempts(prog) {
    if (!prog || !prog.attempts) return 0;
    return Object.keys(prog.attempts).length;
  }

  function getTotalAnsweredCount(prog) {
    if (!prog || !prog.attempts) return 0;
    return Object.values(prog.attempts).reduce((sum, rec) => sum + (rec.total || 0), 0);
  }

  function getSubjectToc(subjectId) {
    const base = cloneDeep(window.TOC_DATA[subjectId]);
    const extras = (state.settings.customTocAdditions && state.settings.customTocAdditions[subjectId]) || [];
    extras.forEach((item) => {
      const ch = base.chapters.find((c) => c.id === item.chapterId);
      if (ch) {
        ch.themes.push({
          id: item.id,
          code: item.code,
          title: item.title,
          page: item.page
        });
      }
    });
    return base;
  }

  function flattenThemes(toc) {
    const out = [];
    toc.chapters.forEach((ch) => {
      ch.themes.forEach((th) => {
        out.push({ chapterId: ch.id, chapterTitle: ch.title, id: th.id, code: th.code, title: th.title, page: th.page, isChild: false });
        if (Array.isArray(th.children)) {
          th.children.forEach((c) => {
            out.push({ chapterId: ch.id, chapterTitle: ch.title, id: c.id, code: c.code, title: c.title, page: c.page, isChild: true });
          });
        }
      });
    });
    return out;
  }

  function getThemeLabel(subjectId, themeId) {
    const list = flattenThemes(getSubjectToc(subjectId));
    const found = list.find((t) => t.id === themeId);
    return found ? `${found.code} ${found.title}` : "기타 단원";
  }

  // --- 배너 및 동기화 UI ---
  function setBanner(type, message, actions = []) {
    const bar = document.getElementById("globalBanner");
    const msgEl = document.getElementById("globalBannerMsg");
    const actEl = document.getElementById("globalBannerActions");
    if (!bar || !msgEl || !actEl) return;
    if (!type || !message) {
      bar.className = "status-banner hidden";
      msgEl.innerHTML = "";
      actEl.innerHTML = "";
      return;
    }
    bar.className = `status-banner ${type}`;
    msgEl.innerHTML = message;
    actEl.innerHTML = "";
    actions.forEach((a) => {
      const btn = document.createElement("button");
      btn.className = `btn btn-xs ${a.primary ? "btn-primary" : ""}`;
      btn.textContent = a.label;
      btn.addEventListener("click", a.onClick);
      actEl.appendChild(btn);
    });
  }

  function updateSyncUI() {
    const pill = document.getElementById("syncStatusPill");
    const txt = document.getElementById("syncStatusText");
    const saveBtn = document.getElementById("btnManualSave");
    const badge = document.getElementById("hydrationBadge");
    const connectBtn = document.getElementById("btnDriveConnect");

    if (connectBtn) {
      connectBtn.textContent = state.accessToken ? "Drive 재연결" : "Drive 연결";
    }

    let pillCls = "sync-pill";
    let statusStr = "연결 대기 (미리보기)";
    let badgeText = "미리보기";
    let badgeCls = "chip";

    if (state.hydrationState === "loading") {
      pillCls += " saving";
      statusStr = "불러오는 중...";
      badgeText = "로딩 중";
      badgeCls = "chip primary";
    } else if (state.hydrationState === "error") {
      pillCls += " error";
      statusStr = "동기화 오류 · 보호됨";
      badgeText = "저장 차단됨";
      badgeCls = "chip bad";
    } else if (state.isSaving) {
      pillCls += " saving";
      statusStr = "저장 중...";
      badgeText = "동기화 중";
      badgeCls = "chip primary";
    } else if (state.hydrationState === "hydrated") {
      if (state.dirtyFiles.size > 0) {
        pillCls += " dirty";
        statusStr = "미저장 변경 있음";
        badgeText = "미저장";
        badgeCls = "chip warn";
      } else {
        pillCls += " saved";
        statusStr = state.lastSyncTime ? `저장됨 · ${timeHHMM(state.lastSyncTime)}` : "동기화됨";
        badgeText = "안전 연결됨";
        badgeCls = "chip ok";
      }
    }

    if (pill) pill.className = pillCls;
    if (txt) txt.textContent = statusStr;
    if (badge) {
      badge.textContent = badgeText;
      badge.className = badgeCls;
    }
    if (saveBtn) {
      saveBtn.disabled = !(state.hydrationState === "hydrated" && state.accessToken && !state.isSaving);
    }
  }

  // --- 미저장 변경 이탈 경고 ---
  window.addEventListener("beforeunload", (e) => {
    if (state.hydrationState === "hydrated" && state.dirtyFiles.size > 0) {
      e.preventDefault();
      e.returnValue = "저장되지 않은 학습 기록이 있습니다. 페이지를 떠나시겠습니까?";
    }
  });

  // --- Google Drive API 래퍼 ---
  async function driveFetch(url, options = {}) {
    if (!state.accessToken) throw new Error("AUTH_REQUIRED");
    const headers = Object.assign(
      { Authorization: `Bearer ${state.accessToken}` },
      options.headers || {}
    );
    const res = await fetch(url, Object.assign({}, options, { headers }));
    if (res.status === 401) {
      state.accessToken = null;
      throw new Error("AUTH_EXPIRED");
    }
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      const err = new Error(`DRIVE_HTTP_${res.status}: ${body.slice(0, 180)}`);
      err.status = res.status;
      throw err;
    }
    return res;
  }

  async function findOrCreateFolder(name, parentId = null) {
    let q = `name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    if (parentId) q += ` and '${parentId}' in parents`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&orderBy=createdTime%20asc&fields=files(id,name,createdTime)&pageSize=20`;
    const res = await driveFetch(url);
    const data = await res.json();
    if (Array.isArray(data.files) && data.files.length > 0) {
      // 항상 가장 먼저 생성된(정규) 폴더를 재사용 — 중복 생성 방지
      return data.files[0].id;
    }
    const meta = {
      name,
      mimeType: "application/vnd.google-apps.folder"
    };
    if (parentId) meta.parents = [parentId];
    const createRes = await driveFetch("https://www.googleapis.com/drive/v3/files?fields=id,name", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify(meta)
    });
    const created = await createRes.json();
    return created.id;
  }

  async function findExactFile(folderId, fileName) {
    const q = `name = '${fileName.replace(/'/g, "\\'")}' and '${folderId}' in parents and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime,size)&pageSize=10`;
    const res = await driveFetch(url);
    const data = await res.json();
    if (!Array.isArray(data.files)) throw new Error("INVALID_FILE_LIST_RESPONSE");
    return data.files.length > 0 ? data.files[0] : null;
  }

  async function downloadJsonFile(fileId) {
    const res = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`JSON_PARSE_ERROR:${fileId}`);
    }
  }

  async function getFileModifiedTime(fileId) {
    const res = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,modifiedTime,name`);
    return await res.json();
  }

  function buildMultipartBody(metadata, contentText, mimeType = "application/json") {
    const boundary = "-------cplaDriveBoundary" + Date.now();
    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      JSON.stringify(metadata) +
      `\r\n--${boundary}\r\n` +
      `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
      contentText +
      `\r\n--${boundary}--`;
    return {
      contentType: `multipart/related; boundary="${boundary}"`,
      body
    };
  }

  async function createJsonFile(folderId, fileName, dataObj) {
    const mp = buildMultipartBody(
      { name: fileName, parents: [folderId], mimeType: "application/json" },
      JSON.stringify(dataObj, null, 2)
    );
    const res = await driveFetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime",
      {
        method: "POST",
        headers: { "Content-Type": mp.contentType },
        body: mp.body
      }
    );
    return await res.json();
  }

  async function patchJsonFile(fileId, fileName, dataObj) {
    const mp = buildMultipartBody(
      { name: fileName, mimeType: "application/json" },
      JSON.stringify(dataObj, null, 2)
    );
    const res = await driveFetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,name,modifiedTime`,
      {
        method: "PATCH",
        headers: { "Content-Type": mp.contentType },
        body: mp.body
      }
    );
    return await res.json();
  }

  // --- Anti-Wipe 핵심: 전체 로드(Hydration) ---
  async function hydrateFromDrive() {
    if (!state.accessToken) return;
    state.hydrationState = "loading";
    setBanner("info", "Google Drive <code>CPLA_1차_학습앱/</code> 폴더에서 기존 기록을 안전하게 불러오는 중입니다...");
    updateSyncUI();

    try {
      state.driveFolderId = await findOrCreateFolder(CFG.DRIVE_FOLDER_NAME);
      state.backupFolderId = await findOrCreateFolder(CFG.DRIVE_BACKUP_FOLDER_NAME, state.driveFolderId);

      // 1) settings.json
      const settingsMeta = await findExactFile(state.driveFolderId, "settings.json");
      if (settingsMeta) {
        const remoteSettings = await downloadJsonFile(settingsMeta.id);
        state.settings = Object.assign({}, state.settings, remoteSettings);
        state.settings.pdfs = Object.assign(
          { labor1: { fileId: "", fileName: "", offset: 0 }, civil: { fileId: "", fileName: "", offset: 0 }, social: { fileId: "", fileName: "", offset: 0 }, mgmt: { fileId: "", fileName: "", offset: 0 } },
          remoteSettings.pdfs || {}
        );
        state.settings.customTocAdditions = Object.assign(
          { labor1: [], civil: [], social: [], mgmt: [] },
          remoteSettings.customTocAdditions || {}
        );
        state.fileMeta.settings = { id: settingsMeta.id, modifiedTime: settingsMeta.modifiedTime };
      } else {
        // 명시적으로 0건일 때만 초기 파일 생성
        const created = await createJsonFile(state.driveFolderId, "settings.json", state.settings);
        state.fileMeta.settings = { id: created.id, modifiedTime: created.modifiedTime };
      }

      // 2) 과목별 questions & progress
      for (const sid of SUBJECT_IDS) {
        const qName = `questions_${sid}.json`;
        const qMeta = await findExactFile(state.driveFolderId, qName);
        if (qMeta) {
          const remoteQ = await downloadJsonFile(qMeta.id);
          if (!Array.isArray(remoteQ)) throw new Error(`INVALID_QUESTIONS_FORMAT:${qName}`);
          state.questions[sid] = remoteQ;
          state.fileMeta.questions[sid] = { id: qMeta.id, modifiedTime: qMeta.modifiedTime, count: remoteQ.length };
        } else {
          const created = await createJsonFile(state.driveFolderId, qName, state.questions[sid]);
          state.fileMeta.questions[sid] = { id: created.id, modifiedTime: created.modifiedTime, count: state.questions[sid].length };
        }

        const pName = `progress_${sid}.json`;
        const pMeta = await findExactFile(state.driveFolderId, pName);
        if (pMeta) {
          const remoteP = await downloadJsonFile(pMeta.id);
          if (!remoteP || typeof remoteP !== "object") throw new Error(`INVALID_PROGRESS_FORMAT:${pName}`);
          state.progress[sid] = {
            attempts: remoteP.attempts || {},
            dailyHistory: remoteP.dailyHistory || {},
            lastBackupDate: remoteP.lastBackupDate || ""
          };
          state.fileMeta.progress[sid] = {
            id: pMeta.id,
            modifiedTime: pMeta.modifiedTime,
            count: getTotalAnsweredCount(state.progress[sid])
          };
        } else {
          const created = await createJsonFile(state.driveFolderId, pName, state.progress[sid]);
          state.fileMeta.progress[sid] = {
            id: created.id,
            modifiedTime: created.modifiedTime,
            count: getTotalAnsweredCount(state.progress[sid])
          };
        }
      }

      if (state.settings.lastActiveSubject && SUBJECT_IDS.includes(state.settings.lastActiveSubject)) {
        state.activeSubject = state.settings.lastActiveSubject;
      }

      state.hydrationState = "hydrated";
      state.dirtyFiles.clear();
      state.lastSyncTime = new Date();
      setBanner(null, "");
      updateSyncUI();
      showToast("Google Drive 기록 불러오기 완료");
      rebuildQuizQueue(true);
      renderAll();

      // 연결된 Drive PDF가 있으면 자동 로드 시도
      const activePdfMeta = state.settings.pdfs[state.activeSubject];
      if (activePdfMeta && activePdfMeta.fileId) {
        loadPdfFromDrive(activePdfMeta.fileId, activePdfMeta.fileName);
      }
    } catch (err) {
      console.error("Hydration failed (Anti-Wipe stopped):", err);
      state.hydrationState = "error";
      updateSyncUI();
      const reason =
        err.message === "AUTH_EXPIRED"
          ? "로그인 토큰이 만료되었습니다."
          : err.message.startsWith("JSON_PARSE_ERROR")
            ? "드라이브 파일 JSON 파싱 오류입니다. 원본 보호를 위해 덮어쓰기를 차단했습니다."
            : `오류 상세: ${err.message}`;
      setBanner(
        "error",
        `<strong>[데이터 보호 중단]</strong> Google Drive에서 기록을 불러오지 못해 자동 저장이 차단되었습니다. 빈 파일로 덮어쓰지 않습니다. (${escHtml(reason)})`,
        [
          { label: "다시 불러오기", primary: true, onClick: () => hydrateFromDrive() },
          { label: "재로그인", onClick: () => requestDriveAuth(true) }
        ]
      );
    }
  }

  // --- Anti-Wipe 핵심: 변경 표시 & 디바운스 저장 ---
  function markDirty(key) {
    state.dirtyFiles.add(key);
    updateSyncUI();
    if (state.hydrationState !== "hydrated" || !state.accessToken) return;
    clearTimeout(state.autoSaveTimer);
    state.autoSaveTimer = setTimeout(() => {
      flushDirtyFiles();
    }, CFG.AUTO_SAVE_DEBOUNCE_MS || 1800);
  }

  async function saveSingleFileWithConflictCheck(key, fileName, payload, metaObj, isProgress, sid, skipConflictCheck = false) {
    if (!metaObj || !metaObj.id) {
      const created = await createJsonFile(state.driveFolderId, fileName, payload);
      return { id: created.id, modifiedTime: created.modifiedTime, count: isProgress ? getTotalAnsweredCount(payload) : undefined };
    }

    if (!skipConflictCheck) {
      const remoteInfo = await getFileModifiedTime(metaObj.id);
      if (remoteInfo.modifiedTime && metaObj.modifiedTime && remoteInfo.modifiedTime !== metaObj.modifiedTime) {
        const remoteJson = await downloadJsonFile(metaObj.id);
        const remoteCount = isProgress ? getTotalAnsweredCount(remoteJson) : Array.isArray(remoteJson) ? remoteJson.length : 0;
        const localCount = isProgress ? getTotalAnsweredCount(payload) : Array.isArray(payload) ? payload.length : 0;
        // 원격이 더 최신이면 충돌 모달 띄우기 (덮어쓰기 절대 금지)
        openConflictModal({
          key,
          fileName,
          sid,
          isProgress,
          remoteTime: remoteInfo.modifiedTime,
          localTime: metaObj.modifiedTime,
          remoteCount,
          localCount,
          remoteJson,
          localJson: payload,
          metaObj
        });
        return null;
      }
    }

    const updated = await patchJsonFile(metaObj.id, fileName, payload);
    const newCount = isProgress ? getTotalAnsweredCount(payload) : Array.isArray(payload) ? payload.length : undefined;

    // 하루 1회 자동 백업 (진행량이 늘었을 때)
    if (isProgress && sid && state.backupFolderId) {
      const today = todayStr();
      const prevCount = metaObj.count || 0;
      if (state.progress[sid].lastBackupDate !== today && newCount >= prevCount && newCount > 0) {
        try {
          const bkName = `progress_${sid}_${today}.json`;
          const existingBk = await findExactFile(state.backupFolderId, bkName);
          if (existingBk) {
            await patchJsonFile(existingBk.id, bkName, payload);
          } else {
            await createJsonFile(state.backupFolderId, bkName, payload);
          }
          state.progress[sid].lastBackupDate = today;
        } catch (bkErr) {
          console.warn("Daily backup warning:", bkErr);
        }
      }
    }

    return { id: updated.id, modifiedTime: updated.modifiedTime, count: newCount };
  }

  async function flushDirtyFiles(skipConflictCheck = false) {
    // STRICT ANTI-WIPE GUARD
    if (state.hydrationState !== "hydrated") {
      showToast("드라이브 로드 완료 전에는 저장할 수 없습니다.");
      return;
    }
    if (!state.accessToken || state.isSaving || state.dirtyFiles.size === 0) return;

    state.isSaving = true;
    updateSyncUI();
    const keys = Array.from(state.dirtyFiles);

    try {
      for (const key of keys) {
        let updatedMeta = null;
        if (key === "settings") {
          updatedMeta = await saveSingleFileWithConflictCheck(
            key, "settings.json", state.settings, state.fileMeta.settings, false, null, skipConflictCheck
          );
          if (updatedMeta) state.fileMeta.settings = updatedMeta;
        } else if (key.startsWith("questions:")) {
          const sid = key.split(":")[1];
          updatedMeta = await saveSingleFileWithConflictCheck(
            key, `questions_${sid}.json`, state.questions[sid], state.fileMeta.questions[sid], false, sid, skipConflictCheck
          );
          if (updatedMeta) state.fileMeta.questions[sid] = updatedMeta;
        } else if (key.startsWith("progress:")) {
          const sid = key.split(":")[1];
          updatedMeta = await saveSingleFileWithConflictCheck(
            key, `progress_${sid}.json`, state.progress[sid], state.fileMeta.progress[sid], true, sid, skipConflictCheck
          );
          if (updatedMeta) state.fileMeta.progress[sid] = updatedMeta;
        }

        if (updatedMeta === null) {
          // 충돌 모달이 열림 — 저장 일시 중지
          state.isSaving = false;
          updateSyncUI();
          return;
        }
        state.dirtyFiles.delete(key);
      }
      state.lastSyncTime = new Date();
      setBanner(null, "");
    } catch (err) {
      console.error("Save failed:", err);
      if (err.message === "AUTH_EXPIRED") {
        setBanner(
          "error",
          "<strong>로그인 만료:</strong> 변경사항이 메모리에 안전하게 보관 중입니다. 재로그인 후 <strong>지금 저장</strong>을 눌러주세요.",
          [{ label: "재로그인", primary: true, onClick: () => requestDriveAuth(true) }]
        );
      } else {
        setBanner(
          "warn",
          `저장 중 오류가 발생했습니다(${escHtml(err.message)}). 변경사항은 메모리에 유지됩니다.`,
          [{ label: "다시 저장", primary: true, onClick: () => flushDirtyFiles() }]
        );
      }
    } finally {
      state.isSaving = false;
      updateSyncUI();
    }
  }

  function openConflictModal(conflict) {
    state.pendingConflict = conflict;
    document.getElementById("conflictMessage").textContent =
      `다른 기기나 탭에서 '${conflict.fileName}' 파일이 먼저 수정되었습니다. 데이터 손실 방지를 위해 처리 방법을 선택하세요.`;
    document.getElementById("conflictDetail").textContent =
      `파일: ${conflict.fileName}\n` +
      `원격 수정시각: ${conflict.remoteTime} (기록 ${conflict.remoteCount}개)\n` +
      `현재 탭 기준시각: ${conflict.localTime} (기록 ${conflict.localCount}개)`;
    openModal("modalConflict");
  }

  async function resolveConflictPull() {
    const c = state.pendingConflict;
    if (!c) return;
    if (c.key === "settings") {
      state.settings = Object.assign({}, state.settings, c.remoteJson);
      state.fileMeta.settings = { id: c.metaObj.id, modifiedTime: c.remoteTime };
    } else if (c.isProgress) {
      state.progress[c.sid] = {
        attempts: c.remoteJson.attempts || {},
        dailyHistory: c.remoteJson.dailyHistory || {},
        lastBackupDate: c.remoteJson.lastBackupDate || ""
      };
      state.fileMeta.progress[c.sid] = { id: c.metaObj.id, modifiedTime: c.remoteTime, count: c.remoteCount };
    } else if (c.key.startsWith("questions:")) {
      state.questions[c.sid] = Array.isArray(c.remoteJson) ? c.remoteJson : state.questions[c.sid];
      state.fileMeta.questions[c.sid] = { id: c.metaObj.id, modifiedTime: c.remoteTime, count: c.remoteCount };
    }
    state.dirtyFiles.delete(c.key);
    state.pendingConflict = null;
    closeModal("modalConflict");
    updateSyncUI();
    renderAll();
    showToast("드라이브 최신 기록을 불러왔습니다.");
  }

  async function resolveConflictOverwrite() {
    const c = state.pendingConflict;
    if (!c) return;
    try {
      // 덮어쓰기 전에 원격 원본을 backups/에 즉시 스냅샷 백업
      if (state.backupFolderId) {
        const stamp = new Date().toISOString().replace(/[:.]/g, "-");
        await createJsonFile(state.backupFolderId, `conflict_backup_${stamp}_${c.fileName}`, c.remoteJson);
      }
      state.pendingConflict = null;
      closeModal("modalConflict");
      await flushDirtyFiles(true);
      showToast("원격 백업 후 현재 내용으로 덮어썼습니다.");
    } catch (e) {
      showToast("백업/덮어쓰기 실패: " + e.message);
    }
  }

  // --- GIS OAuth 2.0 인증 ---
  function initTokenClient() {
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      return false;
    }
    if (!state.clientId) return false;
    state.tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: state.clientId,
      scope: state.scopes,
      callback: (resp) => {
        if (resp.error) {
          setBanner("error", `Google 인증 실패: ${escHtml(resp.error)}`);
          return;
        }
        state.accessToken = resp.access_token;
        state.tokenExpiresAt = Date.now() + (resp.expires_in || 3500) * 1000;
        hydrateFromDrive();
      }
    });
    return true;
  }

  function requestDriveAuth(forceConsent = false) {
    if (!state.clientId) {
      openSettingsModal();
      showToast("먼저 Google OAuth Client ID를 입력하세요.");
      return;
    }
    if (!initTokenClient()) {
      setBanner(
        "warn",
        "Google 로그인 스크립트(GIS)를 불러오지 못했습니다. 배포된 HTTPS 주소에서 접속 중인지 또는 네트워크를 확인하세요."
      );
      return;
    }
    state.tokenClient.requestAccessToken({ prompt: forceConsent ? "consent" : "" });
  }

  // --- 오늘의 20문제 (균등 배분 · 날짜 시드) ---
  function buildDailyQueue(subjectId) {
    const qs = state.questions[subjectId] || [];
    const target = Number(state.settings.dailyTarget) || 20;
    if (qs.length === 0) return [];
    const rng = mulberry32(hashSeed(`${todayStr()}::${subjectId}`));
    const prog = state.progress[subjectId].attempts || {};

    // 챕터별 버킷 분류
    const buckets = {};
    qs.forEach((q) => {
      const key = q.chapterId || "misc";
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(q);
    });

    // 각 버킷 내부: 미풀이/오답률 높은 순 + 날짜 시드 약한 셔플
    Object.values(buckets).forEach((arr) => {
      arr.sort((a, b) => {
        const ra = prog[a.id];
        const rb = prog[b.id];
        const scoreA = ra ? (ra.wrong > 0 ? 1 : 0) + (ra.unsure ? 0.5 : 0) - (ra.correct / Math.max(1, ra.total)) * 0.4 : 1.5;
        const scoreB = rb ? (rb.wrong > 0 ? 1 : 0) + (rb.unsure ? 0.5 : 0) - (rb.correct / Math.max(1, rb.total)) * 0.4 : 1.5;
        if (Math.abs(scoreB - scoreA) > 0.05) return scoreB - scoreA;
        return rng() - 0.5;
      });
    });

    // 라운드로빈으로 균등 추출
    const keys = Object.keys(buckets).sort();
    const out = [];
    let round = 0;
    while (out.length < Math.min(target, qs.length)) {
      let added = false;
      for (const k of keys) {
        if (round < buckets[k].length) {
          out.push(buckets[k][round]);
          added = true;
          if (out.length >= target) break;
        }
      }
      if (!added) break;
      round++;
    }
    return out;
  }

  function buildWrongQueue(subjectId, filterType) {
    const qs = state.questions[subjectId] || [];
    const attempts = state.progress[subjectId].attempts || {};
    const now = Date.now();
    return qs.filter((q) => {
      const r = attempts[q.id];
      if (!r) return false;
      if (filterType === "wrong1") return (r.wrong || 0) >= 1;
      if (filterType === "wrong2") return (r.wrong || 0) >= 2;
      if (filterType === "unsure") return !!r.unsure;
      if (filterType === "srs") return r.nextReviewAt && r.nextReviewAt <= now;
      return false;
    });
  }

  function rebuildQuizQueue(resetIdx = true) {
    const sid = state.activeSubject;
    let list = [];
    if (state.selectedThemeFilter) {
      list = (state.questions[sid] || []).filter((q) => q.themeId === state.selectedThemeFilter.themeId);
    } else if (state.activeMode === "daily") {
      list = buildDailyQueue(sid);
    } else if (state.activeMode === "rapid") {
      const rng = mulberry32(hashSeed(`rapid::${todayStr()}::${sid}`));
      list = cloneDeep(state.questions[sid] || []).sort(() => rng() - 0.5);
    } else if (state.activeMode === "wrong") {
      list = buildWrongQueue(sid, state.wrongFilter);
    }
    state.quizQueue = list;
    if (resetIdx) {
      state.quizIndex = 0;
      state.quizAnswered = false;
      state.quizChosen = null;
    }
  }

  function recordAnswer(question, choice) {
    if (!question || state.quizAnswered) return;
    const sid = state.activeSubject;
    const isCorrect = choice === question.answer;
    state.quizAnswered = true;
    state.quizChosen = choice;

    const prog = state.progress[sid];
    const prev = prog.attempts[question.id] || {
      total: 0,
      correct: 0,
      wrong: 0,
      unsure: false,
      streak: 0,
      lastAnsweredAt: 0,
      nextReviewAt: 0
    };
    prev.total += 1;
    if (isCorrect) {
      prev.correct += 1;
      prev.streak += 1;
      const days = [1, 3, 7, 14, 30][Math.min(prev.streak - 1, 4)];
      prev.nextReviewAt = Date.now() + days * 86400000;
    } else {
      prev.wrong += 1;
      prev.streak = 0;
      prev.nextReviewAt = Date.now() + 86400000; // 내일 복습 도래
    }
    prev.lastAnsweredAt = Date.now();
    prog.attempts[question.id] = prev;

    const t = todayStr();
    if (!prog.dailyHistory[t]) prog.dailyHistory[t] = { solved: 0, correct: 0 };
    prog.dailyHistory[t].solved += 1;
    if (isCorrect) prog.dailyHistory[t].correct += 1;

    markDirty(`progress:${sid}`);
    renderSubjectTabs();
    renderStudyPane();
    renderTocPane();
  }

  function toggleUnsure(questionId) {
    const sid = state.activeSubject;
    const prog = state.progress[sid];
    const prev = prog.attempts[questionId] || {
      total: 0,
      correct: 0,
      wrong: 0,
      unsure: false,
      streak: 0,
      lastAnsweredAt: 0,
      nextReviewAt: Date.now() + 86400000
    };
    prev.unsure = !prev.unsure;
    prog.attempts[questionId] = prev;
    markDirty(`progress:${sid}`);
    showToast(prev.unsure ? "△ 헷갈림으로 표시했습니다" : "△ 헷갈림 표시 해제");
    renderStudyPane();
  }

  function goNextQuestion() {
    if (state.quizQueue.length === 0) return;
    if (state.quizIndex < state.quizQueue.length - 1) {
      state.quizIndex += 1;
    } else {
      state.quizIndex = 0;
      showToast("한 바퀴 완료! 처음부터 다시 복습합니다.");
    }
    state.quizAnswered = false;
    state.quizChosen = null;
    renderStudyPane();
  }

  // --- PDF.js 뷰어 (현재 과목 1개만 유지) ---
  async function destroyActivePdf() {
    if (state.pdf.doc) {
      try {
        await state.pdf.doc.destroy();
      } catch (e) { /* ignore */ }
    }
    state.pdf.doc = null;
    state.pdf.rawBytes = null;
    state.pdf.numPages = 0;
    state.pdf.page = 1;
    state.pdf.searchHits = [];
    const resEl = document.getElementById("pdfSearchResults");
    if (resEl) {
      resEl.innerHTML = "";
      resEl.classList.add("hidden");
    }
    updatePdfControls();
  }

  function updatePdfControls() {
    const hasDoc = !!state.pdf.doc;
    document.getElementById("pdfFileLabel").textContent = hasDoc ? state.pdf.fileName : "PDF 미연결";
    document.getElementById("btnPdfPrev").disabled = !hasDoc || state.pdf.page <= 1;
    document.getElementById("btnPdfNext").disabled = !hasDoc || state.pdf.page >= state.pdf.numPages;
    const pageIn = document.getElementById("pdfPageInput");
    pageIn.disabled = !hasDoc;
    pageIn.value = hasDoc ? state.pdf.page : 1;
    pageIn.max = hasDoc ? state.pdf.numPages : 1;
    document.getElementById("pdfTotalPages").textContent = hasDoc ? `/ ${state.pdf.numPages}` : "/ -";
    document.getElementById("btnPdfZoomOut").disabled = !hasDoc;
    document.getElementById("btnPdfZoomIn").disabled = !hasDoc;
    document.getElementById("pdfZoomLabel").textContent = `${Math.round(state.pdf.scale * 100)}%`;
    document.getElementById("btnPdfSearch").disabled = !hasDoc;
    document.getElementById("btnPdfUploadDrive").disabled = !(state.pdf.rawBytes && state.accessToken && state.hydrationState === "hydrated");
    document.getElementById("pdfOffsetInput").value = (state.settings.pdfs[state.activeSubject]?.offset) || 0;
  }

  async function loadPdfFromBytes(bytes, fileName) {
    if (!window.pdfjsLib) {
      showToast("PDF.js 라이브러리가 로드되지 않았습니다.");
      return;
    }
    await destroyActivePdf();
    state.pdf.subjectId = state.activeSubject;
    state.pdf.rawBytes = bytes;
    state.pdf.fileName = fileName || "교재.pdf";
    const loadingTask = window.pdfjsLib.getDocument({ data: bytes.slice(0) });
    const doc = await loadingTask.promise;
    state.pdf.doc = doc;
    state.pdf.numPages = doc.numPages;
    state.pdf.page = 1;
    updatePdfControls();
    await renderPdfPage();
  }

  async function loadPdfFromDrive(fileId, fileName) {
    if (!fileId || !state.accessToken) return;
    try {
      showToast("Google Drive에서 현재 과목 PDF 불러오는 중...");
      const res = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
      const buf = await res.arrayBuffer();
      await loadPdfFromBytes(new Uint8Array(buf), fileName || "Drive교재.pdf");
      showToast("PDF 로드 완료");
    } catch (e) {
      showToast("Drive PDF 불러오기 실패: " + e.message);
      renderPdfEmptyState();
    }
  }

  async function uploadCurrentPdfToDrive() {
    if (!state.pdf.rawBytes || !state.accessToken || !state.driveFolderId) {
      showToast("Google Drive 연결 및 로컬 PDF 선택이 필요합니다.");
      return;
    }
    try {
      showToast("PDF를 Google Drive 앱 폴더에 업로드 중...");
      const sid = state.activeSubject;
      const targetName = `${sid}_${state.pdf.fileName}`;
      const existing = await findExactFile(state.driveFolderId, targetName);
      const boundary = "-------cplaPdfBoundary" + Date.now();
      const meta = existing ? { name: targetName } : { name: targetName, parents: [state.driveFolderId] };
      const headerPart = new TextEncoder().encode(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`
      );
      const footerPart = new TextEncoder().encode(`\r\n--${boundary}--`);
      const blob = new Blob([headerPart, state.pdf.rawBytes, footerPart], {
        type: `multipart/related; boundary="${boundary}"`
      });
      const url = existing
        ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id,name`
        : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name";
      const res = await driveFetch(url, {
        method: existing ? "PATCH" : "POST",
        headers: { "Content-Type": `multipart/related; boundary="${boundary}"` },
        body: blob
      });
      const result = await res.json();
      state.settings.pdfs[sid] = {
        fileId: result.id,
        fileName: state.pdf.fileName,
        offset: Number(document.getElementById("pdfOffsetInput").value) || 0
      };
      markDirty("settings");
      updatePdfControls();
      showToast(`Drive 연결 완료 (${result.name})`);
    } catch (e) {
      showToast("PDF 업로드 실패: " + e.message);
    }
  }

  function renderPdfEmptyState() {
    const vp = document.getElementById("pdfViewport");
    if (!vp) return;
    vp.innerHTML = `
      <div class="pdf-empty">
        <h3>${escHtml(SUBJECT_LABELS[state.activeSubject])} PDF가 연결되지 않았습니다</h3>
        <p>메모리 절약을 위해 현재 선택한 과목의 PDF만 로드합니다. Google Drive에 저장된 PDF를 불러오거나 로컬 PDF를 선택하세요.</p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <label class="btn btn-primary btn-sm" style="cursor:pointer;">
            로컬 PDF 선택
            <input id="pdfLocalFileInputEmptyDyn" type="file" accept="application/pdf" class="hidden" />
          </label>
          <button id="btnPdfLoadByIdEmptyDyn" class="btn btn-sm">Drive File ID로 불러오기</button>
        </div>
      </div>
    `;
    const fileIn = document.getElementById("pdfLocalFileInputEmptyDyn");
    if (fileIn) fileIn.addEventListener("change", handleLocalPdfFileChange);
    const idBtn = document.getElementById("btnPdfLoadByIdEmptyDyn");
    if (idBtn) idBtn.addEventListener("click", openSettingsModal);
  }

  async function renderPdfPage() {
    if (!state.pdf.doc || state.pdf.rendering) return;
    state.pdf.rendering = true;
    try {
      const page = await state.pdf.doc.getPage(state.pdf.page);
      const vp = document.getElementById("pdfViewport");
      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = Math.max(0.5, Math.min(2.2, ((vp.clientWidth - 36) / baseViewport.width) * state.pdf.scale));
      const viewport = page.getViewport({ scale: fitScale });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: ctx, viewport }).promise;
      vp.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "pdf-canvas-wrap";
      wrap.appendChild(canvas);
      vp.appendChild(wrap);
    } catch (e) {
      console.error(e);
    } finally {
      state.pdf.rendering = false;
      updatePdfControls();
    }
  }

  function jumpToPrintedPage(printedPage) {
    const offset = Number(state.settings.pdfs[state.activeSubject]?.offset) || 0;
    const pdfPage = Math.max(1, printedPage + offset);
    if (!state.pdf.doc) {
      showToast(`인쇄 p.${printedPage} (PDF p.${pdfPage}) — PDF를 연결하면 바로 이동합니다.`);
      return;
    }
    state.pdf.page = Math.min(state.pdf.numPages, pdfPage);
    renderPdfPage();
    if (window.innerWidth < 900) switchMobilePane("panePdf");
  }

  async function searchActivePdf() {
    const kw = document.getElementById("pdfSearchInput").value.trim().toLowerCase();
    const resEl = document.getElementById("pdfSearchResults");
    if (!kw || !state.pdf.doc) {
      resEl.classList.add("hidden");
      return;
    }
    resEl.classList.remove("hidden");
    resEl.innerHTML = `<div class="muted" style="font-size:12px;padding:6px;">텍스트 레이어 검색 중...</div>`;
    const hits = [];
    for (let p = 1; p <= state.pdf.numPages && hits.length < 30; p++) {
      const page = await state.pdf.doc.getPage(p);
      const tc = await page.getTextContent();
      const text = tc.items.map((it) => it.str).join(" ");
      const idx = text.toLowerCase().indexOf(kw);
      if (idx !== -1) {
        const snippet = text.slice(Math.max(0, idx - 25), idx + kw.length + 35);
        hits.push({ page: p, snippet });
      }
    }
    if (hits.length === 0) {
      resEl.innerHTML = `<div class="muted" style="font-size:12px;padding:6px;">검색 결과가 없습니다 (스캔 이미지 PDF는 OCR 처리가 필요합니다).</div>`;
      return;
    }
    resEl.innerHTML = hits
      .map(
        (h) =>
          `<div class="pdf-result-row" data-pdf-page="${h.page}"><strong>PDF p.${h.page}</strong>${escHtml(h.snippet)}...</div>`
      )
      .join("");
    resEl.querySelectorAll(".pdf-result-row").forEach((row) => {
      row.addEventListener("click", () => {
        state.pdf.page = Number(row.dataset.pdfPage);
        renderPdfPage();
      });
    });
  }

  async function handleLocalPdfFileChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    await loadPdfFromBytes(new Uint8Array(buf), file.name);
    showToast(`${file.name} 로드 완료`);
    e.target.value = "";
  }

  // --- 렌더링 함수 ---
  function renderSubjectTabs() {
    const box = document.getElementById("subjectTabs");
    box.innerHTML = SUBJECT_IDS.map((sid) => {
      const prog = state.progress[sid].attempts || {};
      const totals = Object.values(prog).reduce(
        (a, r) => ({ t: a.t + (r.total || 0), c: a.c + (r.correct || 0) }),
        { t: 0, c: 0 }
      );
      const acc = totals.t > 0 ? `${Math.round((totals.c / totals.t) * 100)}%` : "-";
      return `<button class="subject-tab ${state.activeSubject === sid ? "active" : ""}" data-subject="${sid}">
        <span>${escHtml(SUBJECT_LABELS[sid])}</span>
        <span class="tab-stat">${acc}</span>
      </button>`;
    }).join("");
    box.querySelectorAll(".subject-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchSubject(btn.dataset.subject));
    });
  }

  function renderTocPane() {
    const toc = getSubjectToc(state.activeSubject);
    const qs = state.questions[state.activeSubject] || [];
    const attempts = state.progress[state.activeSubject].attempts || {};
    document.getElementById("tocPaneTitle").textContent = `${toc.shortLabel} 목차`;

    const countByTheme = {};
    const accByTheme = {};
    qs.forEach((q) => {
      countByTheme[q.themeId] = (countByTheme[q.themeId] || 0) + 1;
      const r = attempts[q.id];
      if (r && r.total > 0) {
        if (!accByTheme[q.themeId]) accByTheme[q.themeId] = { t: 0, c: 0 };
        accByTheme[q.themeId].t += r.total;
        accByTheme[q.themeId].c += r.correct;
      }
    });

    let html = `<div class="toc-book"><strong>${escHtml(toc.bookTitle)}</strong><br/>클릭하면 PDF 이동 및 해당 단원 문제 필터링</div>`;
    html += `<div class="toc-item ${!state.selectedThemeFilter ? "active" : ""}" id="tocFilterAll" style="margin-bottom:8px;">
      <span class="toc-item-label">전체 보기 (모든 단원)</span>
      <span class="toc-item-meta">${qs.length}문항</span>
    </div>`;

    toc.chapters.forEach((ch) => {
      const chQs = qs.filter((q) => q.chapterId === ch.id);
      const chTotals = chQs.reduce(
        (acc, q) => {
          const r = attempts[q.id];
          if (r) { acc.t += r.total || 0; acc.c += r.correct || 0; }
          return acc;
        },
        { t: 0, c: 0 }
      );
      const chAcc = chTotals.t > 0 ? `${Math.round((chTotals.c / chTotals.t) * 100)}%` : `${chQs.length}문항`;
      const isCol = !!state.collapsedChapters[ch.id];

      html += `<div class="toc-chapter">
        <div class="toc-chapter-head" data-ch-toggle="${ch.id}">
          <span>${isCol ? "▸" : "▾"} ${escHtml(ch.title)}</span>
          <span class="acc">${chAcc}</span>
        </div>`;

      if (!isCol) {
        html += `<div class="toc-themes">`;
        ch.themes.forEach((th) => {
          const active = state.selectedThemeFilter && state.selectedThemeFilter.themeId === th.id;
          const cnt = countByTheme[th.id] || 0;
          const st = accByTheme[th.id];
          const meta = st ? `${Math.round((st.c / st.t) * 100)}% · p.${th.page}` : `${cnt ? cnt + "문제 · " : ""}p.${th.page}`;
          html += `<div class="toc-item ${active ? "active" : ""}" data-ch="${ch.id}" data-th="${th.id}" data-page="${th.page}">
            <span class="toc-item-label">${escHtml(th.code)} ${escHtml(th.title)}</span>
            <span class="toc-item-meta">${meta}</span>
          </div>`;
          if (Array.isArray(th.children)) {
            th.children.forEach((sub) => {
              const sAct = state.selectedThemeFilter && state.selectedThemeFilter.themeId === sub.id;
              const sCnt = countByTheme[sub.id] || 0;
              const sSt = accByTheme[sub.id];
              const sMeta = sSt ? `${Math.round((sSt.c / sSt.t) * 100)}% · p.${sub.page}` : `${sCnt ? sCnt + " · " : ""}p.${sub.page}`;
              html += `<div class="toc-item child ${sAct ? "active" : ""}" data-ch="${ch.id}" data-th="${sub.id}" data-page="${sub.page}">
                <span class="toc-item-label">${escHtml(sub.code)} ${escHtml(sub.title)}</span>
                <span class="toc-item-meta">${sMeta}</span>
              </div>`;
            });
          }
        });
        html += `</div>`;
      }
      html += `</div>`;
    });

    const container = document.getElementById("tocContainer");
    container.innerHTML = html;

    const allBtn = document.getElementById("tocFilterAll");
    if (allBtn) {
      allBtn.addEventListener("click", () => {
        state.selectedThemeFilter = null;
        rebuildQuizQueue(true);
        renderTocPane();
        renderStudyPane();
        if (window.innerWidth < 900) switchMobilePane("paneStudy");
      });
    }

    container.querySelectorAll("[data-ch-toggle]").forEach((el) => {
      el.addEventListener("click", () => {
        const cid = el.dataset.chToggle;
        state.collapsedChapters[cid] = !state.collapsedChapters[cid];
        renderTocPane();
      });
    });

    container.querySelectorAll(".toc-item[data-th]").forEach((el) => {
      el.addEventListener("click", () => {
        const page = Number(el.dataset.page);
        state.selectedThemeFilter = {
          chapterId: el.dataset.ch,
          themeId: el.dataset.th,
          page
        };
        if (state.activeMode === "dashboard") state.activeMode = "daily";
        rebuildQuizQueue(true);
        renderTocPane();
        renderStudyPane();
        jumpToPrintedPage(page);
      });
    });
  }

  function renderStudyPane() {
    document.querySelectorAll(".mode-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.mode === state.activeMode);
    });
    const el = document.getElementById("studyContainer");
    if (state.activeMode === "dashboard") {
      el.innerHTML = renderDashboardHtml();
      bindDashboardEvents(el);
    } else if (state.activeMode === "wrong") {
      el.innerHTML = renderWrongNotesHtml();
      bindWrongEvents(el);
    } else {
      el.innerHTML = renderQuizHtml(state.activeMode === "rapid");
      bindQuizEvents(el);
    }
  }

  function renderQuizHtml(isRapid) {
    const sid = state.activeSubject;
    const todayRec = state.progress[sid].dailyHistory[todayStr()] || { solved: 0, correct: 0 };
    const target = Number(state.settings.dailyTarget) || 20;
    const pct = Math.min(100, Math.round((todayRec.solved / target) * 100));

    let headerBanner = `
      <div class="card" style="padding:12px 14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
          <span><strong>${escHtml(SUBJECT_LABELS[sid])}</strong> 오늘 학습 ${todayRec.solved} / ${target}문제 (${pct}%)</span>
          <span class="muted">단축키: O/1 · X/2 · H(헷갈림) · Enter(다음)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>`;

    if (state.selectedThemeFilter) {
      headerBanner += `<div style="margin-bottom:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="chip primary">단원 필터: ${escHtml(getThemeLabel(sid, state.selectedThemeFilter.themeId))} (p.${state.selectedThemeFilter.page})</span>
        <button id="btnClearThemeFilter" class="btn btn-xs">필터 해제</button>
      </div>`;
    }

    if (state.quizQueue.length === 0) {
      return (
        headerBanner +
        `<div class="card" style="text-align:center;padding:30px 18px;">
          <h3 style="margin:0 0 8px;font-size:15px;">현재 조건에 맞는 문제가 없습니다</h3>
          <p class="muted" style="font-size:13px;margin:0 0 14px;">단원 필터를 해제하거나 <strong>+ 문제 등록/가져오기</strong>로 새 O/X 문제를 추가하세요.</p>
          <button id="btnEmptyAddQ" class="btn btn-primary btn-sm">+ 문제 등록하기</button>
        </div>`
      );
    }

    const q = state.quizQueue[state.quizIndex];
    const rec = state.progress[sid].attempts[q.id] || {};
    const themeLabel = getThemeLabel(sid, q.themeId);
    const isCorrect = state.quizAnswered && state.quizChosen === q.answer;

    const oCls = state.quizAnswered
      ? q.answer === "O"
        ? "chosen-correct"
        : state.quizChosen === "O"
          ? "chosen-wrong"
          : ""
      : "";
    const xCls = state.quizAnswered
      ? q.answer === "X"
        ? "chosen-correct"
        : state.quizChosen === "X"
          ? "chosen-wrong"
          : ""
      : "";

    return (
      headerBanner +
      `<div class="card quiz-card ${isRapid ? "rapid" : ""}">
        <div class="quiz-meta">
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <span class="chip primary">${isRapid ? "빠른 회전" : "오늘의 20문제"} ${state.quizIndex + 1} / ${state.quizQueue.length}</span>
            <span class="chip">${escHtml(themeLabel)}</span>
            ${rec.wrong ? `<span class="chip bad">오답 ${rec.wrong}회</span>` : ""}
            ${rec.unsure ? `<span class="chip warn">△ 헷갈림</span>` : ""}
          </div>
          <button id="btnJumpPdfPage" class="btn btn-xs">p.${q.page || "-"} PDF 보기</button>
        </div>

        <div class="quiz-statement">${escHtml(q.statement)}</div>

        <div class="ox-controls">
          <button id="btnAnswerO" class="ox-btn o ${oCls}" ${state.quizAnswered ? "disabled" : ""}>
            O <span class="key-hint">1</span>
          </button>
          <button id="btnAnswerX" class="ox-btn x ${xCls}" ${state.quizAnswered ? "disabled" : ""}>
            X <span class="key-hint">2</span>
          </button>
        </div>

        <div class="secondary-actions">
          <button id="btnToggleUnsure" class="btn btn-sm">${rec.unsure ? "△ 헷갈림 해제" : "△ 헷갈림 (H)"}</button>
          <div style="display:flex;gap:6px;">
            <button id="btnPrevQ" class="btn btn-sm">이전</button>
            <button id="btnNextQ" class="btn btn-primary btn-sm">다음 (Enter)</button>
          </div>
        </div>

        ${
          state.quizAnswered
            ? `<div class="feedback-box ${isCorrect ? "ok" : "bad"}">
                <div class="feedback-title">${isCorrect ? "✓ 정답입니다!" : `✕ 오답입니다 (정답: ${q.answer})`}</div>
                <div>${escHtml(q.explanation || "등록된 해설이 없습니다.")}</div>
              </div>`
            : ""
        }
      </div>`
    );
  }

  function bindQuizEvents(root) {
    const clr = root.querySelector("#btnClearThemeFilter");
    if (clr) {
      clr.addEventListener("click", () => {
        state.selectedThemeFilter = null;
        rebuildQuizQueue(true);
        renderTocPane();
        renderStudyPane();
      });
    }
    const emptyAdd = root.querySelector("#btnEmptyAddQ");
    if (emptyAdd) emptyAdd.addEventListener("click", openImportModal);

    const q = state.quizQueue[state.quizIndex];
    if (!q) return;
    const btnO = root.querySelector("#btnAnswerO");
    const btnX = root.querySelector("#btnAnswerX");
    if (btnO) btnO.addEventListener("click", () => recordAnswer(q, "O"));
    if (btnX) btnX.addEventListener("click", () => recordAnswer(q, "X"));
    const btnH = root.querySelector("#btnToggleUnsure");
    if (btnH) btnH.addEventListener("click", () => toggleUnsure(q.id));
    const btnNext = root.querySelector("#btnNextQ");
    if (btnNext) btnNext.addEventListener("click", goNextQuestion);
    const btnPrev = root.querySelector("#btnPrevQ");
    if (btnPrev) {
      btnPrev.addEventListener("click", () => {
        if (state.quizQueue.length === 0) return;
        state.quizIndex = (state.quizIndex - 1 + state.quizQueue.length) % state.quizQueue.length;
        state.quizAnswered = false;
        state.quizChosen = null;
        renderStudyPane();
      });
    }
    const btnPdf = root.querySelector("#btnJumpPdfPage");
    if (btnPdf && q.page) btnPdf.addEventListener("click", () => jumpToPrintedPage(Number(q.page)));
  }

  function renderWrongNotesHtml() {
    const sid = state.activeSubject;
    const items = buildWrongQueue(sid, state.wrongFilter);
    const filters = [
      { id: "wrong1", label: "오답 1회+" },
      { id: "wrong2", label: "오답 2회+" },
      { id: "unsure", label: "△ 헷갈림" },
      { id: "srs", label: "SRS 복습 도래" }
    ];
    let html = `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <strong>자주 틀린 문제 모아 풀기 (${items.length}문항)</strong>
        <button id="btnStartWrongQuiz" class="btn btn-primary btn-xs" ${items.length === 0 ? "disabled" : ""}>이 목록으로 퀴즈 풀기</button>
      </div>
      <div class="filter-row">
        ${filters.map((f) => `<button class="filter-pill ${state.wrongFilter === f.id ? "active" : ""}" data-wf="${f.id}">${f.label}</button>`).join("")}
      </div>
    </div>`;

    if (items.length === 0) {
      html += `<div class="card muted" style="text-align:center;padding:24px;">선택한 조건에 해당하는 복습 대상 문항이 없습니다.</div>`;
      return html;
    }

    const attempts = state.progress[sid].attempts || {};
    items.forEach((q) => {
      const r = attempts[q.id] || {};
      html += `<div class="wrong-item">
        <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:11.5px;">
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <span class="chip">${escHtml(getThemeLabel(sid, q.themeId))}</span>
            <span class="chip bad">오답 ${r.wrong || 0}</span>
            <span class="chip ok">정답 ${r.correct || 0}</span>
            ${r.unsure ? `<span class="chip warn">△ 헷갈림</span>` : ""}
          </div>
          <button class="btn btn-xs" data-jump-page="${q.page || ""}">p.${q.page || "-"}</button>
        </div>
        <div class="wrong-item-text">${escHtml(q.statement)}</div>
        <div class="muted" style="font-size:12px;">정답: <strong>${q.answer}</strong> · ${escHtml(q.explanation || "")}</div>
      </div>`;
    });
    return html;
  }

  function bindWrongEvents(root) {
    root.querySelectorAll("[data-wf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.wrongFilter = btn.dataset.wf;
        renderStudyPane();
      });
    });
    const startBtn = root.querySelector("#btnStartWrongQuiz");
    if (startBtn) {
      startBtn.addEventListener("click", () => {
        state.selectedThemeFilter = null;
        state.quizQueue = buildWrongQueue(state.activeSubject, state.wrongFilter);
        state.quizIndex = 0;
        state.quizAnswered = false;
        state.quizChosen = null;
        state.activeMode = "rapid";
        renderStudyPane();
      });
    }
    root.querySelectorAll("[data-jump-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = Number(btn.dataset.jumpPage);
        if (p) jumpToPrintedPage(p);
      });
    });
  }

  function renderDashboardHtml() {
    let totalSolved = 0;
    let totalCorrect = 0;
    let todaySolvedAll = 0;
    const t = todayStr();

    const subjCards = SUBJECT_IDS.map((sid) => {
      const qs = state.questions[sid] || [];
      const prog = state.progress[sid];
      const agg = Object.values(prog.attempts || {}).reduce(
        (a, r) => ({ t: a.t + (r.total || 0), c: a.c + (r.correct || 0), w: a.w + (r.wrong || 0) }),
        { t: 0, c: 0, w: 0 }
      );
      totalSolved += agg.t;
      totalCorrect += agg.c;
      const td = (prog.dailyHistory[t] && prog.dailyHistory[t].solved) || 0;
      todaySolvedAll += td;
      const acc = agg.t > 0 ? Math.round((agg.c / agg.t) * 100) : 0;
      return `<div class="dash-subject-card ${state.activeSubject === sid ? "active" : ""}" data-dash-subj="${sid}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="font-size:13px;">${escHtml(SUBJECT_LABELS[sid])}</strong>
          <span class="chip ${acc >= 70 ? "ok" : agg.t > 0 ? "warn" : ""}">${agg.t > 0 ? acc + "%" : "미응시"}</span>
        </div>
        <div class="progress-track" style="margin-bottom:6px;"><div class="progress-fill" style="width:${acc}%"></div></div>
        <div class="muted" style="font-size:11.5px;">문제 ${qs.length} · 누적 ${agg.t}풀이 · 오늘 ${td}풀이</div>
      </div>`;
    }).join("");

    const overallAcc = totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0;
    const targetAll = (Number(state.settings.dailyTarget) || 20) * 4;

    const sid = state.activeSubject;
    const toc = getSubjectToc(sid);
    const qs = state.questions[sid] || [];
    const attempts = state.progress[sid].attempts || {};

    const chapterRows = toc.chapters.map((ch) => {
      const chQs = qs.filter((q) => q.chapterId === ch.id);
      const agg = chQs.reduce(
        (a, q) => {
          const r = attempts[q.id];
          if (r) { a.t += r.total || 0; a.c += r.correct || 0; }
          return a;
        },
        { t: 0, c: 0 }
      );
      const acc = agg.t > 0 ? Math.round((agg.c / agg.t) * 100) : 0;
      return `<div class="theme-stat-row">
        <div><strong>${escHtml(ch.title)}</strong><div class="muted" style="font-size:11px;">문항 ${chQs.length} · 풀이 ${agg.t}</div></div>
        <div class="progress-track"><div class="progress-fill" style="width:${acc}%"></div></div>
        <div style="font-weight:700;min-width:44px;text-align:right;">${agg.t > 0 ? acc + "%" : "-"}</div>
      </div>`;
    }).join("");

    return `
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">통합 정답률</div><div class="kpi-val">${totalSolved > 0 ? overallAcc + "%" : "-"}</div><div class="kpi-sub">4과목 누적</div></div>
        <div class="kpi-box"><div class="kpi-label">오늘 4과목 합계</div><div class="kpi-val">${todaySolvedAll}</div><div class="kpi-sub">목표 ${targetAll}문제</div></div>
        <div class="kpi-box"><div class="kpi-label">누적 풀이 수</div><div class="kpi-val">${totalSolved}</div><div class="kpi-sub">정답 ${totalCorrect}회</div></div>
        <div class="kpi-box"><div class="kpi-label">동기화 상태</div><div class="kpi-val" style="font-size:15px;">${state.hydrationState === "hydrated" ? "Drive 연결" : "미리보기"}</div><div class="kpi-sub">저장소 0 사용</div></div>
      </div>
      <div class="dash-subject-grid">${subjCards}</div>
      <div class="card">
        <h3 style="margin:0 0 8px;font-size:14px;">${escHtml(SUBJECT_LABELS[sid])} 챕터별 정답률</h3>
        ${chapterRows}
      </div>
    `;
  }

  function bindDashboardEvents(root) {
    root.querySelectorAll("[data-dash-subj]").forEach((card) => {
      card.addEventListener("click", () => switchSubject(card.dataset.dashSubj));
    });
  }

  function renderAll() {
    renderSubjectTabs();
    renderTocPane();
    renderStudyPane();
    updatePdfControls();
    updateSyncUI();
  }

  // --- 과목 전환 (이전 PDF 메모리 즉시 해제) ---
  async function switchSubject(sid) {
    if (!SUBJECT_IDS.includes(sid) || sid === state.activeSubject) return;
    state.activeSubject = sid;
    state.settings.lastActiveSubject = sid;
    state.selectedThemeFilter = null;
    markDirty("settings");

    // 이전 과목 PDF 메모리 해제
    await destroyActivePdf();
    renderPdfEmptyState();

    rebuildQuizQueue(true);
    renderAll();

    // 새 과목에 연결된 Drive PDF가 있으면 자동 로드
    const pdfInfo = state.settings.pdfs[sid];
    if (state.accessToken && pdfInfo && pdfInfo.fileId) {
      loadPdfFromDrive(pdfInfo.fileId, pdfInfo.fileName);
    }
  }

  function switchMobilePane(paneId) {
    state.mobilePane = paneId;
    ["paneToc", "paneStudy", "panePdf"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("mobile-active", id === paneId);
    });
    document.querySelectorAll(".mobile-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mobilePane === paneId);
    });
    if (paneId === "panePdf" && state.pdf.doc) {
      setTimeout(() => renderPdfPage(), 40);
    }
  }

  // --- 모달 ---
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("hidden");
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  }

  function openSettingsModal() {
    document.getElementById("inputClientId").value = state.clientId || "";
    document.getElementById("inputDailyTarget").value = state.settings.dailyTarget || 20;
    const pdfMeta = state.settings.pdfs[state.activeSubject] || {};
    document.getElementById("inputSubjectPdfId").value = pdfMeta.fileId || "";
    document.getElementById("inputSubjectPdfName").value = pdfMeta.fileName || "";
    document.getElementById("inputScopeSelect").value = state.scopes;
    openModal("modalSettings");
  }

  function openImportModal() {
    const toc = getSubjectToc(state.activeSubject);
    const themes = flattenThemes(toc);
    const sel = document.getElementById("importThemeSelect");
    sel.innerHTML = themes
      .map((t) => `<option value="${t.id}" data-ch="${t.chapterId}" data-page="${t.page}">${escHtml(t.code)} ${escHtml(t.title)} (p.${t.page})</option>`)
      .join("");
    if (themes.length > 0) document.getElementById("importDefaultPage").value = themes[0].page;
    sel.onchange = () => {
      const opt = sel.options[sel.selectedIndex];
      if (opt) document.getElementById("importDefaultPage").value = opt.dataset.page || 1;
    };
    openModal("modalImport");
  }

  function openAddTocModal() {
    const toc = getSubjectToc(state.activeSubject);
    const sel = document.getElementById("tocAddChapterSelect");
    sel.innerHTML = toc.chapters.map((c) => `<option value="${c.id}">${escHtml(c.title)}</option>`).join("");
    document.getElementById("tocAddCode").value = "";
    document.getElementById("tocAddTitle").value = "";
    document.getElementById("tocAddPage").value = "1";
    openModal("modalAddToc");
  }

  function parseImportedQuestions(raw, defaultChId, defaultThemeId, defaultPage) {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    // 1) JSON 시도
    if (trimmed.startsWith("[")) {
      const arr = JSON.parse(trimmed);
      return arr
        .filter((x) => x && x.statement && (x.answer === "O" || x.answer === "X"))
        .map((x, i) => ({
          id: x.id || `${state.activeSubject}-imp-${Date.now()}-${i}`,
          chapterId: x.chapterId || defaultChId,
          themeId: x.themeId || defaultThemeId,
          page: Number(x.page) || defaultPage,
          statement: String(x.statement).trim(),
          answer: String(x.answer).toUpperCase(),
          explanation: String(x.explanation || "").trim(),
          tags: Array.isArray(x.tags) ? x.tags : ["가져오기"]
        }));
    }
    // 2) 줄 단위 OCR / CSV 파싱
    const out = [];
    const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    lines.forEach((line, i) => {
      let statement = line;
      let answer = "O";
      let explanation = "";
      let page = defaultPage;

      // "문장 [O] | 해설" 또는 "문장 (X) | 해설"
      const m = line.match(/^(.*?)[\[\(]\s*([OXox])\s*[\]\)](?:\s*\|\s*(.*))?$/);
      if (m) {
        statement = m[1].trim();
        answer = m[2].toUpperCase();
        explanation = (m[3] || "").trim();
      } else {
        const parts = line.includes("\t") ? line.split("\t") : line.split(",");
        if (parts.length >= 2 && /^[OXox]$/.test(parts[1].trim())) {
          statement = parts[0].trim();
          answer = parts[1].trim().toUpperCase();
          explanation = (parts[2] || "").trim();
          if (parts[3] && !isNaN(Number(parts[3]))) page = Number(parts[3]);
        } else {
          return;
        }
      }
      if (statement) {
        out.push({
          id: `${state.activeSubject}-imp-${Date.now()}-${i}`,
          chapterId: defaultChId,
          themeId: defaultThemeId,
          page,
          statement,
          answer,
          explanation,
          tags: ["직접등록"]
        });
      }
    });
    return out;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function listDriveBackups() {
    const box = document.getElementById("backupListBox");
    const status = document.getElementById("backupStatusText");
    if (!state.accessToken || !state.backupFolderId) {
      status.textContent = "Google Drive에 먼저 연결하세요.";
      return;
    }
    try {
      status.textContent = "백업 목록 조회 중...";
      const q = `'${state.backupFolderId}' in parents and trashed = false`;
      const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime)&pageSize=20`;
      const res = await driveFetch(url);
      const data = await res.json();
      const files = data.files || [];
      status.textContent = `총 ${files.length}개 백업 발견`;
      if (files.length === 0) {
        box.innerHTML = `<div class="muted" style="font-size:12px;">아직 일일 백업이 없습니다.</div>`;
        return;
      }
      box.innerHTML = files
        .map(
          (f) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #e2e8f0;font-size:12px;">
            <span>${escHtml(f.name)}</span>
            <button class="btn btn-xs" data-restore-id="${f.id}" data-restore-name="${escHtml(f.name)}">복구</button>
          </div>`
        )
        .join("");
      box.querySelectorAll("[data-restore-id]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const bkData = await downloadJsonFile(btn.dataset.restoreId);
          const match = btn.dataset.restoreName.match(/progress_(labor1|civil|social|mgmt)_/);
          const sid = match ? match[1] : state.activeSubject;
          state.progress[sid] = {
            attempts: bkData.attempts || {},
            dailyHistory: bkData.dailyHistory || {},
            lastBackupDate: bkData.lastBackupDate || ""
          };
          markDirty(`progress:${sid}`);
          renderAll();
          showToast(`${btn.dataset.restoreName} 복구 완료 (지금 저장 또는 자동 저장 대기)`);
        });
      });
    } catch (e) {
      status.textContent = "조회 오류: " + e.message;
    }
  }

  // --- 이벤트 바인딩 ---
  function bindGlobalEvents() {
    document.getElementById("btnDriveConnect").addEventListener("click", () => requestDriveAuth(false));
    document.getElementById("btnManualSave").addEventListener("click", () => flushDirtyFiles());
    document.getElementById("btnOpenSettings").addEventListener("click", openSettingsModal);
    document.getElementById("btnOpenSettingsMobile").addEventListener("click", openSettingsModal);
    document.getElementById("btnOpenGuide").addEventListener("click", () => openModal("modalGuide"));
    document.getElementById("btnOpenImport").addEventListener("click", openImportModal);
    document.getElementById("btnAddTocUnit").addEventListener("click", openAddTocModal);

    document.getElementById("btnToggleToc").addEventListener("click", () => {
      state.tocCollapsed = !state.tocCollapsed;
      document.getElementById("workspace").classList.toggle("toc-collapsed", state.tocCollapsed);
      document.getElementById("btnToggleToc").textContent = state.tocCollapsed ? "목차 펼치기" : "목차 접기";
    });

    document.getElementById("btnExportJson").addEventListener("click", () => {
      const sid = state.activeSubject;
      downloadFile(`questions_${sid}.json`, JSON.stringify(state.questions[sid], null, 2), "application/json");
    });

    document.getElementById("btnExportCsv").addEventListener("click", () => {
      const sid = state.activeSubject;
      const rows = [["statement", "answer", "explanation", "page"]];
      state.questions[sid].forEach((q) => {
        rows.push([q.statement, q.answer, q.explanation || "", q.page || ""].map((v) => `"${String(v).replace(/"/g, '""')}"`));
      });
      downloadFile(`questions_${sid}.csv`, rows.map((r) => r.join(",")).join("\n"), "text/csv;charset=utf-8");
    });

    document.querySelectorAll(".mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeMode = btn.dataset.mode;
        rebuildQuizQueue(true);
        renderStudyPane();
      });
    });

    document.querySelectorAll(".mobile-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchMobilePane(btn.dataset.mobilePane));
    });

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });

    document.getElementById("btnSaveSettingsModal").addEventListener("click", () => {
      state.clientId = document.getElementById("inputClientId").value.trim();
      state.scopes = document.getElementById("inputScopeSelect").value;
      state.settings.dailyTarget = Math.max(5, Math.min(100, Number(document.getElementById("inputDailyTarget").value) || 20));
      const newPdfId = document.getElementById("inputSubjectPdfId").value.trim();
      const newPdfName = document.getElementById("inputSubjectPdfName").value.trim();
      state.settings.pdfs[state.activeSubject] = {
        fileId: newPdfId,
        fileName: newPdfName || (newPdfId ? "Drive PDF" : ""),
        offset: Number(document.getElementById("pdfOffsetInput").value) || 0
      };
      markDirty("settings");
      closeModal("modalSettings");
      rebuildQuizQueue(true);
      renderAll();
      if (state.clientId && !state.accessToken) {
        requestDriveAuth(false);
      } else if (state.accessToken && newPdfId) {
        loadPdfFromDrive(newPdfId, newPdfName || "Drive PDF");
      }
    });

    document.getElementById("btnListBackups").addEventListener("click", listDriveBackups);
    document.getElementById("btnConflictPullRemote").addEventListener("click", resolveConflictPull);
    document.getElementById("btnConflictOverwrite").addEventListener("click", resolveConflictOverwrite);

    document.getElementById("btnParseAndImport").addEventListener("click", () => {
      try {
        const sel = document.getElementById("importThemeSelect");
        const opt = sel.options[sel.selectedIndex];
        const raw = document.getElementById("importRawText").value;
        const parsed = parseImportedQuestions(
          raw,
          opt ? opt.dataset.ch : "",
          sel.value,
          Number(document.getElementById("importDefaultPage").value) || 1
        );
        if (parsed.length === 0) {
          showToast("등록할 수 있는 문항을 찾지 못했습니다.");
          return;
        }
        state.questions[state.activeSubject].push(...parsed);
        markDirty(`questions:${state.activeSubject}`);
        document.getElementById("importRawText").value = "";
        closeModal("modalImport");
        rebuildQuizQueue(true);
        renderAll();
        showToast(`${parsed.length}개 문항이 추가되었습니다.`);
      } catch (e) {
        showToast("파싱 오류: " + e.message);
      }
    });

    document.getElementById("importFileInput").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      document.getElementById("importRawText").value = await f.text();
      e.target.value = "";
    });

    document.getElementById("btnConfirmAddToc").addEventListener("click", () => {
      const chId = document.getElementById("tocAddChapterSelect").value;
      const code = document.getElementById("tocAddCode").value.trim() || "Theme";
      const title = document.getElementById("tocAddTitle").value.trim();
      const page = Number(document.getElementById("tocAddPage").value) || 1;
      if (!title) {
        showToast("단원명을 입력하세요.");
        return;
      }
      state.settings.customTocAdditions[state.activeSubject].push({
        id: `${state.activeSubject}-custom-${Date.now()}`,
        chapterId: chId,
        code,
        title,
        page
      });
      markDirty("settings");
      closeModal("modalAddToc");
      renderTocPane();
      showToast("단원이 추가되었습니다.");
    });

    // PDF Toolbar
    document.getElementById("btnPdfPrev").addEventListener("click", () => {
      if (state.pdf.page > 1) { state.pdf.page--; renderPdfPage(); }
    });
    document.getElementById("btnPdfNext").addEventListener("click", () => {
      if (state.pdf.page < state.pdf.numPages) { state.pdf.page++; renderPdfPage(); }
    });
    document.getElementById("pdfPageInput").addEventListener("change", (e) => {
      const p = Math.max(1, Math.min(state.pdf.numPages || 1, Number(e.target.value) || 1));
      state.pdf.page = p;
      renderPdfPage();
    });
    document.getElementById("pdfOffsetInput").addEventListener("change", (e) => {
      if (!state.settings.pdfs[state.activeSubject]) state.settings.pdfs[state.activeSubject] = { fileId: "", fileName: "", offset: 0 };
      state.settings.pdfs[state.activeSubject].offset = Number(e.target.value) || 0;
      markDirty("settings");
    });
    document.getElementById("btnPdfZoomIn").addEventListener("click", () => {
      state.pdf.scale = Math.min(2.0, +(state.pdf.scale + 0.15).toFixed(2));
      renderPdfPage();
    });
    document.getElementById("btnPdfZoomOut").addEventListener("click", () => {
      state.pdf.scale = Math.max(0.6, +(state.pdf.scale - 0.15).toFixed(2));
      renderPdfPage();
    });
    document.getElementById("pdfLocalFileInput").addEventListener("change", handleLocalPdfFileChange);
    document.getElementById("pdfLocalFileInputEmpty").addEventListener("change", handleLocalPdfFileChange);
    document.getElementById("btnPdfLoadByIdEmpty").addEventListener("click", openSettingsModal);
    document.getElementById("btnPdfUploadDrive").addEventListener("click", uploadCurrentPdfToDrive);
    document.getElementById("btnPdfSearch").addEventListener("click", searchActivePdf);
    document.getElementById("pdfSearchInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") searchActivePdf();
    });

    // Keyboard shortcuts (PC & Tablet Keyboard)
    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (state.activeMode === "dashboard" || state.activeMode === "wrong") return;
      const q = state.quizQueue[state.quizIndex];
      if (!q) return;
      const k = e.key.toLowerCase();
      if (k === "o" || k === "1") {
        recordAnswer(q, "O");
      } else if (k === "x" || k === "2") {
        recordAnswer(q, "X");
      } else if (k === "h") {
        toggleUnsure(q.id);
      } else if (e.key === "Enter" && state.quizAnswered) {
        goNextQuestion();
      }
    });
  }

  // --- 초기화 ---
  function boot() {
    bindGlobalEvents();
    rebuildQuizQueue(true);
    renderAll();

    if (!state.clientId) {
      setBanner(
        "info",
        "<strong>미리보기 모드:</strong> 브라우저 저장소를 사용하지 않으며, <strong>설정</strong>에서 Google OAuth Client ID를 연결하면 Drive 자동 동기화가 활성화됩니다.",
        [
          { label: "초기 설정 열기", primary: true, onClick: openSettingsModal },
          { label: "연결 가이드", onClick: () => openModal("modalGuide") }
        ]
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
