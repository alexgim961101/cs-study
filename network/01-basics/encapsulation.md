# 캡슐화와 PDU

앞 노트에서 client의 요청 하나를 응용, 전송, 인터넷, 링크 네 계층이 나눠 맡는다고 했습니다. curl이 만든 `GET /` 요청이 전선으로 나갈 때, 각 계층은 이 요청에 무엇을 더할까요?

> 캡슐화는 데이터가 아래 계층으로 내려갈 때마다 그 계층의 헤더(주소 같은 안내 정보)를 앞에 붙이는 과정입니다. 받는 쪽은 바깥 헤더부터 하나씩 벗겨 냅니다.

## 핵심

### 계층마다 헤더를 하나씩 붙입니다

curl의 요청은 `GET / HTTP/1.1`로 시작하는 글자 몇십 바이트입니다. 이 요청이 전선으로 나가기까지 계층마다 헤더가 하나씩 붙습니다. 아래 계층은 위에서 받은 데이터 전체를 해석하지 않고 그대로 싣습니다. 이렇게 헤더 뒤에 실린 데이터를 페이로드(payload)라고 합니다.

1. 전송 계층의 TCP가 출발지 포트와 목적지 포트 8000을 적은 TCP 헤더를 붙입니다.
2. 인터넷 계층의 IP가 출발지 IP 10.1.1.10과 목적지 IP 10.1.2.10을 적은 IP 헤더를 붙입니다.
3. 링크 계층의 이더넷이 출발지 MAC과 목적지 MAC을 적은 이더넷 헤더를 붙이고, 맨 끝에 전달 중 데이터가 깨졌는지 검사하는 값(FCS)을 붙입니다.

![계층을 내려갈 때마다 헤더가 하나씩 붙는 모습](images/encapsulation.svg)

받는 web은 거꾸로 바깥 헤더부터 읽습니다. 헤더에는 안에 든 데이터를 누구에게 넘길지가 적혀 있습니다. 이더넷 헤더의 EtherType `0x0800`은 안에 IPv4 패킷이 있다는 뜻이고, IP 헤더의 protocol 번호 `6`은 안에 TCP가 있다는 뜻입니다. TCP는 목적지 포트 8000으로 웹 서버 프로그램을 찾습니다.

[인터랙티브: 헤더가 붙고 벗겨지는 순서](../../docs/sim/network/encapsulation.html)

### 계층마다 데이터 단위의 이름이 다릅니다

계층마다 주고받는 데이터 한 덩어리를 PDU(protocol data unit)라고 하고, 위 그림처럼 메시지, 세그먼트, 패킷, 프레임으로 이름이 다릅니다. 전송 계층이 TCP 대신 UDP를 쓰면 그 PDU는 세그먼트가 아니라 데이터그램이라고 부릅니다.

### 헤더도 크기를 차지합니다

이더넷 헤더는 14바이트, FCS는 4바이트이고, IPv4 헤더와 TCP 헤더는 옵션이 없으면 각각 20바이트입니다.

MTU(maximum transmission unit)는 링크 계층이 프레임 하나에 실을 수 있는 페이로드의 최대 크기입니다. 이더넷의 MTU는 보통 1500바이트입니다. 여기서 IP 헤더와 TCP 헤더 40바이트를 빼면, TCP 세그먼트 하나에 담는 데이터는 최대 1460바이트입니다. 이 값을 MSS(maximum segment size)라고 합니다.

터널은 패킷 전체를 다른 패킷의 페이로드로 한 번 더 감싸 보내는 방식이고, VPN이 대표적인 예입니다. 바깥에 헤더가 한 겹 더 붙으므로 안쪽 패킷이 쓸 수 있는 크기가 줄어듭니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64), client 컨테이너

tcpdump는 인터페이스를 지나는 프레임을 잡아 보여 주는 도구입니다. client에서 tcpdump를 켜 둔 채 curl을 실행합니다. TCP는 데이터를 보내기 전에 연결부터 맺고, 연결을 여는 첫 세그먼트를 SYN이라고 합니다.

