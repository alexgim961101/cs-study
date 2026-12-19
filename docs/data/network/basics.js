// 01. 네트워크 기초 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("network", "basics", {
  topics: {
    "layer-model": "계층 모델(OSI, TCP/IP)",
    "encapsulation": "캡슐화와 PDU",
    "latency-bandwidth": "지연과 대역폭",
    "network-devices": "네트워크 장비(스위치, 라우터)",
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
      id: "basics-002",
      topic: "layer-model",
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
      explain: "DNS는 UDP나 TCP 위에서 동작하는 응용 계층 프로토콜이므로, 조회 실패는 L7에서 드러난 증상입니다. 원인이 아래 계층에 있을 수는 있지만, 그것은 `ping`이나 `ip route`로 따로 확인합니다. `NO-CARRIER`는 링크 신호가 없다는 뜻이고, `Connection refused`는 TCP 연결 단계에서 거절당했다는 뜻입니다.",
    },
    {
      id: "basics-003",
      topic: "layer-model",
      level: 3,
      type: "choice",
      q: "배포 직후 API 서버에 접속이 안 된다는 보고를 받고 클라이언트에서 아래 명령을 실행했다. 다음으로 확인할 것으로 가장 알맞은 것은?",
      code: `$ ping -c 2 10.0.2.15
2 packets transmitted, 2 received, 0% packet loss, time 1001ms
$ nc -zv -w 2 10.0.2.15 8080
nc: connect to 10.0.2.15 port 8080 (tcp) failed: Connection refused`,
      choices: [
        "서버에서 `ss -tlnp`로 8080 리슨 여부를 본다",
        "클라이언트에서 `ip route`로 서버까지 가는 경로를 본다",
        "서버 NIC의 링크 상태를 `ip link`로 확인한다",
        "서버 앞 방화벽이 ICMP를 막는지 규칙을 확인한다",
      ],
      answer: 0,
      explain: "ping이 성공했으므로 L3까지는 정상입니다. `Connection refused`는 연결 요청이 거절됐다는 뜻이고, 대개 서버에 그 포트를 듣는 프로세스가 없어 커널이 RST로 응답한 경우입니다. 경로나 링크 문제라면 대개 timeout이나 `No route to host`가 납니다. 앱이 다른 포트나 `127.0.0.1`에만 바인드했는지도 `ss -tlnp`로 함께 확인합니다.",
    },
    {
      id: "basics-004",
      topic: "layer-model",
      level: 2,
      type: "ox",
      q: "ping에 응답하지 않는 서버라면 그 서버의 TCP 서비스에도 접속할 수 없다.",
      answer: false,
      explain: "ping은 ICMP를 쓰고, TCP 서비스와는 다른 프로토콜입니다. 방화벽이나 클라우드 보안 그룹은 ICMP만 막고 서비스 포트는 열어 둘 수 있습니다. 서비스 상태는 `nc -zv <주소> <포트>`나 `curl`처럼 실제 포트로 확인합니다.",
    },
    {
      id: "basics-005",
      topic: "layer-model",
      level: 3,
      type: "choice",
      q: "API 호출이 실패해 `curl -v`로 다시 요청했다. 아래 출력을 보고 원인을 찾을 범위로 가장 알맞은 것은?",
      code: `$ curl -v --max-time 3 http://10.0.1.20:8080/api/orders
*   Trying 10.0.1.20:8080...
* Connected to 10.0.1.20 (10.0.1.20) port 8080
> GET /api/orders HTTP/1.1
> Host: 10.0.1.20:8080
...
* Operation timed out after 3004 milliseconds with 0 bytes received`,
      choices: [
        "서버까지 라우팅 경로가 없어 패킷이 닿지 않는다",
        "TCP 연결은 됐고 애플리케이션이 응답하지 않는다",
        "방화벽이 8080번 포트로 오는 SYN을 버린다",
        "서버에 8080번 포트를 듣는 프로세스가 없다",
      ],
      answer: 1,
      explain: "`Connected to`는 TCP 3-way handshake가 끝났다는 뜻이므로 L3와 L4는 정상입니다. 요청을 보낸 뒤 0바이트를 받은 채 시간이 지났으니, 요청을 처리하는 애플리케이션 쪽(스레드 고갈, DB 대기 등)을 봐야 합니다. SYN이 버려지면 `Connected to` 없이 연결 단계에서 timeout이 나고, 듣는 프로세스가 없으면 `Connection refused`가 납니다.",
    },
    {
      id: "basics-006",
      topic: "layer-model",
      level: 2,
      type: "ox",
      q: "QUIC은 UDP 위에서 동작하지만, 손실 감지와 혼잡 제어 같은 전송 계층 기능을 직접 구현한다.",
      answer: true,
      explain: "UDP는 포트로 프로세스를 구분할 뿐 재전송이나 혼잡 제어를 하지 않습니다. QUIC은 이 기능을 자기 프로토콜 안에서 구현하고, 손실 감지와 혼잡 제어는 RFC 9002에 정의되어 있습니다. 실제 프로토콜이 계층 모델에 딱 맞지 않는 대표적인 예입니다.",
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
      explain: "MTU는 이더넷 프레임의 페이로드, 즉 IP 패킷 전체의 최대 크기입니다. 1500에서 IPv4 헤더 20바이트와 TCP 헤더 20바이트를 빼면 1460바이트입니다. 이더넷 헤더 14바이트와 FCS 4바이트는 MTU에 들어가지 않으므로 빼지 않습니다.",
    },
    {
      id: "basics-009",
      topic: "encapsulation",
      level: 2,
      type: "ox",
      q: "라우터는 IP 헤더를 바꾸지 않고 전달하므로, IP 헤더 체크섬은 출발지에서 계산한 값 그대로 목적지에 도착한다.",
      answer: false,
      explain: "라우터는 패킷을 전달할 때마다 TTL을 줄입니다. TTL은 IP 헤더의 필드이므로 헤더 체크섬도 홉마다 다시 계산합니다(RFC 791). NAT가 없다면 출발지와 목적지 IP는 유지되지만, IP 헤더 전체가 그대로인 것은 아닙니다.",
    },
    {
      id: "basics-010",
      topic: "encapsulation",
      level: 3,
      type: "short",
      q: "`tcpdump -e`로 잡은 HTTP 요청 프레임이다. 앞의 `length 140`은 이더넷 프레임 길이, 뒤의 `length 74`는 TCP 데이터 길이다. IPv4 헤더가 20바이트일 때 TCP 헤더는 몇 바이트인가?",
      code: `02:42:ac:11:00:04 > 02:42:4a:0e:ef:b8, ethertype IPv4 (0x0800),
length 140: 172.17.0.4.37060 > 172.66.147.243.80: Flags [P.],
seq 1:75, ack 1, win 512, options [nop,nop,TS val 2982980605
ecr 3186598236], length 74: HTTP: GET / HTTP/1.1`,
      answer: ["32", "32바이트", "32byte", "32bytes", "32b"],
      explain: "140에서 이더넷 헤더 14, IPv4 헤더 20, TCP 데이터 74를 빼면 32바이트입니다. 기본 TCP 헤더 20바이트에 `options [nop,nop,TS ...]`의 12바이트가 더해졌습니다. Linux 기본 설정(`net.ipv4.tcp_timestamps = 1`)에서는 타임스탬프 옵션이 붙어 TCP 헤더가 32바이트인 세그먼트가 흔합니다.",
    },
    {
      id: "basics-011",
      topic: "encapsulation",
      level: 2,
      type: "choice",
      q: "VXLAN 같은 터널은 안쪽 프레임 전체를 바깥 UDP/IP 헤더로 한 번 더 감싼다. 이 패킷이 터널 구간의 라우터를 지날 때, 라우터가 경로를 정하는 기준은?",
      choices: [
        "안쪽 IP 헤더의 목적지 IP",
        "안쪽 이더넷 헤더의 목적지 MAC",
        "바깥 IP 헤더의 목적지 IP",
        "안쪽 TCP 헤더의 목적지 포트",
      ],
      answer: 2,
      explain: "캡슐화된 안쪽 프레임은 바깥 계층에게 해석하지 않는 페이로드입니다. 터널 구간의 라우터는 바깥 IP 헤더만 보고 터널 끝점으로 보내고, 안쪽 헤더는 터널 끝점이 바깥 헤더를 벗긴 뒤에야 쓰입니다. 바깥 헤더가 더해지는 만큼 안쪽 패킷이 쓸 수 있는 크기도 줄어듭니다.",
    },

    // 지연과 대역폭
    {
      id: "basics-012",
      topic: "latency-bandwidth",
      level: 2,
      type: "short",
      q: "대역폭이 10Gbit/s이고 RTT가 40ms인 경로의 BDP(bandwidth-delay product)는 몇 MB인가? (1MB = 10^6바이트)",
      answer: ["50", "50mb", "50메가바이트", "50mbyte", "50mbytes"],
      explain: "BDP = 대역폭 × RTT = 10^10 bit/s × 0.04s = 4 × 10^8 bit이고, 8로 나누면 50 × 10^6바이트입니다. 링크를 꽉 채우려면 ACK를 받기 전에 이만큼을 보내 둘 수 있어야 합니다. 보낼 수 있는 양이 이보다 작으면 처리량은 \"그 양 ÷ RTT\"에서 멈춥니다.",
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
      q: "회선 대역폭이 10Mbit/s인 경로에서 1KB 파일(small)과 2MB 파일(large)을 받은 결과다. 다른 조건은 그대로 두고 회선 대역폭만 10배로 늘리면 어떻게 될 가능성이 가장 높은가?",
      code: `$ F='%{time_connect} %{time_starttransfer} %{time_total}\\n'
$ curl -s -o /dev/null -w "$F" http://10.0.1.20:8000/small
0.106849 0.217184 0.217268
$ curl -s -o /dev/null -w "$F" http://10.0.1.20:8000/large
0.101022 0.206150 2.211685`,
      choices: [
        "두 요청 모두 전체 시간이 약 1/10로 줄어든다",
        "small은 거의 그대로이고 large는 크게 줄어든다",
        "small은 크게 줄고 large는 거의 그대로이다",
        "두 요청 모두 RTT가 정하므로 거의 그대로이다",
      ],
      answer: 1,
      explain: "`time_connect`가 약 0.1초이므로 RTT는 약 100ms입니다. small은 연결에 1 RTT, 요청과 응답에 1 RTT로 끝나 대역폭과 거의 관계가 없습니다. large는 첫 바이트 이후 약 2초 중 대부분이 전송 지연(2MB ÷ 10Mbit/s ≈ 1.6초)이므로, 대역폭이 늘면 크게 줄어듭니다. 다만 첫 바이트까지의 2 RTT는 그대로이고, ACK 전에 보낼 수 있는 양(윈도)이 RTT마다 커지는 동안은 대역폭을 다 쓰지 못하므로 1/10까지 줄지는 않습니다.",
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
      q: "두 리전 사이 회선은 10Gbit/s이고 RTT는 100ms다. 단일 TCP 연결로 복제하는데 처리량이 약 320Mbit/s에서 멈춘다. 송신 측이 ACK를 받기 전에 보낼 수 있는 양이 최대 4MB일 때 가장 알맞은 설명은?",
      choices: [
        "회선이 계약한 10Gbit/s보다 훨씬 느리게 동작하고 있다",
        "패킷이 커서 전송 지연이 RTT보다 길어지고 있다",
        "전파 지연이 길면 회선의 대역폭 자체가 줄어든다",
        "한 RTT에 4MB만 보내므로 4MB ÷ 0.1초가 상한이다",
      ],
      answer: 3,
      explain: "ACK를 받기 전에 보낼 수 있는 양이 한 RTT 동안 보낼 수 있는 양의 상한입니다. 4MB ÷ 0.1초 = 40MB/s = 320Mbit/s로 측정값과 맞습니다. 회선을 채우려면 BDP인 10Gbit/s × 0.1초 = 125MB를 보내 둘 수 있어야 하므로, 송수신 버퍼(윈도)를 키우거나 연결을 여러 개 씁니다.",
    },

    // 네트워크 장비(스위치, 라우터)
    {
      id: "basics-017",
      topic: "network-devices",
      level: 1,
      type: "choice",
      q: "목적지 MAC 주소가 MAC 테이블에 없는 유니캐스트 프레임을 받은 스위치가 하는 일은?",
      choices: [
        "프레임을 버리고 출발지로 ICMP 오류를 보낸다",
        "ARP 요청을 보내 목적지 MAC의 포트를 알아낸다",
        "받은 포트를 뺀 모든 포트로 프레임을 보낸다",
        "기본 게이트웨이가 연결된 포트로만 보낸다",
      ],
      answer: 2,
      explain: "스위치는 모르는 목적지 MAC을 flooding합니다. 상대가 응답하면 그 프레임의 출발지 MAC으로 포트를 배우므로, 다음부터는 그 포트로만 보냅니다. ARP는 호스트가 IP 주소로 MAC을 찾는 동작이고, 스위치가 포트를 찾으려고 하는 일이 아닙니다.",
    },
    {
      id: "basics-018",
      topic: "network-devices",
      level: 2,
      type: "ox",
      q: "L2 스위치는 프레임의 목적지 IP 주소를 보고 내보낼 포트를 고른다.",
      answer: false,
      explain: "L2 스위치는 이더넷 헤더의 목적지 MAC과 MAC 테이블로 포트를 고르고, IP 헤더는 보지 않습니다. 목적지 IP로 경로를 정하는 일은 라우터(L3 장비)가 합니다. 라우팅 기능을 더한 L3 스위치도 있지만, IP로 전달하는 부분은 라우터 기능입니다.",
    },
    {
      id: "basics-019",
      topic: "network-devices",
      level: 3,
      type: "choice",
      q: "이 호스트가 1.1.1.1로 보내는 패킷을 `eth0`에서 캡처했다. 프레임의 목적지 MAC과 목적지 IP로 맞는 것은?",
      code: `$ ip route get 1.1.1.1
1.1.1.1 via 172.17.0.1 dev eth0 src 172.17.0.5 uid 0
$ ip neigh
172.17.0.4 dev eth0 lladdr 02:42:ac:11:00:04 REACHABLE
172.17.0.1 dev eth0 lladdr 02:42:4a:0e:ef:b8 REACHABLE`,
      choices: [
        "MAC `02:42:4a:0e:ef:b8`, IP `1.1.1.1`",
        "MAC `02:42:4a:0e:ef:b8`, IP `172.17.0.1`",
        "MAC `02:42:ac:11:00:04`, IP `1.1.1.1`",
        "MAC `ff:ff:ff:ff:ff:ff`, IP `1.1.1.1`",
      ],
      answer: 0,
      explain: "`via 172.17.0.1`이므로 다음 홉은 게이트웨이입니다. 프레임은 다음 홉에게 보내므로 목적지 MAC은 `ip neigh`에 있는 게이트웨이의 MAC이고, 목적지 IP는 최종 목적지인 1.1.1.1로 유지됩니다. 게이트웨이의 IP는 MAC을 찾는 데만 쓰이고 패킷 헤더에는 들어가지 않습니다.",
    },
    {
      id: "basics-020",
      topic: "network-devices",
      level: 2,
      type: "choice",
      q: "서버 200대가 스위치로만 연결된 하나의 LAN을 라우터로 두 서브넷으로 나눴다. 나누기 전과 비교해 달라지는 것은?",
      choices: [
        "같은 서브넷 안의 서버끼리도 라우터를 거쳐 통신한다",
        "ARP 같은 브로드캐스트가 각 서브넷 안에서만 퍼진다",
        "스위치가 MAC 테이블 없이 모든 프레임을 flooding한다",
        "서브넷 사이를 오가는 패킷은 TTL이 줄지 않는다",
      ],
      answer: 1,
      explain: "라우터는 L2 브로드캐스트를 다른 네트워크로 넘기지 않으므로 브로드캐스트 범위가 서브넷 단위로 나뉩니다. 같은 서브넷 안의 통신은 여전히 스위치만 거치고, 서브넷 사이를 오가는 패킷은 라우터에서 TTL이 줄어듭니다. 호스트가 많은 L2 네트워크를 나누는 주된 이유가 이 브로드캐스트 범위입니다.",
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
      explain: "traceroute는 TTL을 1부터 늘려 보내고, TTL이 0이 되어 패킷을 버린 장비가 보내는 ICMP Time Exceeded로 홉을 찾습니다. L2 스위치는 IP 헤더를 보지 않고 TTL을 줄이지 않으므로 홉으로 나타나지 않습니다. ICMP를 막은 라우터는 생략되지 않고 `*`로 표시됩니다.",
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
      explain: "`net.ipv4.ip_forward`가 0이면 커널은 자기 주소로 오지 않은 패킷을 다른 인터페이스로 넘기지 않습니다. 커널 기본값은 0이고, `sysctl -w net.ipv4.ip_forward=1`로 켭니다. 방화벽의 FORWARD 체인 정책도 전달을 막을 수 있으므로 함께 확인합니다.",
    },
  ],
});
