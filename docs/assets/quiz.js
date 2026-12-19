// 장별 문제 풀이 페이지입니다. quiz.html?s=<과목 id>&ch=<장 id> 형식으로 엽니다.
// 노트 화면에서 열 때는 &topic=<소주제 slug>가 붙고, 그 소주제가 미리 선택됩니다.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);
  const subject = QUIZ.getSubject(params.get("s"));
  const sid = subject ? subject.id : "";
  const chapter = subject ? QUIZ.getChapter(sid, params.get("ch")) : null;
  const topicParam = params.get("topic");

  let bank = null;
  let mode = "all";
  let level = "";
  let session = null;

  if (!chapter) {
    showMessage("장을 찾을 수 없습니다. 목록에서 다시 골라 주세요.");
    return;
  }

  document.title = `${chapter.no}. ${chapter.title} · ${subject.title} 문제`;
  $("chapter-no").textContent = `${subject.title} · ${chapter.no}장`;
  $("chapter-title").textContent = chapter.title;
  if (STUDY.canFetch()) {
    $("back").textContent = `${chapter.no}. ${chapter.title}`;
    $("back").href = STUDY.noteUrl(sid, chapter.id);
  } else {
    $("back").textContent = subject.title;
    $("back").href = STUDY.subjectUrl(sid);
  }

  QUIZ.loadChapter(sid, chapter.id).then((loaded) => {
    bank = loaded;
    if (!bank || bank.questions.length === 0) {
      showMessage("이 장은 아직 문제가 없습니다.");
      return;
    }
    $("storage-notice").hidden = QUIZ.isStorageAvailable();
    setupControls();
    showSetup();
  });

  function showMessage(text) {
    ["setup", "card", "result"].forEach((id) => {
      $(id).hidden = true;
    });
    $("message").textContent = text;
    $("message").hidden = false;
  }

  function show(id) {
    ["setup", "card", "result"].forEach((s) => {
      $(s).hidden = s !== id;
    });
    $("message").hidden = true;
  }

  function topicName(slug) {
    return slug ? bank.topics[slug] || slug : "";
  }

  function setupControls() {
    const select = $("topic");
    select.appendChild(new Option("전체", ""));
    const topics = [];
    bank.questions.forEach((q) => {
      if (q.topic && !topics.includes(q.topic)) topics.push(q.topic);
    });
    topics.forEach((t) => select.appendChild(new Option(topicName(t), t)));
    if (topicParam && topics.includes(topicParam)) {
      select.value = topicParam;
      if (STUDY.canFetch()) {
        $("back-note").href = STUDY.noteUrl(sid, chapter.id, topicParam);
        $("back-note").hidden = false;
      }
    }

    bindSegmented("mode", (value) => {
      mode = value;
    });
    bindSegmented("level", (value) => {
      level = value;
    });
    select.addEventListener("change", updateCount);
    $("start").addEventListener("click", () => startSession(filtered()));
    $("next").addEventListener("click", nextQuestion);
    $("retry-wrong").addEventListener("click", () => {
      startSession(session.results.filter((r) => !r.correct).map((r) => r.q));
    });
    $("restart").addEventListener("click", showSetup);
    document.addEventListener("keydown", onKey);
  }

  function bindSegmented(id, onChange) {
    const group = $(id);
    group.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-value]");
      if (!btn) return;
      group.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      onChange(btn.dataset.value);
      updateCount();
    });
  }

  function filtered() {
    const progress = QUIZ.getProgress(sid);
    const topic = $("topic").value;
    return bank.questions.filter((q) => {
      if (topic && q.topic !== topic) return false;
      if (level && String(q.level || "") !== level) return false;
      const r = progress[q.id];
      if (mode === "unsolved") return !r;
      if (mode === "wrong") return Boolean(r) && !r.correct;
      return true;
    });
  }

  function updateCount() {
    const n = filtered().length;
    $("count").textContent = n ? `${n}문제를 풉니다.` : "조건에 맞는 문제가 없습니다.";
    $("start").disabled = n === 0;
  }

  function showSetup() {
    session = null;
    show("setup");
    updateCount();
  }

  function startSession(questions) {
    const queue = questions.slice();
    if ($("shuffle").checked) {
      for (let i = queue.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    session = { queue, index: 0, results: [], answered: false };
    show("card");
    renderQuestion();
  }

  function optionButton(label, index, withKey) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option";
    b.dataset.index = String(index);
    if (withKey) {
      const key = document.createElement("span");
      key.className = "key";
      key.textContent = String(index + 1);
      b.appendChild(key);
    }
    const text = document.createElement("span");
    QUIZ.renderText(text, label);
    b.appendChild(text);
    return b;
  }

  function renderQuestion() {
    const q = session.queue[session.index];
    session.answered = false;

    const meta = [`${session.index + 1} / ${session.queue.length}`, topicName(q.topic), QUIZ.levelName(q.level)];
    $("card-meta").textContent = meta.filter(Boolean).join(" · ");
    QUIZ.renderText($("question"), q.q);
    const codeBox = $("question-code");
    codeBox.firstElementChild.textContent = q.code || "";
    codeBox.hidden = !q.code;
    $("feedback").hidden = true;
    $("next").hidden = true;

    const box = $("answers");
    box.textContent = "";
    box.className = `answers answers-${q.type}`;

    if (q.type === "short") {
      const form = document.createElement("form");
      form.className = "short";
      const input = document.createElement("input");
      input.type = "text";
      input.autocomplete = "off";
      input.placeholder = "답을 입력하세요";
      input.setAttribute("aria-label", "답");
      const submitBtn = document.createElement("button");
      submitBtn.type = "submit";
      submitBtn.className = "primary";
      submitBtn.textContent = "확인";
      form.append(input, submitBtn);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (input.value.trim()) submit(input.value, null);
      });
      box.appendChild(form);
      input.focus();
      return;
    }

    const options = q.type === "ox"
      ? [{ label: "O", value: true }, { label: "X", value: false }]
      : q.choices.map((c, i) => ({ label: c, value: i }));
    options.forEach((opt, i) => {
      const b = optionButton(opt.label, i, q.type === "choice");
      b.addEventListener("click", () => submit(opt.value, b));
      box.appendChild(b);
    });
  }

  function submit(response, button) {
    if (session.answered) return;
    session.answered = true;

    const q = session.queue[session.index];
    const correct = QUIZ.check(q, response);
    QUIZ.record(sid, q.id, correct);
    session.results.push({ q, correct });

    const box = $("answers");
    box.querySelectorAll("button, input").forEach((el) => {
      el.disabled = true;
    });
    if (q.type === "short") {
      box.querySelector("input").classList.add(correct ? "is-answer" : "is-wrong");
    } else {
      const answerIndex = q.type === "ox" ? (q.answer ? 0 : 1) : q.answer;
      box.querySelectorAll(".option").forEach((b) => {
        if (Number(b.dataset.index) === answerIndex) b.classList.add("is-answer");
      });
      if (!correct && button) button.classList.add("is-wrong");
    }

    const verdict = $("verdict");
    verdict.className = `verdict ${correct ? "ok" : "bad"}`;
    QUIZ.renderText(verdict, correct ? "정답입니다." : `오답입니다. 정답: ${QUIZ.answerText(q)}`);
    QUIZ.renderText($("explain"), q.explain || "");
    $("feedback").hidden = false;

    const next = $("next");
    next.textContent = session.index + 1 < session.queue.length ? "다음 문제" : "결과 보기";
    next.hidden = false;
    next.focus();
  }

  function nextQuestion() {
    if (!session || !session.answered) return;
    session.index += 1;
    if (session.index < session.queue.length) renderQuestion();
    else showResult();
  }

  function showResult() {
    const total = session.results.length;
    const wrong = session.results.filter((r) => !r.correct);
    $("result-title").textContent = `${total}문제 중 ${total - wrong.length}문제를 맞혔습니다.`;
    const list = $("wrong-list");
    list.textContent = "";
    wrong.forEach((r) => {
      const li = document.createElement("li");
      QUIZ.renderText(li, r.q.q);
      list.appendChild(li);
    });
    $("wrong-head").hidden = wrong.length === 0;
    $("retry-wrong").hidden = wrong.length === 0;
    show("result");
  }

  // 단축키: O/X 문제는 O, X 키, 객관식은 숫자 키, 채점 후에는 Enter로 다음 문제.
  // O, X는 한글 입력 상태에서도 동작하도록 e.key 대신 e.code로 판별합니다.
  function onKey(e) {
    if (!session || $("card").hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    const q = session.queue[session.index];
    if (session.answered) {
      if (e.key === "Enter" && e.target !== $("next")) {
        e.preventDefault();
        nextQuestion();
      }
      return;
    }
    if (e.target.tagName === "INPUT") return;
    const options = $("answers").querySelectorAll(".option");
    if (q.type === "ox" && (e.code === "KeyO" || e.code === "KeyX")) {
      options[e.code === "KeyO" ? 0 : 1].click();
    } else if (q.type === "choice" && /^[1-9]$/.test(e.key) && options[Number(e.key) - 1]) {
      options[Number(e.key) - 1].click();
    }
  }
})();