| 명령이나 옵션 | 뜻 |
|---|---|
| `-i eth0` | eth0 인터페이스에서 잡음 |
| `-nn` | 주소와 포트를 이름으로 바꾸지 않음 |
| `-t`, `-q` | 시각을 빼고 요약 줄을 짧게 출력 |
| `-xx` | 이더넷 헤더부터 프레임 전체를 16진수로 출력 |
| `-c 1` | 프레임 하나만 잡고 끝냄 |
| `'tcp[tcpflags] & tcp-syn != 0'` | SYN만 고르는 조건 |
| `2>/dev/null` | tcpdump가 표준 에러로 내는 안내 문구를 버림 |
| 줄 끝의 `&` | tcpdump를 켜 둔 채 다음 줄을 실행 |
| `sleep 1` | tcpdump가 준비되도록 1초 기다림 |
| `wait` | 켜 둔 tcpdump가 끝날 때까지 기다림 |

```bash
tcpdump -i eth0 -nn -t -q -xx -c 1 \
  'tcp[tcpflags] & tcp-syn != 0' \
  2>/dev/null &
sleep 1
curl -s -o /dev/null \
  http://10.1.2.10:8000/
wait
```

```text
IP 10.1.1.10.60392 > 10.1.2.10.8000: tcp 0
	0x0000:  0242 0a01 01fe 0242 0a01 010a 0800 4500
	0x0010:  003c d390 4000 4006 5016 0a01 010a 0a01
	0x0020:  020a ebe8 1f40 750a 1351 0000 0000 a002
	0x0030:  faf0 1744 0000 0204 05b4 0402 080a cc82
	0x0040:  1750 0000 0000 0103 0307
```

16진수 두 자리가 1바이트입니다. 예를 들어 `0a`는 10, `1f40`은 8000입니다. 줄 앞의 `0x0010`은 그 줄의 시작 바이트 위치(16진수)입니다. 표의 TTL은 패킷이 거칠 수 있는 라우터 수를 제한하는 값이고, [네트워크 장비(스위치, 라우터)](network-devices.md)에서 자세히 봅니다.

| 바이트(0부터) | 값 | 뜻 |
|---|---|---|
| 0~5 | `0242 0a01 01fe` | 목적지 MAC. web이 아니라 router의 MAC |
| 6~11 | `0242 0a01 010a` | 출발지 MAC. client의 MAC |
| 12~13 | `0800` | EtherType. 안에 IPv4 패킷이 있음 |
| 14 | `45` | IP 헤더 시작. 4는 IPv4, 5는 헤더 길이를 4바이트 단위로 센 값이라 5 × 4 = 20바이트 |
| 22~23 | `4006` | TTL 64, protocol 6(TCP) |
| 26~33 | `0a01 010a 0a01 020a` | 출발지 IP 10.1.1.10, 목적지 IP 10.1.2.10 |
| 34~37 | `ebe8 1f40` | 출발지 포트 60392, 목적지 포트 8000 |

마지막 줄은 0x0040(64)번째 바이트부터 10바이트이므로 프레임은 모두 74바이트입니다. 이더넷 헤더 14, IP 헤더 20, TCP 헤더 40의 합이고, SYN에는 MSS 같은 옵션이 붙어 TCP 헤더가 20바이트보다 깁니다. 인터페이스가 FCS를 검사한 뒤 떼고 넘기므로 캡처에는 FCS가 없습니다.

## 다음 이야기

프레임의 목적지 IP는 web인데, 목적지 MAC은 web이 아니라 router였습니다. client는 web으로 가는 프레임을 왜 router에 보낼까요? [서브넷과 게이트웨이](subnet-gateway.md)에서 이어집니다.

## 관련 주제

- [이더넷과 MAC 주소](../02-link/ethernet-mac.md)
- [MTU와 단편화](../02-link/mtu.md)

## 출처

- [RFC 1122: Requirements for Internet Hosts, 1.3.3 Terminology](https://www.rfc-editor.org/rfc/rfc1122)
- [RFC 894: A Standard for the Transmission of IP Datagrams over Ethernet Networks](https://www.rfc-editor.org/rfc/rfc894)
- [RFC 791: Internet Protocol](https://www.rfc-editor.org/rfc/rfc791)
- [RFC 9293: Transmission Control Protocol](https://www.rfc-editor.org/rfc/rfc9293)
- [Wireshark Wiki: Ethernet](https://wiki.wireshark.org/Ethernet)
- [tcpdump(1)](https://www.tcpdump.org/manpages/tcpdump.1.html)
