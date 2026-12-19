# 캡슐화와 PDU

> 데이터가 아래 계층으로 내려갈 때마다 그 계층의 헤더를 붙이고, 받는 쪽은 아래 계층부터 헤더를 벗겨 내는 과정입니다.

## 핵심

### 동작 방식

- 각 계층은 위에서 받은 데이터를 해석하지 않는 페이로드로 보고, 앞에 자기 헤더를 붙입니다. 이더넷은 끝에 오류 검사 값(FCS)도 붙입니다.
- 받는 쪽은 헤더 필드로 다음 단계를 고릅니다. EtherType `0x0800`은 IPv4, IP protocol `6`은 TCP를 가리키고, TCP 목적지 포트로 소켓을 찾습니다.

![계층을 내려갈 때마다 헤더가 하나씩 붙는 모습](images/encapsulation.svg)

### PDU 이름

| 계층 | PDU |
|---|---|
| 전송 | 세그먼트(TCP), 데이터그램(UDP) |
| 인터넷 | 패킷(IP 데이터그램) |
| 링크 | 프레임 |

### 헤더 크기

- 이더넷 헤더는 14바이트, FCS는 4바이트입니다. IPv4와 TCP 헤더는 옵션이 없으면 각각 20바이트입니다.
- 이더넷 MTU 1500바이트에서 두 헤더를 빼면, 한 세그먼트의 데이터는 최대 1460바이트(MSS)입니다.
- 터널은 바깥에 헤더를 한 겹 더 씌우므로 안쪽 패킷이 쓸 수 있는 크기가 줄어듭니다.

### 중간 장비가 바꾸는 것

- 라우터는 홉마다 이더넷 헤더를 새로 붙이므로 MAC 주소는 구간마다 바뀝니다.
- IP 주소는 끝까지 그대로입니다. 다만 TTL이 줄어서 IP 헤더 체크섬은 홉마다 다시 계산합니다. NAT는 주소와 포트도 바꿉니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04(`net-lab` Docker 이미지). 캡처를 켠 채 `curl http://example.com`을 실행해 SYN 프레임을 잡았습니다. 상대 IP는 실행마다 다릅니다.

```bash
$ tcpdump -i eth0 -e -nn -XX -c 1 \
    'tcp[tcpflags] & tcp-syn != 0 and port 80'
02:42:ac:11:00:04 > 02:42:4a:0e:ef:b8, ethertype IPv4 (0x0800),
length 74: 172.17.0.4.51378 > 104.20.23.154.80: Flags [S], ...
  0x0000:  0242 4a0e efb8 0242 ac11 0004 0800 4500
  0x0010:  003c 9fae 4000 4006 6f4a ac11 0004 6814
  0x0020:  179a c8b2 0050 d3a0 df1f 0000 0000 a002
```

- 첫 14바이트가 이더넷 헤더입니다. 목적지 MAC `0242 4a0e efb8`은 웹 서버가 아니라 게이트웨이의 MAC이고, `0800`은 IPv4입니다.
- `45`는 IPv4와 헤더 20바이트, `4006`은 TTL 64와 protocol 6(TCP)입니다.
- 74바이트는 이더넷 14, IP 20, TCP 40의 합입니다. SYN에는 MSS 같은 옵션이 붙어 TCP 헤더가 깁니다.
- 대부분의 NIC는 FCS를 넘기지 않으므로 캡처에 FCS가 없습니다.

## 관련 주제

- [계층 모델(OSI, TCP/IP)](layer-model.md)
- [네트워크 장비(스위치, 라우터)](network-devices.md)
- [MTU와 단편화](../02-link/mtu.md)

## 출처

- [RFC 1122: Requirements for Internet Hosts, 1.3.3 Terminology](https://www.rfc-editor.org/rfc/rfc1122)
- [RFC 894: A Standard for the Transmission of IP Datagrams over Ethernet Networks](https://www.rfc-editor.org/rfc/rfc894)
- [RFC 791: Internet Protocol](https://www.rfc-editor.org/rfc/rfc791)
- [RFC 9293: Transmission Control Protocol](https://www.rfc-editor.org/rfc/rfc9293)
- [Wireshark Wiki: Ethernet](https://wiki.wireshark.org/Ethernet)
