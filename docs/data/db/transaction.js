// 07. 트랜잭션 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("db", "transaction", {
  topics: {
    "acid": "트랜잭션과 ACID",
    "isolation-level": "격리 수준",
    "anomalies": "동시성 이상 현상(dirty read부터 write skew까지)",
    "concurrency-control": "동시성 제어(2PL, MVCC)",
    "mvcc-impl": "MVCC 구현(InnoDB, PostgreSQL)",
  },
  questions: [],
});
