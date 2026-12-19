// 장 목록입니다. 장을 추가하면 루트 README의 목차도 함께 고칩니다.
QUIZ.configure({
  namespace: "AI",
  title: "AI 엔지니어링",
  repoUrl: "https://github.com/alexgim961101/AI",
  chapters: [
    { id: "llm-basics", no: "01", title: "LLM 기초", part: "기초 개념" },
    { id: "prompt-context", no: "02", title: "프롬프트와 컨텍스트 엔지니어링", part: "기초 개념" },
    { id: "rag", no: "03", title: "검색과 RAG", part: "기초 개념" },
    { id: "agent", no: "04", title: "Tool Use와 에이전트", part: "에이전트" },
    { id: "evals", no: "05", title: "평가", part: "품질과 안전" },
    { id: "security", no: "06", title: "보안과 안전", part: "품질과 안전" },
    { id: "llmops", no: "07", title: "운영", part: "운영과 인프라" },
    { id: "adaptation-serving", no: "08", title: "모델 적응과 서빙", part: "운영과 인프라" },
    { id: "protocols-sdk", no: "09", title: "프로토콜과 SDK", part: "도구" },
    { id: "solution-design", no: "10", title: "문제 정의와 솔루션 설계", part: "응용 설계" },
    { id: "system-design", no: "11", title: "LLM 시스템 설계", part: "응용 설계" },
  ],
  // 시뮬레이터: { id, title, path: "sim/<이름>.html", chapter: "<장 id>" }
  sims: [],
});
