// 10. 복제와 확장 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("db", "replication", {
  topics: {
    "replication": "복제 방식(동기, 비동기, 반동기)",
    "replication-lag": "복제 지연과 읽기 일관성",
    "partitioning": "파티셔닝",
    "sharding": "샤딩",
    "ha-failover": "고가용성과 failover",
  },
  questions: [],
});
