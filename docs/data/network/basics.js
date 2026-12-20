// 01. 네트워크 기초 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("network", "basics", {
  topics: {
    "layer-model": "계층 모델(OSI, TCP/IP)",
    "encapsulation": "캡슐화와 PDU",
    "subnet-gateway": "서브넷과 게이트웨이",
    "network-devices": "네트워크 장비(스위치, 라우터)",
    "latency-bandwidth": "지연과 대역폭",
    "layer-troubleshooting": "계층으로 장애 범위 좁히기",
  },
  questions: [
    // 계층 모델(OSI, TCP/IP)
    {
      id: "basics-001",
      topic: "layer-model",
      level: 1,
      type: "choice",
      q: "RFC 1122가 정한 TCP/IP 모델의 4계층에 속하지 않는 것은?",
      choices: ["링크 계층", "인터넷 계층", "세션 계층", "전송 계층"],
      answer: 2,
      explain: "RFC 1122는 인터넷 프로토콜을 링크, 인터넷, 전송, 응용의 4계층으로 나눕니다. 세션 계층은 OSI 7계층에만 있고 TCP/IP 모델에는 따로 없습니다. RFC 1122는 응용 계층이 OSI의 표현 계층과 응용 계층을 합친 것이라고 설명합니다. 인터넷 계층은 OSI의 네트워크 계층(L3)에 해당합니다.",
    },
    {
      id: "basics-006",
      topic: "layer-model",
      level: 2,
      type: "ox",
      q: "QUIC은 UDP 위에서 동작하지만, 손실 감지와 혼잡 제어 같은 전송 계층 기능을 직접 구현한다.",
      answer: true,
      explain: "UDP는 포트로 프로그램을 구분할 뿐 재전송이나 혼잡 제어를 하지 않습니다. QUIC은 이 기능을 자기 프로토콜 안에서 구현하고, 손실 감지와 혼잡 제어는 RFC 9002에 정의되어 있습니다. 실제 프로토콜이 계층 모델에 딱 맞지 않는 대표적인 예입니다.",
    },
    {
      id: "basics-023",
      topic: "layer-model",
      level: 2,
      type: "choice",
      q: "client가 `curl http://10.1.2.10:8000/`을 실행할 때 쓰이는 값과, 그 값을 쓰는 계층의 짝으로 맞지 않는 것은?",
      choices: [
        "HTTP 요청 `GET /` → 응용 계층",
        "목적지 포트 `8000` → 전송 계층",
        "client의 MAC 주소 → 인터넷 계층",
        "목적지 IP `10.1.2.10` → 인터넷 계층",
      ],
      answer: 2,
      explain: "MAC 주소는 같은 네트워크 안에서만 쓰는 링크 계층의 주소입니다. IP 주소는 인터넷 계층이, 포트는 전송 계층이, `GET /` 같은 HTTP 요청은 응용 계층이 씁니다. 요청 하나에 네 계층의 주소와 번호가 모두 쓰입니다.",
    },
    {
      id: "basics-024",
      topic: "layer-model",
      level: 3,
      type: "choice",
      q: "client에서 아래 명령을 실행했다. 이 출력만으로 알 수 있는 것으로 가장 알맞은 것은?",
      code: `$ curl -sv -o /dev/null \\
    http://10.1.2.10:8000/ 2>&1 |
    grep -E 'Connected|GET' |
    cut -d ' ' -f 1-4,6-
* Connected to 10.1.2.10 port 8000
> GET / HTTP/1.1`,
      choices: [
        "web이 HTTP 상태 코드 200으로 응답했다",
        "web의 8000번 포트와 TCP 연결이 맺어졌다",
        "요청이 router를 거치지 않고 web에 갔다",
        "client가 web의 MAC 주소를 알아냈다",
      ],
      answer: 1,
      explain: "`Connected to ... port 8000`은 전송 계층에서 web의 8000번 포트와 TCP 연결이 맺어졌다는 뜻이고, `> GET / HTTP/1.1`은 curl이 보낸 응용 계층의 요청입니다. 고른 두 줄에는 응답이 없으므로 상태 코드는 알 수 없습니다. 경로와 MAC 주소는 `ip route get`과 `ip neigh`로 따로 봅니다. 실습에서 client의 이웃 표에는 web이 아니라 router의 MAC 주소만 있었습니다.",
    },
    {
      id: "basics-025",
      topic: "layer-model",
      level: 1,
      type: "ox",
      q: "IP 주소는 목적지 컴퓨터를 가리키고, 포트는 그 컴퓨터 안에서 데이터를 넘겨받을 프로그램을 가리킨다.",
      answer: true,
      explain: "인터넷 계층은 IP 주소로 목적지 컴퓨터를 찾고, 전송 계층은 포트로 그 컴퓨터 안의 프로그램을 찾습니다. 실습에서 web의 IP 주소는 10.1.2.10이고, 웹 서버 프로그램은 8000번 포트에서 연결을 기다립니다.",
    },

    // 캡슐화와 PDU
    {
      id: "basics-007",
      topic: "encapsulation",
      level: 1,
      type: "choice",
      q: "HTTP 요청이 이더넷으로 나갈 때 프레임 앞쪽부터 놓이는 순서로 맞는 것은?",
      choices: [
        "이더넷 헤더 → IP 헤더 → TCP 헤더 → HTTP 메시지",
        "IP 헤더 → 이더넷 헤더 → TCP 헤더 → HTTP 메시지",
        "이더넷 헤더 → TCP 헤더 → IP 헤더 → HTTP 메시지",
        "TCP 헤더 → IP 헤더 → 이더넷 헤더 → HTTP 메시지",
      ],
      answer: 0,
      explain: "아래 계층일수록 바깥에 헤더를 붙이므로 링크 계층인 이더넷 헤더가 맨 앞에 오고, IP 헤더와 TCP 헤더 다음에 HTTP 메시지가 옵니다. 이더넷은 맨 끝에 FCS도 붙입니다. 받는 쪽은 바깥부터 헤더를 하나씩 벗겨 위 계층으로 넘깁니다.",
    },
    {
      id: "basics-008",
      topic: "encapsulation",
      level: 2,
      type: "short",
      q: "이더넷 MTU가 1500바이트이고 IPv4와 TCP 헤더에 옵션이 없을 때, TCP 세그먼트 하나에 담을 수 있는 데이터의 최대 크기(MSS)는 몇 바이트인가?",
      answer: ["1460", "1460바이트", "1460byte", "1460bytes", "1460b"],
      explain: "MTU는 이더넷 프레임의 페이로드, 즉 IP 패킷 전체의 최대 크기입니다. 1500에서 IPv4 헤더 20바이트와 TCP 헤더 20바이트를 빼면 1460바이트입니다. 이더넷 헤더 14바이트와 FCS 4바이트는 MTU에 들어가지 않으므로 빼지 않습니다. 실습에서 잡은 SYN에도 `mss 1460`이 들어 있었습니다.",
    },
    {
      id: "basics-010",
      topic: "encapsulation",
      level: 3,
      type: "short",
      q: "client가 curl로 보낸 HTTP 요청 프레임을 `tcpdump -e`로 잡아 길이만 골라 출력했다. 앞의 `length 143`은 이더넷 프레임 길이, 뒤의 `length 77`은 TCP 데이터 길이다. IPv4 헤더가 20바이트일 때 TCP 헤더는 몇 바이트인가?",
      code: `$ F='tcp[tcpflags] & tcp-push != 0'
$ tcpdump -i eth0 -e -nn -t -c 1 \\
    "$F and dst port 8000" \\
    2>/dev/null |
    grep -o 'length [0-9]*'
length 143
length 77`,
      answer: ["32", "32바이트", "32byte", "32bytes", "32b"],
      explain: "143에서 이더넷 헤더 14, IPv4 헤더 20, TCP 데이터 77을 빼면 32바이트입니다. 기본 TCP 헤더 20바이트에 옵션 12바이트가 더해졌습니다. 같은 요청을 `-v`로 잡으면 `options [nop,nop,TS val ... ecr ...]`처럼 타임스탬프 옵션이 보입니다. Linux 기본 설정(`net.ipv4.tcp_timestamps = 1`)에서는 이 옵션이 붙어 TCP 헤더가 32바이트인 세그먼트가 흔합니다.",
    },
    {
      id: "basics-011",
      topic: "encapsulation",
      level: 2,
      type: "choice",
      q: "VXLAN(이더넷 프레임을 UDP 패킷에 담아 다른 네트워크 너머로 보내는 방식) 같은 터널은 안쪽 프레임 전체를 바깥 UDP/IP 헤더로 한 번 더 감싼다. 이 패킷이 터널 구간의 라우터를 지날 때, 라우터가 경로를 정하는 기준은?",
      choices: [
        "안쪽 IP 헤더의 목적지 IP",
        "안쪽 이더넷 헤더의 목적지 MAC",
        "바깥 IP 헤더의 목적지 IP",
        "안쪽 TCP 헤더의 목적지 포트",
      ],
      answer: 2,
      explain: "캡슐화된 안쪽 프레임은 바깥 계층에게 해석하지 않는 페이로드입니다. 터널 구간의 라우터는 바깥 IP 헤더만 보고 터널 끝점으로 보내고, 안쪽 헤더는 터널 끝점이 바깥 헤더를 벗긴 뒤에야 쓰입니다. 바깥 헤더가 더해지는 만큼 안쪽 패킷이 쓸 수 있는 크기도 줄어듭니다.",
    },

    // 서브넷과 게이트웨이
    {
      id: "basics-019",
      topic: "subnet-gateway",
      level: 3,
      type: "choice",
      q: "client가 1.1.1.1로 보내는 패킷을 `eth0`에서 캡처했다. 프레임의 목적지 MAC과 목적지 IP로 맞는 것은?",
      code: `$ ip route get 1.1.1.1 | head -1 |
    cut -d ' ' -f 1-3
1.1.1.1 via 10.1.1.1
$ ip neigh | cut -d ' ' -f 1,5
10.1.1.254 02:42:0a:01:01:fe
10.1.1.1 02:42:f8:97:94:7a`,
      choices: [
        "MAC `02:42:f8:97:94:7a`, IP `1.1.1.1`",
        "MAC `02:42:f8:97:94:7a`, IP `10.1.1.1`",
        "MAC `02:42:0a:01:01:fe`, IP `1.1.1.1`",
        "MAC `ff:ff:ff:ff:ff:ff`, IP `1.1.1.1`",
      ],
      answer: 0,
      explain: "`via 10.1.1.1`은 기본 게이트웨이 10.1.1.1을 거치는 경로라는 뜻입니다. 프레임은 게이트웨이에게 보내므로 목적지 MAC은 이웃 표에 있는 10.1.1.1의 MAC이고, 목적지 IP는 최종 목적지인 1.1.1.1 그대로입니다. router(10.1.1.254)는 10.1.2.0/24로 가는 경로에만 쓰입니다. 게이트웨이의 IP 주소는 게이트웨이의 MAC 주소를 알아내는 데만 쓰고 IP 헤더에는 들어가지 않습니다.",
    },
    {
      id: "basics-027",
      topic: "subnet-gateway",
      level: 3,
      type: "choice",
      q: "client의 라우팅 테이블이 아래와 같다. client가 10.1.3.5로 패킷을 보낼 때, 그 패킷을 담은 프레임의 목적지 MAC은 누구의 MAC인가?",
      code: `$ ip route | cut -d ' ' -f 1-3
default via 10.1.1.1
10.1.1.0/24 dev eth0
10.1.2.0/24 via 10.1.1.254`,
      choices: [
        "10.1.3.5의 MAC",
        "router(10.1.1.254)의 MAC",
        "모든 장비에게 가는 브로드캐스트 MAC",
        "기본 게이트웨이(10.1.1.1)의 MAC",
      ],
      answer: 3,
      explain: "10.1.3.5는 `10.1.1.0/24`에도 `10.1.2.0/24`에도 들지 않으므로, 맞는 항목이 없을 때 쓰는 `default` 경로를 따라 기본 게이트웨이 10.1.1.1로 보냅니다. 실습에서 `ip route get 10.1.3.5`도 `via 10.1.1.1`을 출력했습니다. 10.1.3.5는 다른 서브넷이므로 client는 그 MAC 주소를 쓰지 않습니다. 목적지 IP는 10.1.3.5 그대로입니다.",
    },
    {
      id: "basics-028",
      topic: "subnet-gateway",
      level: 2,
      type: "ox",
      q: "client가 다른 서브넷의 web(10.1.2.10)에 요청을 보낼 때, IP 헤더의 목적지 IP에는 게이트웨이인 router의 주소 10.1.1.254가 들어간다.",
      answer: false,
      explain: "게이트웨이 쪽으로 바뀌는 것은 이더넷 헤더의 목적지 MAC뿐입니다. 실습에서 client가 보낸 프레임을 tcpdump로 잡으면 목적지 MAC은 router의 `02:42:0a:01:01:fe`이고, 목적지 IP는 web의 10.1.2.10이었습니다. 게이트웨이의 IP 주소는 게이트웨이의 MAC 주소를 ARP로 알아내는 데만 씁니다.",
    },

    // 네트워크 장비(스위치, 라우터)
    {
      id: "basics-017",
      topic: "network-devices",
      level: 1,
      type: "choice",
      q: "목적지 MAC 주소가 MAC 테이블에 없는 프레임을 받은 스위치가 하는 일은?",
      choices: [
        "프레임을 버리고 출발지로 ICMP 오류를 보낸다",
        "ARP 요청을 보내 목적지 MAC의 위치를 알아낸다",
        "들어온 스위치 포트를 뺀 모든 스위치 포트로 보낸다",
        "기본 게이트웨이가 연결된 스위치 포트로만 보낸다",
      ],
      answer: 2,
      explain: "스위치는 모르는 목적지 MAC을 flooding합니다. 상대가 응답하면 그 프레임의 출발지 MAC과 들어온 스위치 포트를 MAC 테이블에 적으므로, 다음부터는 그 스위치 포트로만 보냅니다. ARP는 호스트가 IP 주소로 MAC 주소를 알아내는 동작이고, 스위치가 하는 일이 아닙니다.",
    },
    {
      id: "basics-018",
      topic: "network-devices",
      level: 2,
      type: "ox",
      q: "L2 스위치는 프레임의 목적지 IP 주소를 보고 내보낼 스위치 포트를 고른다.",
      answer: false,
      explain: "L2 스위치는 이더넷 헤더의 목적지 MAC과 MAC 테이블로 스위치 포트를 고르고, IP 헤더는 보지 않습니다. 목적지 IP로 경로를 정하는 일은 라우터(L3 장비)가 합니다. 라우팅 기능을 더한 L3 스위치도 있지만, IP로 전달하는 부분은 라우터 기능입니다.",
    },
    {
      id: "basics-009",
      topic: "network-devices",
      level: 2,
      type: "ox",
      q: "라우터는 IP 헤더를 바꾸지 않고 전달하므로, IP 헤더 체크섬은 출발지에서 계산한 값 그대로 목적지에 도착한다.",
      answer: false,
      explain: "라우터는 패킷을 넘길 때마다 TTL을 1 줄입니다. TTL은 IP 헤더의 값이므로 헤더 체크섬도 라우터마다 다시 계산합니다(RFC 791). 실습에서 같은 SYN을 client는 TTL 64로, web은 TTL 63으로 잡았습니다. NAT가 없다면 출발지와 목적지 IP는 그대로이지만, IP 헤더 전체가 그대로인 것은 아닙니다.",
    },
    {
      id: "basics-020",
      topic: "network-devices",
      level: 2,
      type: "choice",
      q: "서버 200대가 스위치로만 연결된 하나의 LAN(한 건물이나 데이터센터 안의 근거리 네트워크)을 라우터로 두 서브넷으로 나눴다. 나누기 전과 비교해 달라지는 것은?",
      choices: [
        "같은 서브넷 안의 서버끼리도 라우터를 거쳐 통신한다",
        "ARP 같은 브로드캐스트가 각 서브넷 안에서만 퍼진다",
        "스위치가 MAC 테이블 없이 모든 프레임을 flooding한다",
        "서브넷 사이를 오가는 패킷은 TTL이 줄지 않는다",
      ],
      answer: 1,
      explain: "라우터는 브로드캐스트를 다른 네트워크로 넘기지 않으므로 브로드캐스트 범위가 서브넷 단위로 나뉩니다. 같은 서브넷 안의 통신은 여전히 스위치만 거치고, 서브넷 사이를 오가는 패킷은 라우터에서 TTL이 줄어듭니다. 호스트가 많은 네트워크를 나누는 주된 이유가 이 브로드캐스트 범위입니다.",
    },
    {
      id: "basics-021",
      topic: "network-devices",
      level: 3,
      type: "choice",
      q: "같은 데이터센터의 다른 서브넷 서버로 traceroute를 실행하니 홉이 2개(게이트웨이, 목적지)만 나왔다. 실제 경로에는 스위치 4대와 라우터 1대가 있다. 홉이 2개뿐인 이유는?",
      choices: [
        "스위치들이 ICMP를 막아 응답이 생략되었기 때문",
        "traceroute는 처음과 마지막 홉만 표시하기 때문",
        "스위치가 TTL을 0으로 만들어 패킷을 버렸기 때문",
        "TTL을 줄이는 라우터와 목적지만 홉으로 보이기 때문",
      ],
      answer: 3,
      explain: "traceroute는 TTL을 1부터 늘려 보내고, TTL이 0이 되어 패킷을 버린 장비가 보내는 ICMP Time Exceeded로 홉을 찾습니다. L2 스위치는 IP 헤더를 보지 않고 TTL을 줄이지 않으므로 홉으로 나타나지 않습니다. 실습에서도 traceroute에는 router와 web만 나왔습니다. ICMP를 막은 라우터는 생략되지 않고 `*`로 표시됩니다.",
    },
    {
      id: "basics-022",
      topic: "network-devices",
      level: 2,
      type: "short",
      q: "Linux 서버를 두 네트워크 사이의 라우터로 쓰려고 인터페이스 주소와 라우팅을 설정했다. 그래도 한 인터페이스로 들어온 패킷이 다른 인터페이스로 나가지 않을 때, 먼저 확인할 IPv4 커널 파라미터(sysctl) 이름은?",
      answer: [
        "net.ipv4.ip_forward",
        "ip_forward",
        "net.ipv4.ip_forward=1",
        "/proc/sys/net/ipv4/ip_forward",
        "net.ipv4.conf.all.forwarding",
      ],
      explain: "`net.ipv4.ip_forward`가 0이면 커널은 자기 주소로 오지 않은 패킷을 다른 인터페이스로 넘기지 않습니다. 커널 기본값은 0이고, `sysctl -w net.ipv4.ip_forward=1`로 켭니다. 실습의 router 컨테이너도 이 값을 1로 켜고 실행합니다. 방화벽의 FORWARD 체인 정책도 전달을 막을 수 있으므로 함께 확인합니다.",
    },

    // 지연과 대역폭
    {
      id: "basics-012",
      topic: "latency-bandwidth",
      level: 2,
      type: "short",
      q: "대역폭이 10Gbit/s이고 RTT가 40ms인 경로의 BDP(bandwidth-delay product)는 몇 MB인가? (1MB = 10^6바이트)",
      answer: ["50", "50mb", "50메가바이트", "50mbyte", "50mbytes"],
      explain: "BDP = 대역폭 × RTT = 10^10 bit/s × 0.04s = 4 × 10^8 bit이고, 8로 나누면 50 × 10^6바이트입니다. 링크를 꽉 채우려면 ACK를 받기 전에 이만큼을 보내 둘 수 있어야 합니다. 윈도가 이보다 작으면 처리량은 \"윈도 ÷ RTT\"에서 멈춥니다.",
    },
    {
      id: "basics-013",
      topic: "latency-bandwidth",
      level: 2,
      type: "short",
      q: "광섬유에서 빛이 초속 약 20만 km로 간다고 하자. 3000km 떨어진 서버와의 RTT는 전파 지연만 따져도 최소 몇 ms인가?",
      answer: ["30", "30ms", "약30", "약30ms", "30밀리초", "약30밀리초"],
      explain: "편도 전파 지연은 3000km ÷ 200,000km/s = 15ms이고, 왕복이므로 30ms입니다. 실제 경로는 직선보다 길고 큐잉 지연과 처리 지연도 더해지므로 측정한 RTT는 이보다 큽니다. 대역폭을 늘려도 이 값은 줄지 않습니다.",
    },
    {
      id: "basics-014",
      topic: "latency-bandwidth",
      level: 3,
      type: "choice",
      q: "RTT가 약 100ms이고 대역폭이 10Mbit/s인 경로에서 1KB 파일(small)과 2MB 파일(large)을 받은 결과다. 다른 조건은 그대로 두고 대역폭만 10배로 늘리면 어떻게 될 가능성이 가장 높은가?",
      code: `$ F='%{time_connect}'
$ F="$F %{time_starttransfer}"
$ F="$F %{time_total}\\n"
$ for f in small large; do
    curl -s -o /dev/null -w "$F" \\
      http://10.1.2.10:8000/$f
  done
0.108804 0.220415 0.220484
0.103602 0.208926 2.134462`,
      choices: [
        "두 요청 모두 전체 시간이 약 1/10로 줄어든다",
        "small은 거의 그대로이고 large는 크게 줄어든다",
        "small은 크게 줄고 large는 거의 그대로이다",
        "두 요청 모두 RTT가 정하므로 거의 그대로이다",
      ],
      answer: 1,
      explain: "small은 연결에 1 RTT, 요청과 응답에 1 RTT로 끝나 대역폭과 거의 관계가 없습니다. large는 첫 바이트 이후 약 1.9초 중 대부분이 전송 지연(16Mbit ÷ 10Mbit/s = 1.6초)이므로, 대역폭이 늘면 크게 줄어듭니다. 다만 첫 바이트까지의 2 RTT는 그대로이고, TCP가 보내는 양을 RTT마다 늘리는 동안은 대역폭을 다 쓰지 못하므로 1/10까지 줄지는 않습니다. 실습에서 대역폭 제한을 없애고 지연만 남겼을 때 large는 약 1초가 걸렸습니다.",
    },
    {
      id: "basics-015",
      topic: "latency-bandwidth",
      level: 2,
      type: "ox",
      q: "라우터의 큐가 크면, 혼잡할 때 패킷 손실이 없어도 지연이 크게 늘 수 있다.",
      answer: true,
      explain: "큐가 크면 넘치는 패킷을 버리는 대신 쌓아 두므로, 패킷은 결국 도착하지만 큐에서 기다린 만큼 늦습니다. 이 현상을 bufferbloat라고 부릅니다. 손실률만 보고 네트워크가 정상이라고 판단하면 이런 큐잉 지연을 놓칩니다.",
    },
    {
      id: "basics-016",
      topic: "latency-bandwidth",
      level: 3,
      type: "choice",
      q: "두 리전 사이 회선은 10Gbit/s이고 RTT는 100ms다. 단일 TCP 연결로 복제하는데 처리량이 약 320Mbit/s에서 멈춘다. 윈도가 최대 4MB일 때 가장 알맞은 설명은?",
      choices: [
        "회선이 계약한 10Gbit/s보다 훨씬 느리게 동작하고 있다",
        "패킷이 커서 전송 지연이 RTT보다 길어지고 있다",
        "전파 지연이 길면 회선의 대역폭 자체가 줄어든다",
        "한 RTT에 4MB만 보내므로 4MB ÷ 0.1초가 상한이다",
      ],
      answer: 3,
      explain: "TCP는 ACK를 받기 전에 윈도만큼만 보내므로, 한 RTT에 보낼 수 있는 양의 상한이 윈도입니다. 4MB ÷ 0.1초 = 40MB/s = 320Mbit/s로 측정값과 맞습니다. 회선을 채우려면 윈도가 BDP인 10Gbit/s × 0.1초 = 125MB 이상이어야 하므로, 송수신 버퍼(윈도)를 키우거나 연결을 여러 개 씁니다.",
    },

    // 계층으로 장애 범위 좁히기
    {
      id: "basics-002",
      topic: "layer-troubleshooting",
      level: 2,
      type: "choice",
      q: "장애 증상과, 그 증상이 직접 드러내는 계층의 짝으로 맞지 않는 것은?",
      choices: [
        "`ip link`에 `NO-CARRIER`가 보인다 → L1/L2",
        "`nc`가 `Connection refused`를 받는다 → L4",
        "`curl`이 HTTP 500 응답을 받는다 → L7",
        "DNS 이름 조회가 실패한다 → L3",
      ],
      answer: 3,
      explain: "DNS는 UDP나 TCP 위에서 동작하는 응용 계층 프로토콜이므로, 조회 실패는 L7에서 드러난 증상입니다. 원인이 아래 계층에 있을 수는 있지만, 그것은 `ping`이나 `ip route`로 따로 확인합니다. `NO-CARRIER`는 연결된 상대 장치가 꺼져 링크 신호가 없다는 뜻이고, `Connection refused`는 TCP 연결 단계에서 거절당했다는 뜻입니다.",
    },
    {
      id: "basics-003",
      topic: "layer-troubleshooting",
      level: 3,
      type: "choice",
      q: "web(10.1.2.10)에 8080번 포트를 쓰는 API를 배포한 직후 접속이 안 된다는 보고를 받고, client에서 아래 명령을 실행했다. 다음으로 확인할 것으로 가장 알맞은 것은?",
      code: `$ ping -c 1 -W 1 10.1.2.10 |
    grep -o 'ttl=.*'
ttl=63 time=0.070 ms
$ nc -zv -w 2 10.1.2.10 8080 2>&1 |
    cut -d : -f 3
 Connection refused`,
      choices: [
        "서버에서 `ss -tlnp`로 8080 포트를 듣는지 본다",
        "클라이언트에서 `ip route`로 서버까지 가는 경로를 본다",
        "서버 인터페이스의 링크 상태를 `ip link`로 본다",
        "서버 앞 방화벽이 ICMP를 막는지 규칙을 확인한다",
      ],
      answer: 0,
      explain: "ping이 성공했으므로 인터넷 계층까지는 정상입니다. `Connection refused`는 패킷이 서버까지 갔지만 그 포트를 듣는 프로그램이 없어 연결이 거절된 경우가 대부분입니다. `ss -tlnp`는 TCP 포트를 듣는 프로그램 목록을 보여 주는 명령이라, 8080 포트를 듣는 프로그램이 있는지 바로 확인할 수 있습니다. 보낼 경로가 없으면 `Network is unreachable`이나 `No route to host`가 나오고, 방화벽이 패킷을 버리면 timeout이 납니다. 프로그램이 다른 포트나 `127.0.0.1`에서만 연결을 기다리는지도 함께 봅니다.",
    },
    {
      id: "basics-004",
      topic: "layer-troubleshooting",
      level: 2,
      type: "ox",
      q: "ping에 응답하지 않는 서버라면 그 서버의 TCP 서비스에도 접속할 수 없다.",
      answer: false,
      explain: "ping은 ICMP를 쓰고, TCP 서비스와는 다른 프로토콜입니다. 방화벽이나 클라우드 보안 그룹은 ICMP만 막고 서비스 포트는 열어 둘 수 있습니다. 실습에서 web의 방화벽에 ICMP를 버리는 규칙을 넣으면 ping은 100% 손실이었지만 curl은 200을 받았습니다. 서비스 상태는 `nc -zv <주소> <포트>`나 `curl`처럼 실제 포트로 확인합니다.",
    },
    {
      id: "basics-005",
      topic: "layer-troubleshooting",
      level: 3,
      type: "choice",
      q: "client에서 API 서버(10.1.2.20)의 8080번 포트로 보낸 요청이 실패해 `curl -v`로 다시 요청했다. 아래 출력을 보고 원인을 찾을 범위로 가장 알맞은 것은?",
      code: `$ curl -sv --max-time 3 \\
    http://10.1.2.20:8080/ 2>&1 |
    grep -E '^[*>] (Conn|Oper|GET)' |
    cut -d ' ' -f 1-5
* Connected to 10.1.2.20 (10.1.2.20)
> GET / HTTP/1.1
* Operation timed out after`,
      choices: [
        "서버까지 라우팅 경로가 없어 패킷이 닿지 않는다",
        "TCP 연결은 됐고 서버 프로그램이 응답하지 않는다",
        "방화벽이 8080번 포트로 오는 SYN을 버린다",
        "서버에 8080번 포트를 듣는 프로그램이 없다",
      ],
      answer: 1,
      explain: "`Connected to`는 TCP 연결이 맺어졌다는 뜻이므로 인터넷 계층과 전송 계층은 정상입니다. 요청(`> GET`)을 보낸 뒤 `--max-time 3`으로 정한 3초 안에 응답이 오지 않았으니, 요청을 처리하는 서버 프로그램 쪽을 봐야 합니다. 방화벽이 패킷을 버리면 `Connected to` 없이 연결 단계에서 timeout이 나고, 듣는 프로그램이 없으면 `Connection refused`가 납니다.",
    },
    {
      id: "basics-026",
      topic: "layer-troubleshooting",
      level: 3,
      type: "choice",
      q: "client에서 web의 8000번 포트로 접속이 안 된다는 보고를 받고 아래 명령을 실행했다. 다음으로 확인할 곳으로 가장 알맞은 것은?",
      code: `$ ping -c 1 -W 1 10.1.2.10 |
    grep -o 'ttl=.*'
ttl=63 time=0.048 ms
$ nc -zv -w 2 10.1.2.10 8000 2>&1 |
    grep -o -e refused -e 'timed out'
timed out`,
      choices: [
        "web이나 경로 중간의 방화벽이 막는지",
        "client의 eth0이 켜져(UP) 있는지",
        "web에 8000번 포트를 듣는 프로그램이 있는지",
        "web이 요청 경로에 404를 돌려주는지",
      ],
      answer: 0,
      explain: "ping이 성공했으므로 오가는 경로는 있고 인터넷 계층까지는 정상입니다. 8000번 연결은 `Connection refused`가 아니라 timeout이므로 상대가 아무 응답도 하지 않았습니다. 듣는 프로그램이 없으면 refused가 오므로, 패킷을 버리는 방화벽을 먼저 봅니다. 실습에서 web에 `iptables -A INPUT -p tcp --dport 8000 -j DROP`을 넣었을 때 이 출력이 나왔습니다.",
    },
  ],
});
