// 문제집 공통 모듈입니다. 과목과 장 목록, 문제 등록, 안전한 텍스트 렌더링을 맡습니다.
// 읽은 노트와 풀이 기록은 브라우저에 저장하지 않습니다.
// ES module을 쓰지 않는 이유: 파일을 직접 열면(file://) 브라우저가 module 로딩을 막습니다.
(function () {
  "use strict";

  const QUESTION_TYPES = ["ox", "choice", "short"];
  const LEVELS = { 1: "기본", 2: "응용", 3: "심화" };
  // 예전 버전이 localStorage에 남긴 기록(읽은 노트, 풀이 기록, 오프라인 저장 시각)의 키 접두사입니다.
  const OLD_RECORD_PREFIX = "cs-study:";

  let config = null;
  const banks = {};

  // 예전 버전이 남긴 기록을 지웁니다. 같은 계정의 GitHub Pages는 origin이 같아서 localStorage를 함께 쓰므로,
  // 이 사이트의 접두사가 붙은 키만 지웁니다.
  function clearOldRecords() {
    try {
      const ls = window.localStorage;
      for (let i = ls.length - 1; i >= 0; i -= 1) {
        const k = ls.key(i);
        if (k && k.startsWith(OLD_RECORD_PREFIX)) ls.removeItem(k);
      }
    } catch (e) {
      // 사생활 보호 모드처럼 저장소 접근이 막힌 브라우저에는 지울 기록도 없습니다.
    }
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

  clearOldRecords();
  window.QUIZ = QUIZ;
})();
