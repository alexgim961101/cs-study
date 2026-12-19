// 장 화면과 노트 화면입니다. note.html?ch=<장 id>는 장 화면, note.html?ch=<장 id>&t=<소주제 slug>는 노트 화면입니다.
// t=questions는 장의 questions.md를 보여 줍니다.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = QUIZ.getConfig();
  const params = new URLSearchParams(window.location.search);
  const chapter = QUIZ.getChapter(params.get("ch"));
  const slug = params.get("t");
  const QUESTIONS = "questions";

  const md = new marked.Marked({ gfm: true });
  md.use({
    renderer: {
      // md 안의 HTML은 질문 답변을 접는 <details>, <summary>만 허용하고 나머지는 글자로 보여 줍니다.
      html(token) {
        return safeHtml(token.text);
      },
    },
  });

  if (!chapter) {
    showMessage("장을 찾을 수 없습니다. 목록에서 다시 골라 주세요.");
    return;
  }
  if (!STUDY.canFetch()) {
    showMessage("노트 화면은 웹 서버에서 열어야 합니다. repo 루트에서 `python3 -m http.server`를 실행한 뒤 `http://localhost:8000/docs/`를 여십시오. 문제 풀기는 파일을 직접 열어도 됩니다.");
    return;
  }

  Promise.all([STUDY.loadOutline(chapter), QUIZ.loadChapter(chapter.id)])
    .then(([outline]) => {
      if (!outline) {
        showMessage("이 장의 목차를 찾을 수 없습니다.");
        return null;
      }
      return slug ? showDoc(outline) : showOutline(outline);
    })
    .catch(() => {
      showMessage("노트를 불러오지 못했습니다. 네트워크 연결을 확인해 주세요. 한 번 열었던 노트는 오프라인에서도 열립니다.");
    });

  function safeHtml(raw) {
    const escaped = String(raw)
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return escaped.replace(/&lt;(\/?)(details|summary)&gt;/g, "<$1$2>");
  }

  function showMessage(text) {
    ["outline", "doc", "dock"].forEach((id) => {
      $(id).hidden = true;
    });
    document.body.classList.remove("has-dock");
    QUIZ.renderText($("message"), text);
    $("message").hidden = false;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function setDock(id, label, href) {
    const a = $(id);
    a.textContent = label || "";
    a.classList.toggle("is-disabled", !href);
    if (href) {
      a.href = href;
      a.removeAttribute("aria-disabled");
    } else {
      a.removeAttribute("href");
      a.setAttribute("aria-disabled", "true");
    }
  }

  function showDock() {
    $("dock").hidden = false;
    document.body.classList.add("has-dock");
  }

  // 장 화면: 소주제 목록과 읽음, 문제 풀이 현황을 보여 줍니다.
  function showOutline(outline) {
    document.title = `${chapter.no}. ${chapter.title} · ${cfg.title}`;
    $("eyebrow").textContent = `${cfg.title} · ${chapter.no}장`;
    $("title").textContent = chapter.title;
    $("title").hidden = false;
    if (outline.intro) {
      QUIZ.renderText($("lead"), outline.intro);
      $("lead").hidden = false;
    }

    const list = $("topic-list");
    list.textContent = "";
    outline.topics.forEach((t) => {
      const li = document.createElement("li");
      const item = el(t.hasNote ? "a" : "div", t.hasNote ? "topic" : "topic is-empty");
      if (t.hasNote) item.href = STUDY.noteUrl(chapter.id, t.slug);
      const read = t.hasNote && STUDY.isRead(chapter.id, t.slug);
      if (read) item.classList.add("is-read");
      const s = STUDY.topicStats(chapter.id, t.slug);
      const meta = [t.hasNote ? (read ? "읽음" : "안 읽음") : "준비 중"];
      if (s.total) meta.push(`문제 ${s.solved}/${s.total}`);
      item.append(el("span", "no", String(t.order)), el("span", "name", t.name), el("span", "meta", meta.join(" · ")));
      li.appendChild(item);
      list.appendChild(li);
    });

    const actions = $("outline-actions");
    actions.textContent = "";
    const total = STUDY.topicStats(chapter.id).total;
    if (total) {
      const a = el("a", "secondary", `장 전체 문제 ${total}개 풀기`);
      a.href = STUDY.quizUrl(chapter.id);
      actions.appendChild(a);
    }
    if (outline.topics.some((t) => t.hasNote)) {
      const a = el("a", "secondary", "질문으로 설명 연습");
      a.href = STUDY.noteUrl(chapter.id, QUESTIONS);
      actions.appendChild(a);
    }
    (cfg.sims || []).filter((sim) => sim.chapter === chapter.id).forEach((sim) => {
      const a = el("a", "secondary", `시뮬레이터: ${sim.title}`);
      a.href = sim.path;
      actions.appendChild(a);
    });
    $("outline").hidden = false;

    const notes = outline.topics.filter((t) => t.hasNote);
    if (notes.length === 0) {
      showMessage("이 장은 아직 정리한 노트가 없습니다.");
      $("outline").hidden = false;
      return;
    }
    const nextUnread = notes.find((t) => !STUDY.isRead(chapter.id, t.slug));
    setDock("dock-prev", "목록", "index.html");
    if (nextUnread) setDock("dock-main", `읽기: ${nextUnread.name}`, STUDY.noteUrl(chapter.id, nextUnread.slug));
    else setDock("dock-main", total ? "장 문제 풀기" : "질문 연습", total ? STUDY.quizUrl(chapter.id) : STUDY.noteUrl(chapter.id, QUESTIONS));
    setDock("dock-next", "질문", STUDY.noteUrl(chapter.id, QUESTIONS));
    showDock();
  }

  // 노트 화면: md를 그리고, 하단에 이전, 문제 풀기, 다음 버튼을 둡니다.
  async function showDoc(outline) {
    const notes = outline.topics.filter((t) => t.hasNote);
    const isQuestions = slug === QUESTIONS;
    const topic = isQuestions ? null : notes.find((t) => t.slug === slug);
    if (!isQuestions && !topic) {
      showMessage("아직 정리하지 않은 소주제입니다.");
      return;
    }

    const dir = STUDY.dirOf(chapter);
    const doc = await STUDY.fetchDoc(dir, isQuestions ? "questions.md" : topic.file);
    if (!doc) {
      showMessage("노트 파일을 찾을 수 없습니다.");
      return;
    }

    const label = isQuestions ? "질문" : topic.name;
    document.title = `${label} · ${chapter.title} · ${cfg.title}`;
    $("back").textContent = `${chapter.no}. ${chapter.title}`;
    $("back").href = STUDY.noteUrl(chapter.id);
    $("eyebrow").textContent = isQuestions
      ? `${chapter.no}장 · 말로 설명하기`
      : `${chapter.no}장 · ${outline.topics.indexOf(topic) + 1} / ${outline.topics.length}`;

    const article = $("doc");
    article.innerHTML = md.parse(doc.text);
    fixDocument(article, dir, doc.base);
    article.hidden = false;

    if (isQuestions) {
      const last = notes[notes.length - 1];
      setDock("dock-prev", "이전", last ? STUDY.noteUrl(chapter.id, last.slug) : "");
      const total = STUDY.topicStats(chapter.id).total;
      setDock("dock-main", total ? `장 문제 ${total}개 풀기` : "문제 준비 중", total ? STUDY.quizUrl(chapter.id) : "");
      setDock("dock-next", "장 목록", STUDY.noteUrl(chapter.id));
      showDock();
      return;
    }

    STUDY.setLast(chapter.id, topic.slug);
    observeEnd(topic.slug);

    const i = notes.indexOf(topic);
    const prev = notes[i - 1];
    const next = notes[i + 1];
    const s = STUDY.topicStats(chapter.id, topic.slug);
    setDock("dock-prev", prev ? "이전" : "장 목록", prev ? STUDY.noteUrl(chapter.id, prev.slug) : STUDY.noteUrl(chapter.id));
    setDock("dock-main", s.total ? `문제 ${s.total}개 풀기` : "문제 준비 중", s.total ? STUDY.quizUrl(chapter.id, topic.slug) : "");
    setDock("dock-next", next ? "다음" : "질문", next ? STUDY.noteUrl(chapter.id, next.slug) : STUDY.noteUrl(chapter.id, QUESTIONS));
    showDock();
  }

  // 노트 끝이 화면에 보이면 읽은 것으로 기록합니다.
  function observeEnd(topicSlug) {
    if (!("IntersectionObserver" in window)) {
      STUDY.markRead(chapter.id, topicSlug);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        STUDY.markRead(chapter.id, topicSlug);
        io.disconnect();
      }
    });
    io.observe($("doc-end"));
  }

  function fixDocument(root, dir, base) {
    root.querySelectorAll("a[href]").forEach((a) => {
      const target = resolveHref(a.getAttribute("href"), dir);
      if (!target) {
        a.removeAttribute("href");
        return;
      }
      a.setAttribute("href", target.url);
      if (target.external) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
    });
    root.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src") || "";
      // 노트 그림은 repo 안의 파일만 씁니다. 외부 주소와 data: URL은 지웁니다.
      if (/^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith("/")) {
        img.remove();
        return;
      }
      img.src = base + src;
      img.loading = "lazy";
      img.decoding = "async";
    });
    root.querySelectorAll("table").forEach((table) => {
      const wrap = el("div", "table-wrap");
      table.replaceWith(wrap);
      wrap.appendChild(table);
    });
    root.querySelectorAll("pre").forEach((pre) => {
      pre.tabIndex = 0;
    });
  }

  // md 안의 상대 링크를 사이트 주소로 바꿉니다. 노트 링크는 note.html로, 나머지 repo 파일은 GitHub로 보냅니다.
  function resolveHref(href, dir) {
    if (!href) return null;
    if (/^https?:\/\//i.test(href)) return { url: href, external: true };
    if (href.startsWith("#")) return { url: href };
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return null;
    let url;
    try {
      url = new URL(href, `https://repo.invalid/${dir}/`);
    } catch (e) {
      return null;
    }
    const path = decodeURIComponent(url.pathname);
    const m = path.match(/^\/(\d\d-[a-z0-9-]+)\/(?:([A-Za-z0-9-]+)\.md)?$/);
    const ch = m ? STUDY.findChapterByDir(m[1]) : null;
    if (ch) {
      if (!m[2] || m[2] === "README") return { url: STUDY.noteUrl(ch.id) };
      return { url: STUDY.noteUrl(ch.id, m[2]) + url.hash };
    }
    if (path === "/" || path === "/README.md") return { url: "index.html" };
    return { url: `${cfg.repoUrl}/blob/main${path}${url.hash}`, external: true };
  }
})();
