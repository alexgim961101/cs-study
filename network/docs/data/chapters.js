// 장 목록입니다. 장을 추가하면 루트 README의 목차도 함께 고칩니다.
QUIZ.configure({
  namespace: "Network",
  title: "네트워크",
  repoUrl: "https://github.com/alexgim961101/Network",
  chapters: [
    { id: "basics", no: "01", title: "네트워크 기초", part: "기초" },
    { id: "link", no: "02", title: "링크 계층과 LAN", part: "하위 계층" },
    { id: "ip", no: "03", title: "IP와 라우팅", part: "하위 계층" },
    { id: "transport", no: "04", title: "TCP와 UDP", part: "전송 계층" },
    { id: "socket", no: "05", title: "소켓과 연결 관리", part: "전송 계층" },
    { id: "dns", no: "06", title: "DNS", part: "애플리케이션 계층" },
    { id: "http", no: "07", title: "HTTP", part: "애플리케이션 계층" },
    { id: "security", no: "08", title: "TLS와 웹 보안", part: "애플리케이션 계층" },
    { id: "lb-proxy", no: "09", title: "로드 밸런싱과 프록시", part: "인프라" },
    { id: "linux-net", no: "10", title: "Linux 네트워크", part: "인프라" },
    { id: "container-cloud-net", no: "11", title: "컨테이너와 클라우드 네트워크", part: "인프라" },
    { id: "troubleshooting", no: "12", title: "네트워크 문제 해결", part: "인프라" },
  ],
  // 시뮬레이터: { id, title, path: "sim/<이름>.html", chapter: "<장 id>" }
  sims: [],
});
