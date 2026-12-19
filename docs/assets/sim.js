// 인터랙티브 화면(시뮬레이터) 공통 틀입니다.
// 화면마다 무대(#stage) 마크업과 단계 데이터만 정의하면, 선택 버튼, 설명, 이전과 다음 버튼은 이 파일이 만듭니다.
//
// 무대 요소 속성
// - data-k="이름": 단계의 on, bad, ok, show, hide가 가리키는 이름입니다. 공백으로 여러 이름을 줄 수 있습니다.
// - data-v="이름": 단계의 set이 글자를 바꾸는 자리입니다. 처음 글자가 초기값입니다.
// - class="reveal": show로 드러나기 전까지 자리만 차지하고 보이지 않습니다. 높이가 바뀌지 않게 하려는 목적입니다.
//
// 단계 데이터
// { text, on: [], bad: [], ok: [], show: [], hide: [], set: { 이름: 글자 }, attr: { 이름: 값 } }
// show, hide, set, attr는 앞 단계부터 누적되고, on, bad, ok는 그 단계에만 적용됩니다.
// attr는 카드(#sim)의 data-<이름> 속성이 되어 CSS가 색을 바꾸는 데 씁니다.
// data-k와 data-v는 무대 밖(카드 머리의 모드 표시 등)에 있어도 됩니다.
(function () {
  "use strict";

  const params = new URLSearchParams(window.location.search);
  const embedded = params.has("embed") || window.self !== window.top;
  if (embedded) document.documentElement.classList.add("is-embed");

  function renderText(el, text) {
    el.textContent = "";
    String(text || "").split("`").forEach((part, i) => {
      if (i % 2 === 1) {
        const code = document.createElement("code");
        code.textContent = part;
        el.appendChild(code);
      } else if (part) {
        el.appendChild(document.createTextNode(part));
      }
    });
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // 노트 안에 넣었을 때 부모 페이지가 iframe 높이를 맞추도록 내용 높이를 알립니다.
  function reportHeight() {
    if (!embedded || !window.parent) return;
    const h = Math.ceil(document.documentElement.getBoundingClientRect().height);
    window.parent.postMessage({ type: "sim-height", height: h }, window.location.origin);
  }

  function select(scope, key) {
    return scope.querySelectorAll(`[data-k~="${key}"]`);
  }

  function run(def) {
    const root = document.getElementById("sim");
    const stage = document.getElementById("stage");
    const axes = def.axes || [];
    const choice = {};
    axes.forEach((a) => { choice[a.id] = a.options[0].id; });

    const initialText = new Map();
    root.querySelectorAll("[data-v]").forEach((node) => initialText.set(node, node.textContent));
    const initialAttr = { ...(def.attr || {}) };

    const axisBox = el("div", "sim-axes");
    axes.forEach((axis) => {
      const group = el("div", ["sim-choices", axis.grid ? "is-grid" : "", axis.wide ? "is-wide" : ""].join(" ").trim());
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", axis.label || axis.id);
      const buttons = el("div", axis.grid ? "sim-grid" : "segmented");
      axis.options.forEach((opt) => {
        const b = el("button", "", opt.label);
        b.type = "button";
        b.dataset.value = opt.id;
        b.setAttribute("aria-pressed", String(opt.id === choice[axis.id]));
        b.addEventListener("click", () => {
          choice[axis.id] = opt.id;
          buttons.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          load();
        });
        buttons.appendChild(b);
      });
      group.appendChild(buttons);
      axisBox.appendChild(group);
    });
    if (axes.length) stage.before(axisBox);

    const caption = el("p", "sim-caption");
    caption.setAttribute("aria-live", "polite");
    const nav = el("div", "sim-nav");
    const prev = el("button", "sim-prev", "이전");
    const count = el("span", "sim-count");
    const next = el("button", "sim-next", "다음");
    prev.type = "button";
    next.type = "button";
    nav.append(prev, count, next);
    stage.after(caption, nav);
    if (def.footnote) {
      const foot = el("p", "sim-foot");
      renderText(foot, def.footnote);
      nav.after(foot);
    }

    let steps = [];
    let index = 0;

    function scenarioKey() {
      return axes.length ? axes.map((a) => choice[a.id]).join("/") : "default";
    }

    function load() {
      const s = def.scenarios[scenarioKey()];
      if (!s) throw new Error(`단계 데이터가 없습니다: ${scenarioKey()}`);
      steps = s;
      index = 0;
      render();
    }

    function render() {
      root.querySelectorAll("[data-k]").forEach((node) => node.classList.remove("is-on", "is-past", "is-bad", "is-ok"));
      initialText.forEach((text, node) => { node.textContent = text; });
      const shown = new Set();
      const attr = { ...initialAttr };
      for (let i = 0; i <= index; i += 1) {
        const s = steps[i];
        (s.show || []).forEach((k) => shown.add(k));
        (s.hide || []).forEach((k) => shown.delete(k));
        Object.assign(attr, s.attr || {});
        Object.entries(s.set || {}).forEach(([k, v]) => {
          root.querySelectorAll(`[data-v="${k}"]`).forEach((node) => { node.textContent = v; });
        });
        if (def.trail && i < index) (s.on || []).forEach((k) => select(root, k).forEach((node) => node.classList.add("is-past")));
      }
      root.querySelectorAll(".reveal").forEach((node) => {
        const keys = (node.dataset.k || "").split(/\s+/);
        node.classList.toggle("is-shown", keys.some((k) => shown.has(k)));
      });
      Object.keys(attr).forEach((k) => { root.dataset[k] = attr[k]; });
      const step = steps[index];
      // 지금 단계가 가리키는 요소만 또렷하게 보이도록 나머지를 흐리게 합니다.
      stage.classList.toggle("has-focus", Boolean((step.on || []).length || (step.bad || []).length || (step.ok || []).length));
      (step.on || []).forEach((k) => select(root, k).forEach((node) => { node.classList.remove("is-past"); node.classList.add("is-on"); }));
      (step.bad || []).forEach((k) => select(root, k).forEach((node) => node.classList.add("is-bad")));
      (step.ok || []).forEach((k) => select(root, k).forEach((node) => node.classList.add("is-ok")));
      renderText(caption, step.text);
      count.textContent = `${index + 1} / ${steps.length}`;
      prev.disabled = index === 0;
      next.textContent = index === steps.length - 1 ? "처음부터" : "다음";
      if (def.onStep) def.onStep(step, index, stage);
    }

    prev.addEventListener("click", () => {
      if (index > 0) { index -= 1; render(); }
    });
    next.addEventListener("click", () => {
      index = index === steps.length - 1 ? 0 : index + 1;
      render();
    });
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") next.click();
      else if (e.key === "ArrowLeft") prev.click();
    });

    load();
    if ("ResizeObserver" in window) new ResizeObserver(reportHeight).observe(document.body);
    window.addEventListener("load", reportHeight);
    reportHeight();
  }

  window.SIM = { run, renderText };
})();
