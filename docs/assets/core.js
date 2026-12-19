// 문제집 공통 모듈입니다. 과목과 장 목록, 문제 등록, 풀이 기록, 안전한 텍스트 렌더링을 맡습니다.
// ES module을 쓰지 않는 이유: 파일을 직접 열면(file://) 브라우저가 module 로딩을 막습니다.
(function () {
  "use strict";

  const STORAGE_VERSION = "v1";
  const QUESTION_TYPES = ["ox", "choice", "short"];
  const LEVELS = { 1: "기본", 2: "응용", 3: "심화" };

  let config = null;
  const banks = {};
  const stores = {};

  // 과목 전체에 걸친 기록(오프라인 저장 시각 등)에 쓰는 namespace입니다.
  const SITE_NAMESPACE = "_site";

  // namespace와 name별 저장소입니다. 풀이 기록(progress)과 읽은 노트 기록(reading)이 같은 방식으로 저장됩니다.
  function makeStore(namespace, name) {
    let ok = true;
    let memory = {};

    function key() {
      // 같은 계정의 GitHub Pages는 모두 origin(<계정>.github.io)이 같아서 localStorage를 공유합니다.
      // 과목마다 문제 id가 겹칠 수 있으므로(예: basics-001) 과목별 namespace로 키를 나눕니다.
      return `cs-study:${STORAGE_VERSION}:${namespace}:${name}`;
    }

    return {
      read() {
        if (!ok) return memory;
        let raw;
        try {
          raw = window.localStorage.getItem(key());
        } catch (e) {
          // 사생활 보호 모드처럼 저장소 접근이 막히면, 이번 방문 동안만 메모리에 기록합니다.
          ok = false;
          return memory;
        }
        if (!raw) return {};
        try {
          const data = JSON.parse(raw);
          return data && typeof data === "object" && !Array.isArray(data) ? data : {};
        } catch (e) {
          // 깨진 기록은 다음 저장 때 덮어씁니다.
          return {};
        }
      },
      write(data) {
        memory = data;
        if (!ok) return;
        try {
          window.localStorage.setItem(key(), JSON.stringify(data));
        } catch (e) {
          ok = false;
        }
      },
      clear() {
        memory = {};
        if (!ok) return;
        try {
          window.localStorage.removeItem(key());
        } catch (e) {
          ok = false;
        }
      },
      available() {
        this.read();
        return ok;
      },
    };
  }

  // subjectId가 없으면 과목 전체에 걸친 저장소를 돌려줍니다.
  function store(subjectId, name) {
    const subject = subjectId ? getSubject(subjectId) : null;
    if (subjectId && !subject) throw new Error(`unknown subject: ${subjectId}`);
    const namespace = subject ? subject.namespace : SITE_NAMESPACE;
    const k = `${namespace}:${name}`;
    if (!stores[k]) stores[k] = makeStore(namespace, name);
    return stores[k];
  }

  function getSubject(id) {
    return (config && config.subjects.find((s) => s.id === id)) || null;
  }

  function bankKey(subjectId, chapterId) {
    return `${subjectId}/${chapterId}`;
  }

  function normalize(text) {
    return String(text).toLowerCase().replace(/\s+/g, "");
  }

  function validQuestion(q) {
    if (!q || typeof q.id !== "string" || typeof q.q !== "string") return false;
    if (q.level !== undefined && !LEVELS[q.level]) return false;
    if (q.code !== undefined && typeof q.code !== "string") return false;
    switch (q.type) {
      case "ox":
        return typeof q.answer === "boolean";
      case "choice":
        return Array.isArray(q.choices) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length;
      case "short":
        return typeof q.answer === "string" || (Array.isArray(q.answer) && q.answer.length > 0);
      default:
        return false;
    }
  }

  const QUIZ = {
    configure(cfg) {
      config = cfg;
    },

    register(subjectId, chapterId, bank) {
      const seen = new Set();
      const questions = [];
      (bank.questions || []).forEach((q) => {
        if (!validQuestion(q)) {
          console.warn(`[quiz] ${subjectId}/${chapterId}: 형식이 잘못된 문제를 건너뜁니다. 유형은 ${QUESTION_TYPES.join(", ")} 중 하나여야 합니다.`, q);
          return;
        }
        if (seen.has(q.id)) {
          console.warn(`[quiz] ${subjectId}/${chapterId}: 중복된 문제 id를 건너뜁니다.`, q.id);
          return;
        }
        seen.add(q.id);
        questions.push(q);
      });
      banks[bankKey(subjectId, chapterId)] = { topics: bank.topics || {}, questions };
    },

    getConfig() {
      return config;
    },

    subjects() {
      return config.subjects;
    },

    getSubject,

    getChapter(subjectId, chapterId) {
      const subject = getSubject(subjectId);
      return (subject && subject.chapters.find((c) => c.id === chapterId)) || null;
    },

    getBank(subjectId, chapterId) {
      return banks[bankKey(subjectId, chapterId)] || null;
    },

    loadChapter(subjectId, chapterId) {
      // 목록에 없는 과목과 장은 스크립트 경로로 쓰지 않습니다. URL 파라미터로 임의 파일을 불러오는 것을 막습니다.
      if (!QUIZ.getChapter(subjectId, chapterId)) return Promise.resolve(null);
      const key = bankKey(subjectId, chapterId);
      if (banks[key]) return Promise.resolve(banks[key]);
      return new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = `data/${encodeURIComponent(subjectId)}/${encodeURIComponent(chapterId)}.js`;
        script.onload = () => resolve(banks[key] || null);
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
      });
    },

    loadSubject(subjectId) {
      const subject = getSubject(subjectId);
      return subject ? Promise.all(subject.chapters.map((c) => QUIZ.loadChapter(subjectId, c.id))) : Promise.resolve([]);
    },

    store,

    getProgress(subjectId) {
      return store(subjectId, "progress").read();
    },

    record(subjectId, id, correct) {
      const s = store(subjectId, "progress");
      const data = s.read();
      const prev = data[id];
      data[id] = { correct, tries: (prev && prev.tries ? prev.tries : 0) + 1, at: new Date().toISOString() };
      s.write(data);
    },

    resetProgress(subjectId) {
      store(subjectId, "progress").clear();
    },

    isStorageAvailable() {
      return store(null, "site").available();
    },

    check(q, response) {
      if (q.type === "short") {
        const accepted = [].concat(q.answer).map(normalize);
        return accepted.includes(normalize(response));
      }
      return response === q.answer;
    },

    levelName(level) {
      return LEVELS[level] || "";
    },

    answerText(q) {
      if (q.type === "ox") return q.answer ? "O" : "X";
      if (q.type === "choice") return q.choices[q.answer];
      return [].concat(q.answer)[0];
    },

    // 문제 문자열의 `백틱` 구간만 <code>로 바꿉니다. HTML은 해석하지 않습니다.
    renderText(el, text) {
      el.textContent = "";
      String(text).split("`").forEach((part, i) => {
        if (i % 2 === 1) {
          const code = document.createElement("code");
          code.textContent = part;
          el.appendChild(code);
        } else if (part) {
          el.appendChild(document.createTextNode(part));
        }
      });
    },
  };

  window.QUIZ = QUIZ;
})();
