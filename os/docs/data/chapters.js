// 장 목록입니다. 장을 추가하면 루트 README의 목차도 함께 고칩니다.
QUIZ.configure({
  namespace: "OS",
  title: "운영체제",
  repoUrl: "https://github.com/alexgim961101/OS",
  chapters: [
    { id: "overview", no: "01", title: "운영체제 개요", part: "기초" },
    { id: "process", no: "02", title: "프로세스", part: "CPU" },
    { id: "thread", no: "03", title: "스레드", part: "CPU" },
    { id: "scheduling", no: "04", title: "CPU 스케줄링", part: "CPU" },
    { id: "synchronization", no: "05", title: "동기화", part: "동시성" },
    { id: "deadlock", no: "06", title: "교착 상태", part: "동시성" },
    { id: "memory", no: "07", title: "메모리 관리", part: "메모리" },
    { id: "virtual-memory", no: "08", title: "가상 메모리", part: "메모리" },
    { id: "linux-memory", no: "09", title: "Linux 메모리", part: "메모리" },
    { id: "file-system", no: "10", title: "파일 시스템", part: "저장장치" },
    { id: "storage", no: "11", title: "I/O와 저장장치", part: "저장장치" },
    { id: "io-model", no: "12", title: "I/O 모델", part: "저장장치" },
    { id: "boot-service", no: "13", title: "부팅과 서비스", part: "Linux 운영" },
    { id: "container", no: "14", title: "가상화와 컨테이너", part: "Linux 운영" },
    { id: "performance", no: "15", title: "성능 분석", part: "Linux 운영" },
  ],
  // 시뮬레이터: { id, title, path: "sim/<이름>.html", chapter: "<장 id>" }
  sims: [],
});
