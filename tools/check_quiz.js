// 문제 데이터 검사기. 사용: node tools/check_quiz.js <과목 id> <장 id> (repo 루트에서 실행)
// 형식, 소주제별 문제 수, 난이도 비율, 정답 위치 분포를 검사합니다. 기준은 repo 루트 CLAUDE.md의 "문제 작성 기준"에 있습니다.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repo = path.resolve(__dirname, "..");
const [sid, ch] = process.argv.slice(2);
if (!sid || !ch) {
  console.error("사용: node tools/check_quiz.js <과목 id> <장 id>  예: node tools/check_quiz.js os overview");
  process.exit(2);
}

const errors = [];
const warnings = [];
let cfg = null;
const banks = {};
const ctx = { console, QUIZ: { configure: (c) => { cfg = c; }, register: (s, id, b) => { banks[`${s}/${id}`] = b; } } };
vm.createContext(ctx);

function load(file) {
  vm.runInContext(fs.readFileSync(file, "utf8"), ctx, { filename: file });
}

load(path.join(repo, "docs/data/chapters.js"));
const subject = cfg.subjects.find((s) => s.id === sid);
const chapter = subject && subject.chapters.find((c) => c.id === ch);
if (!chapter) {
  console.error(`장 id를 찾을 수 없습니다: ${ch}`);
  process.exit(2);
}
const dataFile = path.join(repo, `docs/data/${sid}/${ch}.js`);
try {
  load(dataFile);
} catch (e) {
  console.error(`데이터 파일 실행 오류: ${e.message}`);
  process.exit(1);
}
const bank = banks[`${sid}/${ch}`];
if (!bank) {
  console.error(`QUIZ.register("${sid}", "${ch}", ...) 호출이 없습니다.`);
  process.exit(1);
}

