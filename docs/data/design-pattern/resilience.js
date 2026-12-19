// 08. 안정성 패턴 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("design-pattern", "resilience", {
  topics: {
    "timeout-retry": "타임아웃과 재시도(백오프, jitter)",
    "circuit-breaker": "서킷 브레이커",
    "bulkhead": "벌크헤드",
    "rate-limiting": "레이트 리미팅",
    "idempotency": "멱등성 보장",
    "graceful-shutdown": "헬스 체크와 graceful shutdown",
  },
  questions: [],
});
