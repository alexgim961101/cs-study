// 학습 노트 공통 모듈입니다. 장 README의 소주제 표 읽기, 노트 파일 불러오기, 읽은 노트 기록, 오프라인 저장 요청을 맡습니다.
(function () {
  "use strict";

  const outlines = {};
  const WARM_INTERVAL_MS = 12 * 60 * 60 * 1000;
  let workingBase = null;

  function dirOf(ch) {
    return `${ch.no}-${ch.id}`;
  }

  // repo 안의 장 폴더 경로입니다. 예: os/01-overview
  function pathOf(subjectId, ch) {
    return `${subjectId}/${dirOf(ch)}`;
  }

  // 배포된 사이트에서는 Actions가 노트를 notes/<과목>/<장 폴더>/로 복사합니다.
  // 로컬에서는 repo 루트에서 웹 서버를 띄우고 docs/를 열므로 ../<과목>/<장 폴더>/에 있습니다.
  function bases(path) {
    const list = [`notes/${path}/`, `../${path}/`];
    if (workingBase === "local") list.reverse();
    return list;
  }

  function canFetch() {
    return window.location.protocol === "http:" || window.location.protocol === "https:";
  }

  // file이 없으면 null을 돌려줍니다. 네트워크 오류는 예외로 올립니다.
  async function fetchDoc(path, file) {
    if (!canFetch()) throw new Error("file-protocol");
    let lastError = null;
    for (const base of bases(path)) {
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
    const intro = (text.split(/\n\s*\n/).find((p) => p.trim() && !/^[#[|!]/.test(p.trim())) || "").trim();
    // 장 README에 장 폴더의 SVG 그림이 있으면 장 화면에 이야기 지도로 보여 줍니다.
    const img = text.match(/^!\[([^\]]*)\]\((images\/[A-Za-z0-9-]+\.svg)\)\s*$/m);
    const map = img ? { alt: img[1], src: img[2] } : null;
    return { intro, topics, map };
  }

  async function loadOutline(subjectId, ch) {
    const key = pathOf(subjectId, ch);
    if (outlines[key]) return outlines[key];
    const doc = await fetchDoc(key, "README.md");
    if (!doc) return null;
    outlines[key] = { ...parseOutline(doc.text), base: doc.base };
    return outlines[key];
  }

  // 과목의 모든 장 목차를 읽습니다. 읽지 못한 장은 결과에서 빠집니다.
  async function loadOutlines(subjectId) {
    const subject = QUIZ.getSubject(subjectId);
    const result = {};
    if (!subject) return result;
    await Promise.all(subject.chapters.map((ch) => loadOutline(subjectId, ch).then(
      (o) => { if (o) result[ch.id] = o; },
      () => {},
    )));
    return result;
  }

  function reading(subjectId) {
    return QUIZ.store(subjectId, "reading");
  }

  function query(subjectId, chId) {
    return `s=${encodeURIComponent(subjectId)}&ch=${encodeURIComponent(chId)}`;
  }

  const STUDY = {
    dirOf,
    pathOf,
    canFetch,
    fetchDoc,
    loadOutline,
    loadOutlines,

    // 과목 폴더와 장 폴더 이름으로 과목과 장을 찾습니다. 노트 안의 상대 링크를 바꿀 때 씁니다.
    findByPath(subjectId, dir) {
      const subject = QUIZ.getSubject(subjectId);
      const chapter = subject ? subject.chapters.find((c) => dirOf(c) === dir) : null;
      return chapter ? { subject, chapter } : null;
    },

    subjectUrl(subjectId) {
      return `index.html?s=${encodeURIComponent(subjectId)}`;
    },

    noteUrl(subjectId, chId, slug) {
      const q = query(subjectId, chId);
      return slug ? `note.html?${q}&t=${encodeURIComponent(slug)}` : `note.html?${q}`;
    },

    quizUrl(subjectId, chId, slug) {
      const q = `quiz.html?${query(subjectId, chId)}`;
      return slug ? `${q}&topic=${encodeURIComponent(slug)}` : q;
    },

    isRead(subjectId, chId, slug) {
      const data = reading(subjectId).read();
      return Boolean(data.read && data.read[chId] && data.read[chId][slug]);
    },

    markRead(subjectId, chId, slug) {
      const s = reading(subjectId);
      const data = s.read();
      data.read = data.read || {};
      data.read[chId] = data.read[chId] || {};
      if (data.read[chId][slug]) return;
      data.read[chId][slug] = new Date().toISOString();
      s.write(data);
    },

    setLast(subjectId, chId, slug) {
      const s = reading(subjectId);
      const data = s.read();
      data.last = { ch: chId, t: slug, at: new Date().toISOString() };
      s.write(data);
    },

    getLast(subjectId) {
      const last = reading(subjectId).read().last;
      return last && QUIZ.getChapter(subjectId, last.ch) ? last : null;
    },

    resetReading(subjectId) {
      reading(subjectId).clear();
    },

    topicStats(subjectId, chId, slug) {
      const bank = QUIZ.getBank(subjectId, chId);
      const progress = QUIZ.getProgress(subjectId);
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
      const s = QUIZ.store(null, "warm");
      const data = s.read();
      const now = Date.now();
      if (!force && data.at && now - data.at < WARM_INTERVAL_MS) return false;
      navigator.serviceWorker.controller.postMessage({ type: "warm", urls });
      data.at = now;
      s.write(data);
      return true;
    },

    resetWarm() {
      QUIZ.store(null, "warm").clear();
    },
  };

  window.STUDY = STUDY;
})();
