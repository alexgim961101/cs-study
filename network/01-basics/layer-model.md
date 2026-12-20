# 계층 모델(OSI, TCP/IP)

내 컴퓨터(client)에서 `curl http://10.1.2.10:8000/`을 실행하면, 다른 네트워크에 있는 웹 서버(web)의 응답이 화면에 나옵니다. curl은 웹 요청을 보내고 응답을 출력하는 명령입니다. 요청 한 번이 오가는 동안 여러 프로그램과 장비가 일을 나눠 맡습니다. 이 장은 그 과정을 여섯 노트로 나눠 따라갑니다.

![01장 이야기 지도](images/chapter-map.svg)

이 장의 예시는 아래 구성입니다. client와 web은 서로 다른 네트워크에 있고, 가운데의 router가 두 네트워크를 잇습니다. 각 네트워크 안에서는 스위치가 장비를 잇습니다. 실습에서는 [실습 준비](labs/two-subnets/README.md)의 스크립트로 이 구성을 Docker 컨테이너로 만듭니다.

![client, router, web의 연결 구성](images/lab-topology.svg)

curl이 정하는 것은 "10.1.2.10의 8000번 포트에 `/` 경로를 요청한다"까지입니다. 전기 신호를 보내는 방법이나 router를 거치는 길은 curl 코드에 없습니다. 그 일은 누가 맡을까요?

> 계층 모델은 통신에 필요한 일을 역할별 층(계층)으로 나누고, 각 계층이 바로 아래 계층의 기능만 빌려 쓰게 정한 설계 방식입니다.

## 핵심

### 요청 하나를 네 계층이 나눠 맡습니다

두 컴퓨터가 데이터를 주고받으려면 데이터의 형식과 주고받는 순서를 미리 맞춰야 합니다. 이 약속을 프로토콜(protocol)이라고 합니다. HTTP는 웹 요청과 응답의 형식을 정한 프로토콜입니다.

인터넷이 쓰는 프로토콜 묶음을 TCP/IP라고 하고, TCP/IP는 일을 네 계층으로 나눕니다. 아래 표는 client의 요청 하나를 계층별로 나눈 것입니다.

| 계층 | 이 요청에서 하는 일 | 쓰는 주소나 번호 |
|---|---|---|
| 응용 | HTTP로 `GET /` 요청을 만듦 | URL 경로 `/` |
| 전송 | TCP로 web의 웹 서버 프로그램까지 데이터를 빠짐없이 순서대로 전달 | 포트 8000 |
| 인터넷 | IP로 다른 네트워크에 있는 web 컴퓨터까지 길을 찾음 | IP 주소 10.1.2.10 |
| 링크 | 이더넷으로 같은 네트워크의 다음 장비(router)까지 전달 | MAC 주소 |

| 용어 | 뜻 |
|---|---|
| IP 주소 | 네트워크에서 컴퓨터를 가리키는 주소. 주소를 바꿔 주는 장비(NAT)를 거치지 않으면 다른 네트워크를 지나도 바뀌지 않음 |
| 포트 | 한 컴퓨터 안에서 통신하는 프로그램을 가리키는 번호 |
| 인터페이스 | 컴퓨터가 네트워크에 연결되는 출입구. Linux에서는 eth0 같은 이름으로 부름 |
| MAC 주소 | 인터페이스마다 붙은 주소. 같은 네트워크 안에서만 쓰임 |

각 계층은 바로 아래 계층의 기능만 씁니다. curl은 HTTP 요청을 만들어 TCP 연결로 보낼 뿐이고, TCP는 그 데이터가 어떤 길로 가는지 모릅니다. 길 찾기는 IP가, 다음 장비까지의 전달은 이더넷이 맡습니다. 그래서 한 계층을 바꿔도 나머지는 그대로 둡니다. client를 유선 이더넷에서 Wi-Fi로 옮겨도 curl과 웹 서버 코드는 바뀌지 않습니다.

### OSI 7계층과 계층 번호

TCP/IP 모델과 함께 OSI 모델도 자주 씁니다. OSI는 국제 표준 기구 ISO와 ITU-T가 정한 7계층 참조 모델입니다. 인터넷의 프로토콜은 TCP/IP 모델을 따르지만, 실무에서는 OSI의 계층 번호를 이름처럼 씁니다. 요청을 여러 서버에 나눠 보내는 장비인 로드 밸런서를 예로 들면, L4 로드 밸런서는 IP 주소와 포트까지만 보고, L7 로드 밸런서는 HTTP 요청의 경로까지 보고 보낼 서버를 고릅니다.

