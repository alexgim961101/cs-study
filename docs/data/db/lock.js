// 08. 락 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("db", "lock", {
  topics: {
    "lock-types": "락의 종류(공유, 배타, 갭, 넥스트 키)",
    "optimistic-pessimistic": "낙관적 락과 비관적 락",
    "select-for-update": "SELECT FOR UPDATE",
    "db-deadlock": "데드락",
  },
  questions: [],
});
