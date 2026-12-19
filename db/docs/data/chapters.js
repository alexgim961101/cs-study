// 장 목록입니다. 장을 추가하면 루트 README의 목차도 함께 고칩니다.
QUIZ.configure({
  namespace: "DB",
  title: "데이터베이스",
  repoUrl: "https://github.com/alexgim961101/DB",
  chapters: [
    { id: "basics", no: "01", title: "데이터베이스 기초", part: "기초" },
    { id: "sql", no: "02", title: "SQL", part: "기초" },
    { id: "modeling", no: "03", title: "데이터 모델링", part: "기초" },
    { id: "storage", no: "04", title: "저장 구조", part: "내부 구조" },
    { id: "index", no: "05", title: "인덱스", part: "내부 구조" },
    { id: "query", no: "06", title: "쿼리 처리와 최적화", part: "내부 구조" },
    { id: "transaction", no: "07", title: "트랜잭션", part: "트랜잭션" },
    { id: "lock", no: "08", title: "락", part: "트랜잭션" },
    { id: "recovery", no: "09", title: "로그와 회복", part: "트랜잭션" },
    { id: "replication", no: "10", title: "복제와 확장", part: "확장과 분산" },
    { id: "distributed", no: "11", title: "분산 데이터", part: "확장과 분산" },
    { id: "nosql-cache", no: "12", title: "NoSQL과 캐시", part: "실무" },
    { id: "operation", no: "13", title: "운영", part: "실무" },
  ],
  // 시뮬레이터: { id, title, path: "sim/<이름>.html", chapter: "<장 id>" }
  sims: [],
});
