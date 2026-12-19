// 첫 화면입니다. 장별 노트 읽기 현황과 문제 풀이 기록, 이어서 읽을 노트를 보여 줍니다.
// 파일을 직접 열면(file://) 노트를 읽을 수 없으므로 문제집 목록으로만 동작합니다.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = QUIZ.getConfig();
  const studyMode = STUDY.canFetch();

  document.title = `${cfg.title} 공부`;
  $("title").textContent = `${cfg.title} 공부`;
  $("repo-link").href = cfg.repoUrl;
  if (!studyMode) {
    $("lead").textContent = "장별로 개념을 확인하는 문제입니다. 노트는 배포된 사이트나 로컬 웹 서버에서 읽을 수 있습니다.";
  }

  $("reset").addEventListener("click", () => {
    if (!window.confirm("이 과목의 풀이 기록과 읽은 노트 기록을 모두 지울까요?")) return;
    QUIZ.resetProgress();
    STUDY.resetReading();
    load();
  });

  load();

  async function load() {
    await Promise.all(cfg.chapters.map((ch) => QUIZ.loadChapter(ch.id)));
    const outlines = {};
    if (studyMode) {
      await Promise.all(cfg.chapters.map((ch) => STUDY.loadOutline(ch).then(
        (o) => { outlines[ch.id] = o; },
        () => {},
      )));
    }
    render(outlines);
    if (studyMode) warmLater(outlines);
  }

  function span(className, text) {
    const el = document.createElement("span");
    el.className = className;
    el.textContent = text;
    return el;
  }

  function noteStats(ch, outline) {
    const notes = outline ? outline.topics.filter((t) => t.hasNote) : [];
    const read = notes.filter((t) => STUDY.isRead(ch.id, t.slug)).length;
    return { notes: notes.length, read };
  }

  function chapterItem(ch, s, n, outline) {
    const li = document.createElement("li");
    const study = Boolean(outline) && (n.notes > 0 || s.total > 0);
    const quizOnly = !outline && s.total > 0;
    const linked = study || quizOnly;
    const el = document.createElement(linked ? "a" : "div");
    el.className = linked ? "chapter" : "chapter is-empty";
    if (study) el.href = STUDY.noteUrl(ch.id);
    else if (quizOnly) el.href = STUDY.quizUrl(ch.id);

    const meta = [];
    if (n.notes) meta.push(`노트 ${n.read}/${n.notes}`);
    if (s.total) meta.push(outline ? `문제 ${s.solved}/${s.total}` : `문제 ${s.total} · 푼 문제 ${s.solved} · 틀린 문제 ${s.wrong}`);
    el.append(span("no", ch.no), span("name", ch.title), span("meta", meta.length ? meta.join(" · ") : "준비 중"));

    if (linked) {
      const ratio = n.notes ? n.read / n.notes : s.solved / s.total;
      const bar = span("bar", "");
      const fill = span("fill", "");
      fill.style.width = `${Math.round(ratio * 100)}%`;
      bar.appendChild(fill);
      el.appendChild(bar);
    }
    li.appendChild(el);
    return li;
  }

  function renderSummary(items) {
    const box = $("summary");
    box.textContent = "";
    items.forEach(([label, value]) => {
      const item = document.createElement("div");
      item.append(span("summary-label", label), span("summary-value", String(value)));
      box.appendChild(item);
    });
  }

  // 마지막으로 연 노트부터 아직 안 읽은 노트를 찾습니다. 다 읽었으면 카드를 숨깁니다.
  function renderContinue(outlines) {
    const card = $("continue");
    const all = [];
    cfg.chapters.forEach((ch) => {
      const o = outlines[ch.id];
      if (o) o.topics.filter((t) => t.hasNote).forEach((t) => all.push({ ch, t }));
    });
    const last = STUDY.getLast();
    let start = last ? all.findIndex((x) => x.ch.id === last.ch && x.t.slug === last.t) : -1;
    if (start < 0) start = 0;
    const ordered = all.slice(start).concat(all.slice(0, start));
    const target = ordered.find((x) => !STUDY.isRead(x.ch.id, x.t.slug));
    if (!target) {
      card.hidden = true;
      return;
    }
    $("continue-label").textContent = last ? "이어서 읽기" : "처음 시작하기";
    $("continue-title").textContent = target.t.name;
    $("continue-meta").textContent = `${target.ch.no}장 ${target.ch.title}`;
    card.href = STUDY.noteUrl(target.ch.id, target.t.slug);
    card.hidden = false;
  }

  function renderSims() {
    const sims = cfg.sims || [];
    $("sims").hidden = sims.length === 0;
    const list = $("sim-list");
    list.textContent = "";
    sims.forEach((sim) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = sim.path;
      a.textContent = sim.title;
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function render(outlines) {
    $("storage-notice").hidden = QUIZ.isStorageAvailable();

    const main = $("chapters");
    main.textContent = "";
    const t = { total: 0, solved: 0, wrong: 0, notes: 0, read: 0 };
    let currentPart = null;
    let list = null;

    cfg.chapters.forEach((ch) => {
      if (ch.part !== currentPart) {
        currentPart = ch.part;
        const section = document.createElement("section");
        section.className = "part";
        const h = document.createElement("h2");
        h.textContent = ch.part;
        list = document.createElement("ol");
        list.className = "chapter-list";
        section.append(h, list);
        main.appendChild(section);
      }
      const s = STUDY.topicStats(ch.id);
      const n = noteStats(ch, outlines[ch.id]);
      t.total += s.total;
      t.solved += s.solved;
      t.wrong += s.wrong;
      t.notes += n.notes;
      t.read += n.read;
      list.appendChild(chapterItem(ch, s, n, outlines[ch.id]));
    });

    if (studyMode && Object.keys(outlines).length) {
      renderSummary([["읽은 노트", `${t.read}/${t.notes}`], ["푼 문제", `${t.solved}/${t.total}`], ["틀린 문제", t.wrong]]);
      renderContinue(outlines);
    } else {
      renderSummary([["전체 문제", t.total], ["푼 문제", t.solved], ["틀린 문제", t.wrong]]);
    }
    renderSims();
    main.removeAttribute("aria-busy");
  }

  // 오프라인에서도 열리도록 노트, 질문, 문제 파일 목록을 서비스 워커에 넘깁니다.
  function warmLater(outlines) {
    if (!("serviceWorker" in navigator)) return;
    const urls = ["./", "index.html", "note.html", "quiz.html"];
    cfg.chapters.forEach((ch) => {
      urls.push(`data/${ch.id}.js`);
      const o = outlines[ch.id];
      if (!o) return;
      urls.push(`${o.base}README.md`);
      if (o.topics.some((x) => x.hasNote)) urls.push(`${o.base}questions.md`);
      o.topics.filter((x) => x.hasNote).forEach((x) => urls.push(o.base + x.file));
    });
    if (navigator.serviceWorker.controller) STUDY.warm(urls);
    else navigator.serviceWorker.addEventListener("controllerchange", () => STUDY.warm(urls), { once: true });
  }
})();