// 장 README의 소주제 표에서 slug와 우선 여부를 읽습니다.
const readme = fs.readFileSync(path.join(repo, sid, `${chapter.no}-${ch}/README.md`), "utf8");
const readmeTopics = {};
for (const line of readme.split("\n")) {
  const m = line.match(/^\|\s*\d+\s*\|.*\|\s*`([^`]+)\.md`\s*\|\s*(O?)\s*\|/);
  if (m) readmeTopics[m[1]] = m[2] === "O";
}

const topics = bank.topics || {};
for (const slug of Object.keys(readmeTopics)) {
  if (!topics[slug]) errors.push(`topics에 README의 소주제가 없습니다: ${slug}`);
}
for (const slug of Object.keys(topics)) {
  if (!(slug in readmeTopics)) errors.push(`README에 없는 소주제가 topics에 있습니다: ${slug}`);
}

const BANNED = [/—/];
const questions = bank.questions || [];
const seen = new Set();
const perTopic = {};
const levels = { 1: 0, 2: 0, 3: 0 };
const types = { ox: 0, choice: 0, short: 0 };
const choicePos = [0, 0, 0, 0];
const oxAns = { true: 0, false: 0 };
let longestAnswer = 0;

function strings(q) {
  const out = [q.q, q.explain, q.code];
  if (Array.isArray(q.choices)) out.push(...q.choices);
  out.push(...[].concat(q.answer).filter((a) => typeof a === "string"));
  return out.filter((s) => typeof s === "string");
}

questions.forEach((q, i) => {
  const where = q && q.id ? q.id : `#${i}`;
  if (!q || typeof q !== "object") return errors.push(`${where}: 객체가 아닙니다`);
  if (typeof q.id !== "string" || !new RegExp(`^${ch}-\\d{3}$`).test(q.id)) errors.push(`${where}: id 형식은 ${ch}-NNN 이어야 합니다`);
  if (seen.has(q.id)) errors.push(`${where}: 중복 id`);
  seen.add(q.id);
  if (!topics[q.topic]) errors.push(`${where}: topic이 topics에 없습니다 (${q.topic})`);
  if (![1, 2, 3].includes(q.level)) errors.push(`${where}: level은 1, 2, 3 중 하나여야 합니다`);
  else levels[q.level] += 1;
  if (typeof q.q !== "string" || q.q.trim().length < 8) errors.push(`${where}: q가 비었거나 너무 짧습니다`);
  if (typeof q.explain !== "string" || q.explain.trim().length < 40) errors.push(`${where}: explain이 없거나 40자 미만입니다`);
  if (q.code !== undefined && (typeof q.code !== "string" || !q.code.trim())) errors.push(`${where}: code는 비어 있지 않은 문자열이어야 합니다`);
  // 노트의 코드 블록과 같은 기준입니다. 390px 화면에 영문 39자가 들어가고, 한글처럼 넓은 글자는 1.5자로 셉니다.
  if (typeof q.code === "string") {
    const wide = q.code.split("\n").find((l) => [...l].reduce((w, c) => w + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/.test(c) ? 1.5 : 1), 0) > 39);
    if (wide) warnings.push(`${where}: code 줄이 휴대폰 한 줄을 넘어 가로 스크롤이 생깁니다: ${wide.slice(0, 30)}...`);
  }
  switch (q.type) {
    case "ox":
      if (typeof q.answer !== "boolean") errors.push(`${where}: ox answer는 true/false`);
      else oxAns[q.answer] += 1;
      break;
    case "choice":
      if (!Array.isArray(q.choices) || q.choices.length !== 4) errors.push(`${where}: choices는 4개여야 합니다`);
      else if (new Set(q.choices.map((c) => String(c).trim())).size !== 4) errors.push(`${where}: 선택지가 중복됩니다`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) errors.push(`${where}: choice answer는 0~3`);
      else choicePos[q.answer] += 1;
      // 정답만 유난히 긴 선택지는 내용을 몰라도 맞히게 합니다.
      if (Array.isArray(q.choices) && Number.isInteger(q.answer)) {
        const lens = q.choices.map((c) => String(c).length);
        const others = lens.filter((_, k) => k !== q.answer);
        if (lens[q.answer] > Math.max(...others) * 1.15) longestAnswer += 1;
      }
      break;
    case "short": {
      const ans = [].concat(q.answer);
      if (!ans.length || ans.some((a) => typeof a !== "string" || !a.trim())) errors.push(`${where}: short answer는 비어 있지 않은 문자열 또는 배열`);
      break;
    }
    default:
      errors.push(`${where}: type은 ox, choice, short 중 하나여야 합니다`);
  }
  if (types[q.type] !== undefined) types[q.type] += 1;
  perTopic[q.topic] = (perTopic[q.topic] || 0) + 1;
  for (const s of strings(q)) {
    for (const re of BANNED) if (re.test(s)) errors.push(`${where}: 금지 표현 ${re} 포함`);
  }
  for (const s of [q.q, q.explain, ...(q.choices || [])]) {
    if (typeof s === "string" && (s.match(/`/g) || []).length % 2 === 1) errors.push(`${where}: 백틱 짝이 맞지 않습니다`);
  }
});

for (const [slug, pri] of Object.entries(readmeTopics)) {
  const need = pri ? 5 : 3;
  const have = perTopic[slug] || 0;
  if (have < need) errors.push(`소주제 ${slug}: ${have}문제 (최소 ${need})`);
  if (have > need + 3) warnings.push(`소주제 ${slug}: ${have}문제 (기준 ${need}보다 많음)`);
}

const total = questions.length;
if (total) {
  if (levels[1] / total > 0.2) errors.push(`기본 문제 비율 ${(levels[1] / total * 100).toFixed(0)}% (20% 이하여야 함)`);
  if (levels[3] / total < 0.25) errors.push(`심화 문제 비율 ${(levels[3] / total * 100).toFixed(0)}% (25% 이상이어야 함)`);
  const nChoice = choicePos.reduce((a, b) => a + b, 0);
  if (nChoice >= 8 && Math.max(...choicePos) / nChoice > 0.4) errors.push(`객관식 정답 위치가 한쪽에 몰려 있습니다 ${JSON.stringify(choicePos)}`);
  if (nChoice >= 8 && longestAnswer / nChoice > 0.35) errors.push(`객관식 ${nChoice}문제 중 ${longestAnswer}문제가 정답 선택지만 눈에 띄게 깁니다 (35% 이하여야 함)`);
  const nOx = oxAns.true + oxAns.false;
  if (nOx >= 6 && Math.max(oxAns.true, oxAns.false) / nOx > 0.7) errors.push(`O/X 정답이 한쪽에 몰려 있습니다 ${JSON.stringify(oxAns)}`);
}

console.log(`[${ch}] 문제 ${total} | 난이도 기본 ${levels[1]} 응용 ${levels[2]} 심화 ${levels[3]} | 유형 ${JSON.stringify(types)} | 객관식 정답 위치 ${JSON.stringify(choicePos)} | OX ${JSON.stringify(oxAns)} | 정답이 가장 긴 객관식 ${longestAnswer}`);
console.log(`소주제별: ${Object.entries(readmeTopics).map(([s, p]) => `${s}${p ? "*" : ""}=${perTopic[s] || 0}`).join(", ")}`);
warnings.forEach((w) => console.log("경고: " + w));
errors.forEach((e) => console.log("오류: " + e));
console.log(errors.length ? `FAIL (${errors.length}개 오류)` : "PASS");
process.exit(errors.length ? 1 : 0);
