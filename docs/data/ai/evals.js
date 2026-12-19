// 05. 평가 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("ai", "evals", {
  topics: {
    "error-analysis": "error analysis와 trace 리뷰",
    "code-assertion": "코드 기반 평가",
    "llm-judge": "LLM judge와 보정",
    "human-eval": "사람 평가",
    "pass-k": "pass@k와 pass^k",
    "offline-online": "offline 평가와 online 평가",
    "eval-ci": "회귀 테스트와 CI",
  },
  questions: [],
});
