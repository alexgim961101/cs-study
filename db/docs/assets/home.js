// 문제집 목록 페이지입니다. 장별 문제 수와 풀이 기록을 보여 줍니다.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = QUIZ.getConfig();

  document.title = `${cfg.title} 문제집`;
  $("title").textContent = `${cfg.title} 문제집`;
  $("repo-link").href = cfg.repoUrl;

  $("reset").addEventListener("click", () => {
    if (!window.confirm("이 문제집의 풀이 기록을 모두 지울까요?")) return;
    QUIZ.resetProgress();
    render();
  });

  Promise.all(cfg.chapters.map((ch) => QUIZ.loadChapter(ch.id))).then(render);

  function span(className, text) {
    const el = document.createElement("span");
    el.className = className;
    el.textContent = text;
    return el;
  }

  function stats(ch, progress) {
    const bank = QUIZ.getBank(ch.id);
    const questions = bank ? bank.questions : [];
    let solved = 0;
    let wrong = 0;
    questions.forEach((q) => {
      const r = progress[q.id];
      if (!r) return;
      solved += 1;
      if (!r.correct) wrong += 1;
    });
    return { total: questions.length, solved, wrong };
  }

  function chapterItem(ch, s) {
    const li = document.createElement("li");
    const el = document.createElement(s.total ? "a" : "div");
    el.className = s.total ? "chapter" : "chapter is-empty";
    if (s.total) el.href = `quiz.html?ch=${encodeURIComponent(ch.id)}`;
    el.append(
      span("no", ch.no),
      span("name", ch.title),
      span("meta", s.total ? `문제 ${s.total} · 푼 문제 ${s.solved} · 틀린 문제 ${s.wrong}` : "준비 중"),
    );
    if (s.total) {
      const bar = span("bar", "");
      const fill = span("fill", "");
      fill.style.width = `${Math.round((s.solved / s.total) * 100)}%`;
      bar.appendChild(fill);
      el.appendChild(bar);
    }
    li.appendChild(el);
    return li;
  }

  function renderSummary(t) {
    const box = $("summary");
    box.textContent = "";
    [["전체 문제", t.total], ["푼 문제", t.solved], ["틀린 문제", t.wrong]].forEach(([label, value]) => {
      const item = document.createElement("div");
      item.append(span("summary-label", label), span("summary-value", String(value)));
      box.appendChild(item);
    });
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

  function render() {
    const progress = QUIZ.getProgress();
    $("storage-notice").hidden = QUIZ.isStorageAvailable();

    const main = $("chapters");
    main.textContent = "";
    const totals = { total: 0, solved: 0, wrong: 0 };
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
      const s = stats(ch, progress);
      totals.total += s.total;
      totals.solved += s.solved;
      totals.wrong += s.wrong;
      list.appendChild(chapterItem(ch, s));
    });

    renderSummary(totals);
    renderSims();
    main.removeAttribute("aria-busy");
  }
})();