| OSI 계층(번호) | TCP/IP 계층 | 예 |
|---|---|---|
| 응용(L7), 표현(L6), 세션(L5) | 응용 | HTTP, DNS(이름을 IP 주소로 바꿈) |
| 전송(L4) | 전송 | TCP, UDP(TCP보다 단순하게 보냄) |
| 네트워크(L3) | 인터넷 | IP, ICMP(전달 중 오류를 알림, ping이 씀) |
| 데이터 링크(L2), 물리(L1) | 링크 | 이더넷, Wi-Fi |

표의 대응은 관례입니다. TCP/IP에는 세션 계층과 표현 계층이 따로 없습니다. TCP/IP의 기준 문서인 RFC 1122는 응용 계층을 OSI의 표현 계층과 응용 계층을 합친 것으로 설명합니다.

### 모델에 딱 맞지 않는 프로토콜도 있습니다

계층 모델은 설계와 소통의 기준이고, 실제 구현을 그대로 그린 그림은 아닙니다. 통신을 암호화하는 TLS는 TCP와 HTTP 사이에 끼어 있습니다. HTTP/3가 쓰는 QUIC은 UDP 위에서 동작하면서, 잃어버린 데이터를 다시 보내는 재전송과 네트워크가 붐빌 때 보내는 양을 줄이는 혼잡 제어를 직접 합니다. 원래 전송 계층인 TCP가 하던 일입니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64), client 컨테이너

client에서 계층마다 쓰는 주소를 확인합니다. 줄 끝의 `|`는 앞 명령의 출력을 다음 명령에 넘깁니다.

| 명령 | 하는 일 |
|---|---|
| `cat` | 파일 내용을 출력. `/sys/class/net/eth0/address`에는 인터페이스 eth0의 MAC 주소가 있음 |
| `hostname -I` | 이 컴퓨터의 IP 주소를 출력 |
| `curl -sv` | 진행 표시를 숨기고(`-s`) 요청 과정을 자세히 출력(`-v`) |
| `-o /dev/null` | 받은 본문을 버림 |
| `2>&1` | 표준 에러로 나오는 자세한 출력을 표준 출력에 합침 |
| `grep -E` | 따옴표 안의 `Connected`나 `GET`이 든 줄만 고름 |
| `cut` | 공백(`-d ' '`)으로 나눈 칸에서 1~4번째와 6번째부터 끝까지만 출력(`-f 1-4,6-`). 괄호 안의 같은 주소가 빠짐 |

```bash
cat /sys/class/net/eth0/address
hostname -I
curl -sv -o /dev/null \
  http://10.1.2.10:8000/ 2>&1 |
  grep -E 'Connected|GET' |
  cut -d ' ' -f 1-4,6-
```

```text
02:42:0a:01:01:0a
10.1.1.10 
* Connected to 10.1.2.10 port 8000
> GET / HTTP/1.1
```

| 출력 | 계층 |
|---|---|
| `02:42:0a:01:01:0a` | 링크: client의 MAC 주소 |
| `10.1.1.10` | 인터넷: client의 IP 주소 |
| `Connected to ... port 8000` | 전송: web의 8000번 포트와 TCP 연결이 맺어짐 |
| `> GET / HTTP/1.1` | 응용: curl이 보낸 HTTP 요청 |

요청 하나에 네 계층의 주소와 번호가 모두 쓰였습니다.

## 다음 이야기

curl이 만든 `GET /` 요청은 TCP, IP, 이더넷을 차례로 거쳐 전선으로 나갑니다. 계층을 하나씩 지날 때 요청은 어떤 모양으로 바뀔까요? [캡슐화와 PDU](encapsulation.md)에서 이어집니다.

## 관련 주제

- [TCP와 UDP](../04-transport/tcp-vs-udp.md)
- [HTTP 메시지와 메서드(멱등성)](../07-http/http-message.md)
- [HTTP/3와 QUIC](../07-http/http3-quic.md)

## 출처

- [RFC 1122: Requirements for Internet Hosts, 1.1.3 Internet Protocol Suite](https://www.rfc-editor.org/rfc/rfc1122)
- [ITU-T X.200: OSI Basic Reference Model](https://www.itu.int/rec/T-REC-X.200-199407-I/en)
- [Computer Networks: A Systems Approach, 1.3 Architecture](https://book.systemsapproach.org/foundation/architecture.html)
- [RFC 9002: QUIC Loss Detection and Congestion Control](https://www.rfc-editor.org/rfc/rfc9002)
