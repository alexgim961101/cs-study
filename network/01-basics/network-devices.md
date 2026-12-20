# 네트워크 장비(스위치, 라우터)

앞 노트에서 client는 web으로 가는 프레임을 router의 MAC 주소로 보낸다고 했습니다. 프레임은 먼저 스위치를 지나 router에 닿습니다. 스위치와 router는 각각 무엇을 보고 프레임을 넘길까요?

> 스위치는 같은 네트워크 안에서 MAC 주소를 보고 프레임을 전달하는 장비이고, 라우터는 서로 다른 네트워크 사이에서 IP 주소를 보고 패킷을 전달하는 장비입니다.

## 핵심

### 스위치는 MAC 주소를 보고 전달합니다

스위치는 받은 프레임의 출발지 MAC과, 그 프레임이 들어온 연결 자리(스위치 포트)를 MAC 테이블에 적어 둡니다. 목적지 MAC이 테이블에 있으면 그 스위치 포트로만 보냅니다. 없거나 모두에게 보내는 브로드캐스트 프레임이면, 들어온 스위치 포트를 뺀 모든 스위치 포트로 보냅니다(flooding). 브로드캐스트는 스위치로 이어진 범위 전체에 퍼지므로 한 서브넷을 아주 크게 만들기 어렵습니다.

### 라우터는 IP 주소로 길을 고르고 헤더를 바꿉니다

라우터는 받은 프레임의 이더넷 헤더를 벗기고, 목적지 IP를 자기 라우팅 테이블과 비교합니다. 맞는 경로가 여럿이면 네트워크 부분(접두사)이 가장 길게 일치하는 경로를 고릅니다. 그다음 다음 장비로 갈 이더넷 헤더를 새로 붙입니다. 그래서 MAC 주소는 구간마다 바뀌고, IP 주소는 끝까지 그대로입니다. 다만 주소를 바꿔 주는 NAT 장비는 IP 주소와 포트도 바꿉니다.

라우터는 패킷을 넘길 때마다 IP 헤더의 TTL을 1 줄입니다. TTL은 패킷이 거칠 수 있는 라우터 수를 제한하는 값입니다. 0이 되면 라우터는 패킷을 버리고, 보낸 쪽에 ICMP Time Exceeded 메시지를 보냅니다. TTL이 바뀌므로 IP 헤더가 깨졌는지 검사하는 체크섬도 라우터마다 다시 계산합니다. 라우터는 ARP 같은 브로드캐스트를 다른 네트워크로 넘기지 않으므로 브로드캐스트 범위를 나눕니다.

| 장비 | 계층 | 전달 기준 |
|---|---|---|
| 허브 | L1 | 없음. 들어온 신호를 모든 연결로 복사 |
| 스위치 | L2 | 목적지 MAC |
| 라우터 | L3 | 목적지 IP |

![client에서 web으로 가는 동안 스위치와 라우터가 프레임을 다루는 방식](images/network-devices.svg)

[인터랙티브: 라우터를 지나는 프레임](../../docs/sim/network/router-hop.html)

### 실무에서 보이는 곳

Docker가 만든 네트워크는 Linux bridge라는 소프트웨어 스위치입니다. 이 장의 실습에서도 스위치 자리에는 bridge가 있습니다. Linux 호스트는 `net.ipv4.ip_forward`를 1로 켜면 라우터처럼 한 인터페이스로 들어온 패킷을 다른 인터페이스로 넘깁니다. 커널 기본값은 0(꺼짐)이고, 실습의 router 컨테이너는 이 값을 1로 켜고 실행합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64), client와 web 컨테이너

traceroute는 TTL을 1, 2, 3으로 하나씩 늘린 시험 패킷을 보냅니다. TTL이 1인 패킷은 첫 라우터에서, 2인 패킷은 둘째 라우터에서 0이 되어 Time Exceeded가 돌아옵니다. 이렇게 경로의 라우터를 차례로 찾습니다. 경로에서 패킷이 닿는 라우터와 목적지 하나하나를 홉(hop)이라고 하고, traceroute는 홉마다 한 줄을 출력합니다.

