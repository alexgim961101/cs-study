# 계층으로 장애 범위 좁히기

앞 노트까지 client의 `curl http://10.1.2.10:8000/`이 성공하는 과정을 따라갔습니다. 실제 서비스에서는 "접속이 안 된다"는 보고를 자주 받습니다. 요청이 어느 계층에서 멈췄는지는 어떻게 찾을까요?

> 계층별 장애 분석은 아래 계층부터 하나씩 확인해 요청이 어디까지 갔는지 찾고, 원인을 찾을 범위를 줄이는 방법입니다.

## 핵심

### 요청이 응답이 되기까지

이 장의 질문에 답을 정리하면, client의 요청은 아래 순서로 web에 닿습니다.

1. curl이 HTTP 요청 `GET /`을 만듭니다(응용 계층).
2. TCP가 web의 8000번 포트와 연결을 맺고 요청에 TCP 헤더를 붙입니다(전송 계층).
3. IP가 목적지 IP 10.1.2.10을 적은 IP 헤더를 붙이고, 라우팅 테이블에서 게이트웨이 router를 고릅니다(인터넷 계층).
4. 이더넷이 목적지 MAC을 router로 적은 프레임을 만들고, 스위치가 MAC을 보고 router로 넘깁니다(링크 계층).
5. router가 TTL을 1 줄이고 이더넷 헤더를 새로 붙여 web 쪽으로 보냅니다.
6. web은 바깥 헤더부터 벗겨 8000번 포트의 웹 서버 프로그램에 요청을 넘깁니다. 응답은 같은 과정을 거쳐 돌아오고, 구간마다 쌓인 지연이 응답 시간이 됩니다.

### 아래 계층부터 확인합니다

위 계층은 아래 계층이 동작해야 동작합니다. 그래서 아래 계층부터 어디까지 되는지 확인하면 원인을 찾을 범위가 줄어듭니다. 멈춘 계층을 알면 서버 프로그램, 방화벽(정해 둔 규칙에 맞지 않는 패킷을 막는 기능), 네트워크 설정 가운데 어디를 고칠지도 정해집니다.

| 계층 | 확인 명령 | 확인하는 것 |
|---|---|---|
| 링크 | `ip link` | 인터페이스가 켜져(UP) 있는지 |
| 인터넷 | `ip route`, `ping` | 경로가 있는지, 상대 IP까지 닿는지 |
| 전송 | `nc -zv` | 상대 포트와 TCP 연결이 맺어지는지 |
| 응용 | `curl` | HTTP 응답이 오는지, 상태 코드(요청 결과를 나타내는 세 자리 숫자. 200은 성공, 404는 없는 경로)가 무엇인지 |

ping은 ICMP로 상대에게 응답을 요청해 IP 주소까지 닿는지 확인하는 명령입니다. nc는 TCP 연결만 맺어 보는 데 쓸 수 있습니다.

### 실패 메시지로 멈춘 곳을 압니다

프로그램이 포트를 열고 연결을 기다리는 것을 그 포트를 듣는다(listen)고 합니다.

| 증상 | 뜻 | 볼 곳 |
|---|---|---|
| Connection refused | 패킷은 상대 컴퓨터까지 갔지만 그 포트를 듣는 프로그램이 없는 경우가 대부분 | 서버 프로그램이 듣는 포트 |
| Network is unreachable, No route to host | 보낼 경로가 없거나(바로 나옴), 게이트웨이가 ARP에 답하지 않음(3초쯤 뒤 나옴) | 보내는 쪽의 경로와 게이트웨이 |
| 연결 단계에서 timeout | 응답이 아예 없음. 방화벽이 패킷을 버리거나, 응답이 돌아올 경로가 없음 | 방화벽, 상대 쪽의 경로 |
| 연결 후 응답 없음 | TCP 연결은 됐지만 프로그램이 응답하지 않음 | 서버 프로그램 |
| HTTP 404, 500 | 응용 계층까지 동작함 | 요청 경로, 서버 코드와 로그 |

ping 결과만으로 판단하지 않습니다. ping은 ICMP를 쓰고 서비스는 TCP를 쓰므로 방화벽이 둘을 따로 다룰 수 있습니다. ICMP만 막혀 있으면 ping은 실패해도 HTTP는 되고, 반대로 ping은 되는데 서비스 포트만 막혀 있을 수도 있습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64), client와 web 컨테이너

web은 8000번 포트만 듣고 8080번 포트는 듣지 않습니다. client에서 아래 계층부터 확인합니다. 줄을 줄이려고 출력에서 필요한 부분만 골랐습니다.

