# 네트워크 장비(스위치, 라우터)

> 스위치는 같은 네트워크 안에서 MAC 주소로 프레임을 전달하고, 라우터는 네트워크 사이에서 IP 주소로 패킷을 전달합니다.

## 핵심

### 장비마다 보는 주소

| 장비 | 계층 | 전달 기준 |
|---|---|---|
| 허브 | L1 | 없음(모든 포트로 복사) |
| 스위치 | L2 | 목적지 MAC |
| 라우터 | L3 | 목적지 IP |

### 스위치

- 받은 프레임의 출발지 MAC과 들어온 포트를 MAC 테이블에 기록합니다.
- 목적지 MAC이 테이블에 있으면 그 포트로만 보냅니다. 없거나 브로드캐스트이면 받은 포트를 뺀 모든 포트로 보냅니다(flooding).
- 브로드캐스트는 스위치로 이어진 범위 전체에 퍼지므로 L2 네트워크는 크게 만들기 어렵습니다.

### 라우터

- 목적지 IP를 라우팅 테이블과 비교해 접두사(prefix)가 가장 길게 일치하는 경로로 보냅니다.
- TTL을 1 이상 줄이고, 0이 되면 버린 뒤 ICMP Time Exceeded를 보냅니다. traceroute는 이 동작을 이용합니다.
- IP 패킷만 전달하므로 ARP 같은 L2 브로드캐스트는 라우터를 넘지 못합니다. 라우터가 브로드캐스트 범위를 나눕니다.

![다른 서브넷으로 갈 때 스위치와 라우터가 프레임을 다루는 방식](images/network-devices.svg)

### 서버에서 보이는 모습

- 호스트는 목적지가 같은 서브넷이면 상대 MAC으로, 아니면 기본 게이트웨이(라우터) MAC으로 프레임을 보냅니다.
- Docker의 `docker0`는 소프트웨어 스위치(Linux bridge)이고, `net.ipv4.ip_forward`를 켠 호스트는 라우터처럼 패킷을 전달합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04(`net-lab` Docker 이미지). 기본 bridge 네트워크에 컨테이너 두 개(172.17.0.4, 172.17.0.5)를 띄우고 172.17.0.5에서 실행합니다.

```bash
$ ip route get 172.17.0.4
172.17.0.4 dev eth0 src 172.17.0.5 uid 0
$ ip route get 1.1.1.1
1.1.1.1 via 172.17.0.1 dev eth0 src 172.17.0.5 uid 0
$ ip neigh
172.17.0.4 dev eth0 lladdr 02:42:ac:11:00:04 REACHABLE
172.17.0.1 dev eth0 lladdr 02:42:4a:0e:ef:b8 REACHABLE
$ traceroute -n -q 1 -w 1 172.17.0.4
 1  172.17.0.4  0.018 ms
```

- 같은 서브넷인 172.17.0.4로 가는 경로에는 `via`가 없습니다. 프레임은 `docker0` bridge만 거칩니다.
- 1.1.1.1로 가는 경로는 게이트웨이 172.17.0.1을 거치고, 프레임의 목적지 MAC은 게이트웨이 MAC입니다.
- traceroute에는 TTL을 줄이는 장비와 목적지만 홉으로 나오므로 bridge는 보이지 않습니다.

## 관련 주제

- [스위칭과 MAC 테이블](../02-link/switching.md)
- [라우팅과 라우팅 테이블](../03-ip/routing.md)
- [Linux bridge와 Docker 네트워크](../11-container-cloud-net/docker-network.md)

## 출처

- [Computer Networks: A Systems Approach, 3.2 Switched Ethernet](https://book.systemsapproach.org/internetworking/ethernet.html)
- [RFC 1812: Requirements for IP Version 4 Routers](https://www.rfc-editor.org/rfc/rfc1812)
- [Linux kernel: Ethernet Bridging](https://docs.kernel.org/networking/bridge.html)
- [Linux kernel: IP Sysctl, ip_forward](https://docs.kernel.org/networking/ip-sysctl.html)