| 옵션 | 뜻 |
|---|---|
| `-n` | 주소를 이름으로 바꾸지 않음 |
| `-q 1 -w 1` | 홉마다 한 번만 보내고 1초만 기다림 |
| `tail -n +2` | 첫 안내 줄을 빼고 출력 |

```bash
traceroute -n -q 1 -w 1 10.1.2.10 |
  tail -n +2
```

```text
 1  10.1.1.254  0.159 ms
 2  10.1.2.10  0.104 ms
```

traceroute에는 TTL을 줄이는 router와 목적지 web만 나오고, 스위치(bridge)는 나오지 않습니다.

같은 SYN을 client와 web에서 함께 잡으면 헤더가 어떻게 바뀌는지 보입니다.

| 옵션 | 뜻 |
|---|---|
| `-e` | tcpdump가 이더넷 헤더도 출력 |
| `-v` | tcpdump가 TTL 같은 IP 헤더 값도 출력 |
| `grep -oE` | 출력에서 `-e`로 준 모양에 맞는 부분만 골라 줄마다 출력. 세 모양은 차례로 "MAC > MAC", "ttl 숫자", "IP.포트 > IP.포트" |

먼저 web에서 아래 명령을 실행해 둡니다.

```bash
tcpdump -i eth0 -e -nn -t -v -c 1 \
  'tcp[tcpflags] & tcp-syn != 0' \
  2>/dev/null |
  grep -oE \
    -e '^[0-9a-f:]+ > [0-9a-f:]+' \
    -e 'ttl [0-9]+' \
    -e '[0-9.]+ > [0-9.]+:'
```

그다음 client에서 앞 노트처럼 tcpdump를 `&`로 켜 둔 채 curl을 실행합니다.

```bash
tcpdump -i eth0 -e -nn -t -v -c 1 \
  'tcp[tcpflags] & tcp-syn != 0' \
  2>/dev/null |
  grep -oE \
    -e '^[0-9a-f:]+ > [0-9a-f:]+' \
    -e 'ttl [0-9]+' \
    -e '[0-9.]+ > [0-9.]+:' &
sleep 1
curl -s -o /dev/null \
  http://10.1.2.10:8000/
wait
```

client에 나온 출력입니다.

```text
02:42:0a:01:01:0a > 02:42:0a:01:01:fe
ttl 64
10.1.1.10.60398 > 10.1.2.10.8000:
```

web에 나온 출력입니다.

```text
02:42:0a:01:02:fe > 02:42:0a:01:02:0a
ttl 63
10.1.1.10.60398 > 10.1.2.10.8000:
```

| 값 | client에서 잡은 프레임 | web에서 잡은 프레임 |
|---|---|---|
| 출발지 MAC | client `…01:01:0a` | router `…01:02:fe` |
| 목적지 MAC | router `…01:01:fe` | web `…01:02:0a` |
| IP 주소와 포트 | 10.1.1.10.60398 → 10.1.2.10.8000 | 같음 |
| TTL | 64 | 63 |

## 다음 이야기

요청은 스위치와 router를 지나 web에 닿았고, 응답은 같은 길을 거꾸로 돌아옵니다. 이 길을 오가는 데는 시간이 걸립니다. 응답이 느리면 회선을 더 빠른 것으로 바꾸면 될까요? [지연과 대역폭](latency-bandwidth.md)에서 이어집니다.

## 관련 주제

- [스위칭과 MAC 테이블](../02-link/switching.md)
- [라우팅과 라우팅 테이블](../03-ip/routing.md)
- [ICMP와 ping, traceroute](../03-ip/icmp.md)
- [Linux bridge와 Docker 네트워크](../11-container-cloud-net/docker-network.md)

## 출처

- [Computer Networks: A Systems Approach, 3.2 Switched Ethernet](https://book.systemsapproach.org/internetworking/ethernet.html)
- [RFC 1812: Requirements for IP Version 4 Routers](https://www.rfc-editor.org/rfc/rfc1812)
- [RFC 791: Internet Protocol](https://www.rfc-editor.org/rfc/rfc791)
- [Linux kernel: Ethernet Bridging](https://docs.kernel.org/networking/bridge.html)
- [Linux kernel: IP Sysctl, ip_forward](https://docs.kernel.org/networking/ip-sysctl.html)
