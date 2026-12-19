# 계층 모델(OSI, TCP/IP)

> 네트워크 기능을 역할별 계층으로 나누고, 각 계층이 바로 아래 계층의 서비스만 쓰도록 정한 설계 모델입니다.

## 핵심

### 왜 계층으로 나누는가

- 큰 통신 문제를 계층별 작은 문제로 나눕니다.
- 계층 사이의 약속만 지키면 한 계층을 바꿔도 나머지는 그대로 둡니다. 이더넷을 Wi-Fi로 바꿔도 HTTP 서버 코드는 바뀌지 않습니다.

### OSI 7계층과 TCP/IP 4계층

- OSI는 ISO와 ITU-T가 정한 7계층 참조 모델입니다. 실무에서는 L2, L4, L7처럼 계층 번호를 이름으로 씁니다.
- RFC 1122는 인터넷 프로토콜(TCP/IP)을 링크, 인터넷, 전송, 응용의 4계층으로 나눕니다.

| TCP/IP | OSI | 예 |
|---|---|---|
| 응용 | L5~L7 | HTTP, DNS |
| 전송 | L4 | TCP, UDP |
| 인터넷 | L3 | IP, ICMP |
| 링크 | L1~L2 | 이더넷, Wi-Fi |

- 이 대응은 관례입니다. RFC 1122는 응용 계층을 OSI의 L6, L7을 합친 것으로 설명합니다.

### 장애를 계층으로 가르기

- 위 계층은 아래 계층이 동작해야 동작합니다. 아래부터 어디까지 되는지 확인하면 원인 범위가 줄어듭니다.
- 링크는 `ip link`, IP 도달은 `ping`과 `ip route`, 포트 연결은 `nc`, 응답은 `curl`로 확인합니다.
- `Connection refused`는 대개 패킷이 상대 호스트까지 갔고, 그 포트를 듣는 프로세스가 없다는 뜻입니다.

### 흔한 오해

- 실제 프로토콜은 계층에 딱 맞지 않습니다. TLS는 TCP와 HTTP 사이에 있고, QUIC은 UDP 위에서 재전송과 혼잡 제어를 직접 합니다.
- ping 실패가 서버 장애를 뜻하지는 않습니다. ICMP만 막는 방화벽이 흔합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04(`net-lab` Docker 이미지). 서버 컨테이너(172.17.0.4)가 8000번 포트에서 HTTP를 듣고, 다른 컨테이너에서 아래 계층부터 확인합니다.

```bash
# L2: 링크 상태
$ ip -br link show eth0
eth0@if109       UP             02:42:ac:11:00:05
# L3: IP 도달
$ ping -c 2 -W 1 172.17.0.4
2 packets transmitted, 2 received, 0% packet loss, time 1003ms
# L4: 듣지 않는 포트와 듣는 포트
$ nc -zv -w 2 172.17.0.4 8080
nc: connect to 172.17.0.4 port 8080 (tcp) failed: Connection refused
$ nc -zv -w 2 172.17.0.4 8000
Connection to 172.17.0.4 8000 port [tcp/*] succeeded!
# L7: HTTP 응답
$ curl -s -o /dev/null -w '%{http_code}\n' http://172.17.0.4:8000/health
404
```

8080번은 L4에서 막히고, 8000번은 L4를 지나 L7에서 404를 받습니다. 둘 다 "접속이 안 된다"로 보고되지만 고칠 곳이 다릅니다.

## 관련 주제

- [캡슐화와 PDU](encapsulation.md)
- [네트워크 장비(스위치, 라우터)](network-devices.md)
- [연결 실패 분석(timeout, refused, reset)](../12-troubleshooting/connection-failure.md)
- [HTTP/3와 QUIC](../07-http/http3-quic.md)

## 출처

- [RFC 1122: Requirements for Internet Hosts, 1.1.3 Internet Protocol Suite](https://www.rfc-editor.org/rfc/rfc1122)
- [ITU-T X.200: OSI Basic Reference Model](https://www.itu.int/rec/T-REC-X.200-199407-I/en)
- [Computer Networks: A Systems Approach, 1.3 Architecture](https://book.systemsapproach.org/foundation/architecture.html)
- [RFC 9002: QUIC Loss Detection and Congestion Control](https://www.rfc-editor.org/rfc/rfc9002)
