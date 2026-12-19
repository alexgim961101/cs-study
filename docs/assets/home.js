// 첫 화면과 과목 화면입니다. index.html은 과목 목록, index.html?s=<과목 id>는 그 과목의 장 목록입니다.
// 두 화면 모두 노트 읽기 현황, 문제 풀이 기록, 이어서 읽을 노트를 보여 줍니다.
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

  $("reset").addEventListener("click", () => {
    const question = subject
      ? `${subject.title} 과목의 풀이 기록과 읽은 노트 기록을 모두 지울까요?`
      : "모든 과목의 풀이 기록과 읽은 노트 기록을 지울까요?";
    if (!window.confirm(question)) return;
    subjects.forEach((s) => {
      QUIZ.resetProgress(s.id);
      STUDY.resetReading(s.id);
    });
    load();
  });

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

  function chapterStats(s, ch, outline) {
    const q = STUDY.topicStats(s.id, ch.id);
    const notes = outline ? outline.topics.filter((t) => t.hasNote) : [];
    const read = notes.filter((t) => STUDY.isRead(s.id, ch.id, t.slug)).length;
    return { ...q, notes: notes.length, read };
  }

  function subjectStats(s, outlines) {
    const total = { total: 0, solved: 0, wrong: 0, notes: 0, read: 0 };
    s.chapters.forEach((ch) => {
      const c = chapterStats(s, ch, outlines[ch.id]);
      Object.keys(total).forEach((k) => { total[k] += c[k]; });
    });
    return total;
  }

  // 목록 한 줄입니다. 과목 목록과 장 목록이 같은 모양을 씁니다.
  function row(no, name, st, href, hasOutline) {
    const li = document.createElement("li");
    const el = document.createElement(href ? "a" : "div");
    el.className = href ? "chapter" : "chapter is-empty";
    if (href) el.href = href;

    const meta = [];
    if (st.notes) meta.push(`노트 ${st.read}/${st.notes}`);
    if (st.total) meta.push(hasOutline ? `문제 ${st.solved}/${st.total}` : `문제 ${st.total} · 푼 문제 ${st.solved} · 틀린 문제 ${st.wrong}`);
    el.append(span("no", no), span("name", name), span("meta", meta.length ? meta.join(" · ") : "준비 중"));

    if (st.notes || st.total) {
      const ratio = st.notes ? st.read / st.notes : st.solved / st.total;
      const bar = span("bar", "");
      const fill = span("fill", "");
      fill.style.width = `${Math.round(ratio * 100)}%`;
      bar.appendChild(fill);
      el.appendChild(bar);
    }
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
    const t = { total: 0, solved: 0, wrong: 0, notes: 0, read: 0 };
    subjects.forEach((s) => {
      const st = subjectStats(s, outlines[s.id] || {});
      Object.keys(t).forEach((k) => { t[k] += st[k]; });
      list.appendChild(row(s.short, s.title, st, STUDY.subjectUrl(s.id), studyMode));
    });
    return t;
  }

  function renderChapters(outlines) {
    const o = outlines[subject.id] || {};
    const t = { total: 0, solved: 0, wrong: 0, notes: 0, read: 0 };
    let currentPart = null;
    let list = null;
    subject.chapters.forEach((ch) => {
      if (ch.part !== currentPart) {
        currentPart = ch.part;
        list = section(ch.part);
      }
      const st = chapterStats(subject, ch, o[ch.id]);
      Object.keys(t).forEach((k) => { t[k] += st[k]; });
      const study = Boolean(o[ch.id]) && (st.notes > 0 || st.total > 0);
      const quizOnly = !o[ch.id] && st.total > 0;
      const href = study ? STUDY.noteUrl(subject.id, ch.id) : quizOnly ? STUDY.quizUrl(subject.id, ch.id) : "";
      list.appendChild(row(ch.no, ch.title, st, href, Boolean(o[ch.id])));
    });
    return t;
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

  // 과목 안에서 마지막으로 연 노트부터 아직 안 읽은 노트를 찾습니다.
  function nextUnread(s, outlines) {
    const all = [];
    s.chapters.forEach((ch) => {
      const o = outlines[ch.id];
      if (o) o.topics.filter((t) => t.hasNote).forEach((t) => all.push({ s, ch, t }));
    });
    const last = STUDY.getLast(s.id);
    let start = last ? all.findIndex((x) => x.ch.id === last.ch && x.t.slug === last.t) : -1;
    if (start < 0) start = 0;
    const ordered = all.slice(start).concat(all.slice(0, start));
    return ordered.find((x) => !STUDY.isRead(s.id, x.ch.id, x.t.slug)) || null;
  }

  // 가장 최근에 읽은 과목부터 안 읽은 노트를 찾습니다. 모두 읽었으면 카드를 숨깁니다.
  function renderContinue(outlines) {
    const card = $("continue");
    const lastAt = (s) => {
      const last = STUDY.getLast(s.id);
      return last ? last.at : "";
    };
    const ordered = subjects.slice().sort((a, b) => (lastAt(b) > lastAt(a) ? 1 : lastAt(b) < lastAt(a) ? -1 : 0));
    let target = null;
    for (const s of ordered) {
      target = nextUnread(s, outlines[s.id] || {});
      if (target) break;
    }
    if (!target) {
      card.hidden = true;
      return;
    }
    const chapterLabel = `${target.ch.no}장 ${target.ch.title}`;
    $("continue-label").textContent = ordered.some(lastAt) ? "이어서 읽기" : "처음 시작하기";
    $("continue-title").textContent = target.t.name;
    $("continue-meta").textContent = subject ? chapterLabel : `${target.s.title} · ${chapterLabel}`;
    card.href = STUDY.noteUrl(target.s.id, target.ch.id, target.t.slug);
    card.hidden = false;
  }

  function renderSims() {
    const sims = subject ? subject.sims || [] : [];
    $("sims").hidden = sims.length === 0;
    const list = $("sim-list");
    list.textContent = "";
    sims.forEach((sim) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = sim.path;
      a.textContent = sim.title;
      const ch = subject.chapters.find((c) => c.id === sim.chapter);
      if (ch) {
        const meta = document.createElement("small");
        meta.textContent = `${ch.no}장 ${ch.title}`;
        a.appendChild(meta);
      }
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function render(outlines) {
    $("storage-notice").hidden = QUIZ.isStorageAvailable();
    $("chapters").textContent = "";
    const t = subject ? renderChapters(outlines) : renderSubjects(outlines);
    const hasOutlines = subjects.some((s) => outlines[s.id] && Object.keys(outlines[s.id]).length);

    if (studyMode && hasOutlines) {
      renderSummary([["읽은 노트", `${t.read}/${t.notes}`], ["푼 문제", `${t.solved}/${t.total}`], ["틀린 문제", t.wrong]]);
      renderContinue(outlines);
    } else {
      renderSummary([["전체 문제", t.total], ["푼 문제", t.solved], ["틀린 문제", t.wrong]]);
    }
    renderSims();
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
