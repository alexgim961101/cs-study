// 학습 노트 공통 모듈입니다. 장 README의 소주제 표 읽기, 노트 파일 불러오기, 읽은 노트 기록, 오프라인 저장 요청을 맡습니다.
(function () {
  "use strict";

  const cfg = QUIZ.getConfig();
  const outlines = {};
  const WARM_INTERVAL_MS = 12 * 60 * 60 * 1000;
  let workingBase = null;

  function dirOf(ch) {
    return `${ch.no}-${ch.id}`;
  }

  // 배포된 사이트에서는 Actions가 노트를 notes/<장 폴더>/로 복사합니다.
  // 로컬에서는 repo 루트에서 웹 서버를 띄우고 docs/를 열므로 ../<장 폴더>/에 있습니다.
  function bases(dir) {
    const list = [`notes/${dir}/`, `../${dir}/`];
    if (workingBase === "local") list.reverse();
    return list;
  }

  function canFetch() {
    return window.location.protocol === "http:" || window.location.protocol === "https:";
  }

  // file이 없으면 null을 돌려줍니다. 네트워크 오류는 예외로 올립니다.
  async function fetchDoc(dir, file) {
    if (!canFetch()) throw new Error("file-protocol");
    let lastError = null;
    for (const base of bases(dir)) {
      try {
        const res = await fetch(base + file);
        if (res.ok) {
          workingBase = base.startsWith("notes/") ? "site" : "local";
          return { text: await res.text(), base };
        }
      } catch (e) {
        lastError = e;
      }
    }
    if (lastError) throw lastError;
    return null;
  }

  // README 표 한 줄: | 순서 | [이름](slug.md) 또는 이름 | `slug.md` | O | 상태 |
  function parseOutline(text) {
    const topics = [];
    const rowRe = /^\|\s*(\d+)\s*\|(.*?)\|\s*`([a-z0-9-]+)\.md`\s*\|\s*(O?)\s*\|\s*([^|]+?)\s*\|\s*$/gm;
    let m;
    while ((m = rowRe.exec(text))) {
      const nameCell = m[2].trim();
      const link = nameCell.match(/^\[(.*)\]\(([^)]+)\)$/);
      topics.push({
        order: Number(m[1]),
        name: link ? link[1] : nameCell,
        slug: m[3],
        file: `${m[3]}.md`,
        priority: m[4] === "O",
        status: m[5],
        hasNote: m[5] !== "예정",
      });
    }
    const intro = (text.split(/\n\s*\n/).find((p) => p.trim() && !/^[#[|]/.test(p.trim())) || "").trim();
    return { intro, topics };
  }

  async function loadOutline(ch) {
    if (outlines[ch.id]) return outlines[ch.id];
    const doc = await fetchDoc(dirOf(ch), "README.md");
    if (!doc) return null;
    outlines[ch.id] = { ...parseOutline(doc.text), base: doc.base };
    return outlines[ch.id];
  }

  function reading() {
    return QUIZ.store("reading");
  }

  const STUDY = {
    dirOf,
    canFetch,
    fetchDoc,
    loadOutline,

    findChapterByDir(dir) {
      return cfg.chapters.find((c) => dirOf(c) === dir) || null;
    },

    noteUrl(chId, slug) {
      const q = `ch=${encodeURIComponent(chId)}`;
      return slug ? `note.html?${q}&t=${encodeURIComponent(slug)}` : `note.html?${q}`;
    },

    quizUrl(chId, slug) {
      const q = `quiz.html?ch=${encodeURIComponent(chId)}`;
      return slug ? `${q}&topic=${encodeURIComponent(slug)}` : q;
    },

    isRead(chId, slug) {
      const data = reading().read();
      return Boolean(data.read && data.read[chId] && data.read[chId][slug]);
    },

    readCount(chId) {
      const data = reading().read();
      return data.read && data.read[chId] ? Object.keys(data.read[chId]).length : 0;
    },

    markRead(chId, slug) {
      const data = reading().read();
      data.read = data.read || {};
      data.read[chId] = data.read[chId] || {};
      if (data.read[chId][slug]) return;
      data.read[chId][slug] = new Date().toISOString();
      reading().write(data);
    },

    setLast(chId, slug) {
      const data = reading().read();
      data.last = { ch: chId, t: slug, at: new Date().toISOString() };
      reading().write(data);
    },

    getLast() {
      const last = reading().read().last;
      return last && QUIZ.getChapter(last.ch) ? last : null;
    },

    resetReading() {
      reading().clear();
    },

    topicStats(chId, slug) {
      const bank = QUIZ.getBank(chId);
      const progress = QUIZ.getProgress();
      const questions = bank ? bank.questions.filter((q) => !slug || q.topic === slug) : [];
      let solved = 0;
      let wrong = 0;
      questions.forEach((q) => {
        const r = progress[q.id];
        if (!r) return;
        solved += 1;
        if (!r.correct) wrong += 1;
      });
      return { total: questions.length, solved, wrong };
    },

    // 서비스 워커에 노트와 문제 파일을 미리 받아 두라고 요청합니다. 지하철 터널처럼 신호가 끊기는 곳에서도 열리게 하려는 목적입니다.
    warm(urls, force) {
      if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return false;
      const data = reading().read();
      const now = Date.now();
      if (!force && data.warmedAt && now - data.warmedAt < WARM_INTERVAL_MS) return false;
      navigator.serviceWorker.controller.postMessage({ type: "warm", urls });
      data.warmedAt = now;
      reading().write(data);
      return true;
    },
  };

  window.STUDY = STUDY;
})();
