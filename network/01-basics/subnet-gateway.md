# 서브넷과 게이트웨이

앞 노트에서 client가 보낸 프레임은 목적지 IP가 web인데, 목적지 MAC은 web이 아니라 router였습니다. client는 web으로 가는 프레임을 왜 router에 보낼까요?

> 서브넷은 라우터를 거치지 않고 프레임을 바로 주고받을 수 있는 IP 주소 범위입니다. 게이트웨이는 다른 서브넷으로 가는 패킷을 넘겨받는 라우터입니다.

## 핵심

### 같은 서브넷인지는 IP 주소로 판단합니다

라우터는 서로 다른 네트워크를 잇는 장비이고, 이 장의 router가 그 예입니다. 프레임은 스위치로 이어진 범위 안에서만 바로 오갈 수 있습니다. 그 밖으로 가려면 라우터가 넘겨 줘야 합니다.

IPv4 주소는 점으로 나눈 숫자 네 개로 쓰고, 숫자 하나가 8비트(0~255)라 모두 32비트입니다. client의 주소는 10.1.1.10/24입니다. `/24`는 앞 24비트, 즉 10.1.1까지가 네트워크를 가리키는 부분이라는 뜻입니다. 10.1.1로 시작하는 주소는 모두 client와 같은 서브넷에 있습니다. router의 10.1.1.254는 같은 서브넷이고, web의 10.1.2.10은 다른 서브넷입니다.

### 다른 서브넷으로 가는 프레임은 게이트웨이로 보냅니다

호스트(네트워크에 연결된 컴퓨터)는 보내기 전에 라우팅 테이블을 봅니다. 라우팅 테이블은 목적지 주소 범위별로 어디로 보낼지 적은 표입니다.

| 목적지 | 커널이 하는 일 |
|---|---|
| 같은 서브넷 | 상대의 MAC 주소로 프레임을 바로 보냄 |
| 다른 서브넷 | 그 범위에 적힌 게이트웨이(라우터)의 MAC 주소로 프레임을 보냄. IP 헤더의 목적지는 그대로 최종 목적지 |
| 맞는 항목이 없음 | 기본 경로(default)에 적힌 기본 게이트웨이로 보냄 |

그래서 client의 프레임은 목적지 MAC이 router이고, 목적지 IP는 web입니다. IP 헤더에는 게이트웨이의 IP 주소가 들어가지 않습니다. 게이트웨이의 IP 주소는 게이트웨이의 MAC 주소를 알아내는 데만 씁니다.

### MAC 주소는 ARP로 알아냅니다

프레임을 보내려면 상대나 게이트웨이의 MAC 주소를 알아야 합니다. 이때 ARP라는 프로토콜을 씁니다. 호스트는 "10.1.1.254는 누구인가"를 묻는 ARP 요청을 브로드캐스트로 보냅니다. 브로드캐스트는 같은 서브넷의 모든 장비에게 한꺼번에 보내는 프레임입니다. 그 주소의 주인이 자기 MAC 주소로 답하면, 호스트는 답을 이웃 표에 적어 두고 다음부터는 묻지 않고 씁니다.

### 실무에서 보이는 곳

같은 서브넷의 서버끼리는 라우터 없이 통신하고, 다른 서브넷으로 가는 통신은 모두 게이트웨이를 거칩니다. 클라우드의 서브넷 설정과 서버의 기본 게이트웨이 설정이 이 구분을 정합니다. 기본 게이트웨이가 잘못되면 같은 서브넷 안의 통신은 되는데 다른 서브넷으로는 나가지 못합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64), client 컨테이너

| 명령 | 하는 일 |
|---|---|
| `ip route` | 라우팅 테이블을 출력 |
| `cut -d ' ' -f 1-3` | 공백으로 나눈 칸 가운데 앞 세 칸만 출력 |
| `ip neigh` | 이웃 표를 출력 |
| `ip neigh flush all` | 이웃 표를 비움 |
| `cut -d ' ' -f 1,5` | IP 주소(1번째 칸)와 MAC 주소(5번째 칸)만 출력 |

```bash
ip route | cut -d ' ' -f 1-3
ip neigh flush all
ip neigh
curl -s -o /dev/null \
  http://10.1.2.10:8000/
ip neigh | cut -d ' ' -f 1,5
```

```text
default via 10.1.1.1
10.1.1.0/24 dev eth0
10.1.2.0/24 via 10.1.1.254
10.1.1.254 02:42:0a:01:01:fe
```

| 출력 | 뜻 |
|---|---|
| `10.1.1.0/24 dev eth0` | 같은 서브넷. 게이트웨이 없이 eth0으로 바로 보냄 |
| `10.1.2.0/24 via 10.1.1.254` | web 쪽 서브넷은 router를 거침 |
| `default via 10.1.1.1` | 그 밖의 주소는 기본 게이트웨이 10.1.1.1(Docker가 만든 게이트웨이)로 보냄 |
| 첫 `ip neigh` | 비운 직후라 아무것도 출력하지 않음 |
| `10.1.1.254 02:42:...` | curl을 보내며 ARP로 알아낸 router의 MAC 주소 |

web 쪽 서브넷으로 가는 경로에는 `via`가 붙고, 이웃 표에는 router만 남았습니다. client는 web의 MAC 주소를 알 필요가 없고, router의 MAC 주소만 알면 됩니다.

## 다음 이야기

client의 프레임은 스위치를 지나 router에 닿습니다. 스위치는 이 프레임을 어떻게 router에 보내고, router는 받은 프레임을 어떻게 web까지 넘길까요? [네트워크 장비(스위치, 라우터)](network-devices.md)에서 이어집니다.

## 관련 주제

- [IPv4 주소와 서브넷(CIDR)](../03-ip/ipv4-subnet.md)
- [ARP](../02-link/arp.md)

## 출처

- [RFC 1122: Requirements for Internet Hosts, 3.3.1 Routing Outbound Datagrams](https://www.rfc-editor.org/rfc/rfc1122)
- [RFC 826: An Ethernet Address Resolution Protocol](https://www.rfc-editor.org/rfc/rfc826)
- [RFC 4632: Classless Inter-domain Routing (CIDR)](https://www.rfc-editor.org/rfc/rfc4632)
- [ip-route(8)](https://man7.org/linux/man-pages/man8/ip-route.8.html)
- [ip-neighbour(8)](https://man7.org/linux/man-pages/man8/ip-neighbour.8.html)
