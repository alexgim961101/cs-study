// 장 화면과 노트 화면입니다. note.html?s=<과목 id>&ch=<장 id>는 장 화면, 여기에 &t=<소주제 slug>를 붙이면 노트 화면입니다.
// t=questions는 장의 questions.md를 보여 줍니다.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = QUIZ.getConfig();
  const params = new URLSearchParams(window.location.search);
  const subject = QUIZ.getSubject(params.get("s"));
  const sid = subject ? subject.id : "";
  const chapter = subject ? QUIZ.getChapter(sid, params.get("ch")) : null;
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
  $("back").textContent = subject.title;
  $("back").href = STUDY.subjectUrl(sid);
  if (!STUDY.canFetch()) {
    showMessage("노트 화면은 웹 서버에서 열어야 합니다. repo 루트에서 `python3 -m http.server`를 실행한 뒤 `http://localhost:8000/docs/`를 여십시오. 문제 풀기는 파일을 직접 열어도 됩니다.");
    return;
  }

  Promise.all([STUDY.loadOutline(sid, chapter), QUIZ.loadChapter(sid, chapter.id)])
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
    document.title = `${chapter.no}. ${chapter.title} · ${subject.title}`;
    $("eyebrow").textContent = `${subject.title} · ${chapter.no}장`;
    $("title").textContent = chapter.title;
    $("title").hidden = false;
    if (outline.intro) {
      QUIZ.renderText($("lead"), outline.intro);
      $("lead").hidden = false;
    }
    if (outline.map && !$("chapter-map")) {
      const img = document.createElement("img");
      img.id = "chapter-map";
      img.className = "chapter-map";
      img.src = outline.base + outline.map.src;
      img.alt = outline.map.alt;
      img.decoding = "async";
      $("lead").after(img);
    }

    const list = $("topic-list");
    list.textContent = "";
    outline.topics.forEach((t) => {
      const li = document.createElement("li");
      const item = el(t.hasNote ? "a" : "div", t.hasNote ? "topic" : "topic is-empty");
      if (t.hasNote) item.href = STUDY.noteUrl(sid, chapter.id, t.slug);
      const read = t.hasNote && STUDY.isRead(sid, chapter.id, t.slug);
      if (read) item.classList.add("is-read");
      const s = STUDY.topicStats(sid, chapter.id, t.slug);
      const meta = [t.hasNote ? (read ? "읽음" : "안 읽음") : "준비 중"];
      if (s.total) meta.push(`문제 ${s.solved}/${s.total}`);
      item.append(el("span", "no", String(t.order)), el("span", "name", t.name), el("span", "meta", meta.join(" · ")));
      li.appendChild(item);
      list.appendChild(li);
    });

    const actions = $("outline-actions");
    actions.textContent = "";
    const total = STUDY.topicStats(sid, chapter.id).total;
    if (total) {
      const a = el("a", "secondary", `장 전체 문제 ${total}개 풀기`);
      a.href = STUDY.quizUrl(sid, chapter.id);
      actions.appendChild(a);
    }
    if (outline.topics.some((t) => t.hasNote)) {
      const a = el("a", "secondary", "질문으로 설명 연습");
      a.href = STUDY.noteUrl(sid, chapter.id, QUESTIONS);
      actions.appendChild(a);
    }
    $("outline").hidden = false;

    const notes = outline.topics.filter((t) => t.hasNote);
    if (notes.length === 0) {
      showMessage("이 장은 아직 정리한 노트가 없습니다.");
      $("outline").hidden = false;
      return;
    }
    const nextUnread = notes.find((t) => !STUDY.isRead(sid, chapter.id, t.slug));
    setDock("dock-prev", "목록", STUDY.subjectUrl(sid));
    if (nextUnread) setDock("dock-main", `읽기: ${nextUnread.name}`, STUDY.noteUrl(sid, chapter.id, nextUnread.slug));
    else setDock("dock-main", total ? "장 문제 풀기" : "질문 연습", total ? STUDY.quizUrl(sid, chapter.id) : STUDY.noteUrl(sid, chapter.id, QUESTIONS));
    setDock("dock-next", "질문", STUDY.noteUrl(sid, chapter.id, QUESTIONS));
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

    const path = STUDY.pathOf(sid, chapter);
    const doc = await STUDY.fetchDoc(path, isQuestions ? "questions.md" : topic.file);
    if (!doc) {
      showMessage("노트 파일을 찾을 수 없습니다.");
      return;
    }

    const label = isQuestions ? "질문" : topic.name;
    document.title = `${label} · ${chapter.title} · ${subject.title}`;
    $("back").textContent = `${chapter.no}. ${chapter.title}`;
    $("back").href = STUDY.noteUrl(sid, chapter.id);
    $("eyebrow").textContent = isQuestions
      ? `${chapter.no}장 · 말로 설명하기`
      : `${chapter.no}장 · ${outline.topics.indexOf(topic) + 1} / ${outline.topics.length}`;

    const article = $("doc");
    article.innerHTML = md.parse(doc.text);
    fixDocument(article, path, doc.base);
    article.hidden = false;

    if (isQuestions) {
      const last = notes[notes.length - 1];
      setDock("dock-prev", "이전", last ? STUDY.noteUrl(sid, chapter.id, last.slug) : "");
      const total = STUDY.topicStats(sid, chapter.id).total;
      setDock("dock-main", total ? `장 문제 ${total}개 풀기` : "문제 준비 중", total ? STUDY.quizUrl(sid, chapter.id) : "");
      setDock("dock-next", "장 목록", STUDY.noteUrl(sid, chapter.id));
      showDock();
      return;
    }

    STUDY.setLast(sid, chapter.id, topic.slug);
    observeEnd(topic.slug);

    const i = notes.indexOf(topic);
    const prev = notes[i - 1];
    const next = notes[i + 1];
    const s = STUDY.topicStats(sid, chapter.id, topic.slug);
    setDock("dock-prev", prev ? "이전" : "장 목록", prev ? STUDY.noteUrl(sid, chapter.id, prev.slug) : STUDY.noteUrl(sid, chapter.id));
    setDock("dock-main", s.total ? `문제 ${s.total}개 풀기` : "문제 준비 중", s.total ? STUDY.quizUrl(sid, chapter.id, topic.slug) : "");
    setDock("dock-next", next ? "다음" : "질문", next ? STUDY.noteUrl(sid, chapter.id, next.slug) : STUDY.noteUrl(sid, chapter.id, QUESTIONS));
    showDock();
  }

  // 노트 끝이 화면에 보이면 읽은 것으로 기록합니다.
  function observeEnd(topicSlug) {
    if (!("IntersectionObserver" in window)) {
      STUDY.markRead(sid, chapter.id, topicSlug);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        STUDY.markRead(sid, chapter.id, topicSlug);
        io.disconnect();
      }
    });
    io.observe($("doc-end"));
  }

  function fixDocument(root, path, base) {
    embedSims(root, path);
    root.querySelectorAll("a[href]").forEach((a) => {
      const target = resolveHref(a.getAttribute("href"), path);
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

  // 인터랙티브 화면(docs/sim/) 링크 하나만 있는 문단은 노트 안에 화면을 넣습니다. 글 중간의 링크는 그대로 둡니다.
  function embedSims(root, path) {
    root.querySelectorAll("p").forEach((p) => {
      const links = p.querySelectorAll("a[href]");
      if (links.length !== 1 || p.textContent.trim() !== links[0].textContent.trim()) return;
      const target = resolveHref(links[0].getAttribute("href"), path);
      if (!target || !target.sim) return;
      const figure = el("figure", "sim-embed");
      const frame = document.createElement("iframe");
      frame.src = `${target.url}?embed=1`;
      frame.title = links[0].textContent;
      frame.loading = "lazy";
      const caption = document.createElement("figcaption");
      const open = el("a", "", "전체 화면으로 열기");
      open.href = target.url;
      caption.appendChild(open);
      figure.append(frame, caption);
      p.replaceWith(figure);
    });
  }

  // 인터랙티브 화면이 알려 준 내용 높이로 iframe 높이를 맞춥니다. 같은 origin의 메시지만 받습니다.
  window.addEventListener("message", (e) => {
    if (e.origin !== window.location.origin || !e.data || e.data.type !== "sim-height") return;
    const height = Number(e.data.height);
    if (!Number.isFinite(height)) return;
    document.querySelectorAll(".sim-embed iframe").forEach((frame) => {
      if (frame.contentWindow === e.source) frame.style.height = `${Math.min(Math.max(height, 160), 2400)}px`;
    });
  });

  // md 안의 상대 링크를 사이트 주소로 바꿉니다. 노트 링크는 note.html로, 나머지 repo 파일은 GitHub로 보냅니다.
  // path는 지금 노트가 있는 장 폴더의 repo 경로입니다(예: os/01-overview). 다른 과목 노트로 가는 링크도 같은 방식으로 바꿉니다.
  function resolveHref(href, path) {
    if (!href) return null;
    if (/^https?:\/\//i.test(href)) return { url: href, external: true };
    if (href.startsWith("#")) return { url: href };
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return null;
    let url;
    try {
      url = new URL(href, `https://repo.invalid/${path}/`);
    } catch (e) {
      return null;
    }
    const target = decodeURIComponent(url.pathname);
    const sim = target.match(/^\/docs\/sim\/([a-z0-9-]+)\/([a-z0-9-]+)\.html$/);
    if (sim && QUIZ.getSubject(sim[1])) return { url: `sim/${sim[1]}/${sim[2]}.html`, sim: true };
    const m = target.match(/^\/([a-z0-9-]+)\/(\d\d-[a-z0-9-]+)\/(?:([A-Za-z0-9-]+)\.md)?$/);
    const found = m ? STUDY.findByPath(m[1], m[2]) : null;
    if (found) {
      const s = found.subject.id;
      const c = found.chapter.id;
      if (!m[3] || m[3] === "README") return { url: STUDY.noteUrl(s, c) };
      return { url: STUDY.noteUrl(s, c, m[3]) + url.hash };
    }
    const home = target.match(/^\/([a-z0-9-]+)\/(?:README\.md)?$/);
    if (home && QUIZ.getSubject(home[1])) return { url: STUDY.subjectUrl(home[1]) };
    if (target === "/" || target === "/README.md") return { url: "index.html" };
    return { url: `${cfg.repoUrl}/blob/main${target}${url.hash}`, external: true };
  }
})();
