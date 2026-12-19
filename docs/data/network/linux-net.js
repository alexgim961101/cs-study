// 10. Linux 네트워크 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("network", "linux-net", {
  topics: {
    "iproute2": "인터페이스, 주소, 라우팅 확인(ip, ss)",
    "netfilter": "netfilter와 iptables, nftables",
    "conntrack": "conntrack",
    "net-sysctl": "커널 네트워크 파라미터",
    "packet-path": "패킷 수신 경로(NIC, softirq, 소켓)",
  },
  questions: [],
});