| 명령이나 옵션 | 뜻 |
|---|---|
| `ip -br link show eth0` | eth0의 상태를 한 줄로 출력(`-br`) |
| `awk '{print $1, $2}'` | 공백으로 나눈 첫째, 둘째 칸만 출력 |
| `ping -c 1 -W 1` | 한 번만 보내고(`-c 1`) 응답을 1초만 기다림(`-W 1`) |
| `grep -o 'ttl=.*'` | 응답 줄에서 `ttl=` 뒤만 출력 |
| `nc -zv -w 2` | 데이터 없이 연결만 맺어 보고(`-z`) 결과를 출력(`-v`). 연결을 2초까지 기다림(`-w 2`) |
| `grep -o -e refused -e succeeded` | nc 메시지에서 결과 낱말만 출력 |
| `curl -w` | 따옴표 안의 형식대로 출력. `%{http_code}`는 상태 코드. curl의 `-w`는 출력 형식이고, nc의 `-w`는 기다리는 시간이라 뜻이 다름 |

```bash
ip -br link show eth0 |
  awk '{print $1, $2}'
ping -c 1 -W 1 10.1.2.10 |
  grep -o 'ttl=.*'
for p in 8080 8000; do
  echo -n "$p "
  nc -zv -w 2 10.1.2.10 $p 2>&1 |
    grep -o -e refused -e succeeded
done
curl -s -o /dev/null \
  -w '%{http_code}\n' \
  http://10.1.2.10:8000/health
```

```text
eth0@if249 UP
ttl=63 time=0.070 ms
8080 refused
8000 succeeded
404
```

| 출력 | 뜻 |
|---|---|
| `UP` | 링크 계층 정상 |
| `ttl=63` 응답 | 인터넷 계층 정상. router를 거쳐 닿음 |
| `8080 refused` | 전송 계층에서 거절됨. nc의 원래 메시지는 `Connection refused` |
| `8000 succeeded` | 전송 계층 정상 |
| `404` | 응용 계층까지 동작. 없는 경로 |

8080번과 8000번 모두 "접속이 안 된다"로 보고될 수 있지만 고칠 곳이 다릅니다.

이번에는 web의 방화벽(iptables)에 8000번 포트로 오는 패킷을 버리는 규칙을 넣고 다시 확인합니다.

| 옵션 | 뜻 |
|---|---|
| `-A INPUT` | 들어오는 패킷 규칙 목록(INPUT) 끝에 규칙을 더함 |
| `-p tcp` | TCP 패킷만 |
| `--dport 8000` | 목적지 포트가 8000인 패킷만 |
| `-j DROP` | 그 패킷을 응답 없이 버림 |

```bash
# web에서
iptables -A INPUT -p tcp \
  --dport 8000 -j DROP
# client에서
ping -c 1 -W 1 10.1.2.10 |
  grep -o 'ttl=.*'
nc -zv -w 2 10.1.2.10 8000 2>&1 |
  grep -o -e refused -e 'timed out'
```

```text
ttl=63 time=0.048 ms
timed out
```

ping은 성공하지만 8000번 연결은 `timed out`으로 끝납니다. refused와 달리 아무 응답이 없고 ping으로 경로는 확인했으므로 방화벽을 봅니다. 실습을 마치면 `-A` 대신 `-D`로 같은 규칙을 지웁니다.

## 다음 이야기

이 장에서는 요청 하나를 따라 네 계층과 장비를 한 번씩 훑었습니다. 다음 장부터는 가장 아래인 링크 계층부터 하나씩 자세히 봅니다. 같은 네트워크 안에서 프레임은 정확히 어떤 주소로 전달될까요? [이더넷과 MAC 주소](../02-link/ethernet-mac.md)에서 이어집니다.

## 관련 주제

- [관측 도구(ss, tcpdump, dig, curl, mtr)](../12-troubleshooting/net-tools.md)
- [연결 실패 분석(timeout, refused, reset)](../12-troubleshooting/connection-failure.md)
- [ICMP와 ping, traceroute](../03-ip/icmp.md)

## 출처

- [RFC 1122: Requirements for Internet Hosts, 1.1.3 Internet Protocol Suite](https://www.rfc-editor.org/rfc/rfc1122)
- [RFC 9293: Transmission Control Protocol, 3.10.7.1 CLOSED STATE](https://www.rfc-editor.org/rfc/rfc9293)
- [ping(8)](https://man7.org/linux/man-pages/man8/ping.8.html)
- [iptables(8)](https://man7.org/linux/man-pages/man8/iptables.8.html)
