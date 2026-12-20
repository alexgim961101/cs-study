// 첫 화면과 과목 화면입니다. index.html은 과목 목록, index.html?s=<과목 id>는 그 과목의 장 목록입니다.
// 두 화면 모두 노트 수와 문제 수를 보여 줍니다.
// 파일을 직접 열면(file://) 노트를 읽을 수 없으므로 문제집 목록으로만 동작합니다.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = QUIZ.getConfig();
  const subject = QUIZ.getSubject(new URLSearchParams(window.location.search).get("s"));
  const subjects = subject ? [subject] : QUIZ.subjects();
  const studyMode = STUDY.canFetch();

  if (subject) {
    document.title = `${subject.title} · CS 공부`;
    $("title").textContent = subject.title;
    $("crumb").hidden = false;
    $("repo-link").href = `${cfg.repoUrl}/tree/main/${subject.id}`;
  } else {
    document.title = "CS 공부";
    $("title").textContent = "CS 공부";
    $("repo-link").href = cfg.repoUrl;
  }
  if (!studyMode) {
    $("lead").textContent = "개념을 확인하는 문제입니다. 노트는 배포된 사이트나 로컬 웹 서버에서 읽을 수 있습니다.";
  }

  load();

  async function load() {
    await Promise.all(subjects.map((s) => QUIZ.loadSubject(s.id)));
    const outlines = {};
    if (studyMode) {
      await Promise.all(subjects.map((s) => STUDY.loadOutlines(s.id).then((o) => { outlines[s.id] = o; })));
    }
    render(outlines);
    if (studyMode && !subject) warmLater(outlines);
  }

  function span(className, text) {
    const el = document.createElement("span");
    el.className = className;
    el.textContent = text;
    return el;
  }

  function chapterCounts(s, ch, outline) {
    const notes = outline ? outline.topics.filter((t) => t.hasNote).length : 0;
    return { notes, questions: STUDY.questionCount(s.id, ch.id) };
  }

  function subjectCounts(s, outlines) {
    const total = { notes: 0, questions: 0 };
    s.chapters.forEach((ch) => {
      const c = chapterCounts(s, ch, outlines[ch.id]);
      total.notes += c.notes;
      total.questions += c.questions;
    });
    return total;
  }

  // 목록 한 줄입니다. 과목 목록과 장 목록이 같은 모양을 씁니다.
  function row(no, name, counts, href) {
    const li = document.createElement("li");
    const el = document.createElement(href ? "a" : "div");
    el.className = href ? "chapter" : "chapter is-empty";
    if (href) el.href = href;
    const meta = [];
    if (counts.notes) meta.push(`노트 ${counts.notes}`);
    if (counts.questions) meta.push(`문제 ${counts.questions}`);
    el.append(span("no", no), span("name", name), span("meta", meta.length ? meta.join(" · ") : "준비 중"));
    li.appendChild(el);
    return li;
  }

  function section(title) {
    const sec = document.createElement("section");
    sec.className = "part";
    const h = document.createElement("h2");
    h.textContent = title;
    const list = document.createElement("ol");
    list.className = "chapter-list";
    sec.append(h, list);
    $("chapters").appendChild(sec);
    return list;
  }

  function renderSubjects(outlines) {
    const list = section("과목");
    subjects.forEach((s) => {
      list.appendChild(row(s.short, s.title, subjectCounts(s, outlines[s.id] || {}), STUDY.subjectUrl(s.id)));
    });
  }

  function renderChapters(outlines) {
    const o = outlines[subject.id] || {};
    let currentPart = null;
    let list = null;
    subject.chapters.forEach((ch) => {
      if (ch.part !== currentPart) {
        currentPart = ch.part;
        list = section(ch.part);
      }
      const c = chapterCounts(subject, ch, o[ch.id]);
      const study = Boolean(o[ch.id]) && (c.notes > 0 || c.questions > 0);
      const quizOnly = !o[ch.id] && c.questions > 0;
      const href = study ? STUDY.noteUrl(subject.id, ch.id) : quizOnly ? STUDY.quizUrl(subject.id, ch.id) : "";
      list.appendChild(row(ch.no, ch.title, c, href));
    });
  }

  function render(outlines) {
    $("chapters").textContent = "";
    if (subject) renderChapters(outlines);
    else renderSubjects(outlines);
    $("chapters").removeAttribute("aria-busy");
  }

  // 오프라인에서도 열리도록 모든 과목의 노트, 질문, 문제 파일 목록을 서비스 워커에 넘깁니다.
  function warmLater(outlines) {
    if (!("serviceWorker" in navigator)) return;
    const urls = ["./", "index.html", "note.html", "quiz.html"];
    subjects.forEach((s) => {
      s.chapters.forEach((ch) => {
        urls.push(`data/${s.id}/${ch.id}.js`);
        const o = (outlines[s.id] || {})[ch.id];
        if (!o) return;
        urls.push(`${o.base}README.md`);
        const notes = o.topics.filter((x) => x.hasNote);
        if (notes.length) urls.push(`${o.base}questions.md`);
        notes.forEach((x) => urls.push(o.base + x.file));
      });
      (s.sims || []).forEach((sim) => urls.push(sim.path));
    });
    if (navigator.serviceWorker.controller) STUDY.warm(urls);
    else navigator.serviceWorker.addEventListener("controllerchange", () => STUDY.warm(urls), { once: true });
  }
})();
