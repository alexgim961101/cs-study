// 장 목록입니다. 장을 추가하면 루트 README의 목차도 함께 고칩니다.
QUIZ.configure({
  namespace: "DesignPattern",
  title: "디자인 패턴",
  repoUrl: "https://github.com/alexgim961101/DesignPattern",
  chapters: [
    { id: "oop", no: "01", title: "객체지향 기초", part: "기초" },
    { id: "principles", no: "02", title: "설계 원칙", part: "기초" },
    { id: "creational", no: "03", title: "생성 패턴", part: "GoF 패턴" },
    { id: "structural", no: "04", title: "구조 패턴", part: "GoF 패턴" },
    { id: "behavioral", no: "05", title: "행위 패턴", part: "GoF 패턴" },
    { id: "architecture", no: "06", title: "아키텍처 패턴", part: "아키텍처" },
    { id: "distributed", no: "07", title: "분산 시스템 패턴", part: "아키텍처" },
    { id: "resilience", no: "08", title: "안정성 패턴", part: "아키텍처" },
    { id: "refactoring", no: "09", title: "코드 스멜과 리팩토링", part: "실무" },
  ],
  // 시뮬레이터: { id, title, path: "sim/<이름>.html", chapter: "<장 id>" }
  sims: [],
});
