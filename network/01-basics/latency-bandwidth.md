# 지연과 대역폭

앞 노트까지 client의 요청이 스위치와 router를 지나 web에 닿는 길을 따라갔습니다. 응답도 같은 길을 거꾸로 돌아옵니다. 이 길을 오가는 데는 시간이 걸립니다. 응답이 느릴 때 회선을 더 빠른 것으로 바꾸면 해결될까요?

> 지연(latency)은 데이터가 목적지에 닿기까지 걸리는 시간이고, 대역폭(bandwidth)은 링크가 1초에 보낼 수 있는 데이터 양의 상한입니다.

## 핵심

### 지연은 네 가지로 나뉩니다

데이터 한 덩어리가 다음 장비에 닿기까지 걸리는 시간은 아래 네 가지의 합입니다. "회선이 빠르다"는 말은 보통 대역폭이 크다는 뜻이고, 대역폭으로 줄어드는 것은 이 가운데 전송 지연뿐입니다.

| 지연 | 뜻 |
|---|---|
| 전파 지연 | 신호가 거리를 가는 시간. 광섬유에서 빛은 초속 약 20만 km라 1000km에 약 5ms |
| 전송 지연 | 데이터를 링크에 싣는 시간. 크기 ÷ 대역폭 |
| 큐잉 지연 | 라우터나 보내는 쪽에서 내보낼 차례를 기다리는 줄(큐)에서 기다리는 시간 |
| 처리 지연 | 장비가 헤더를 검사하고 경로를 정하는 시간 |

큐가 크면 혼잡할 때 패킷을 버리는 대신 큐에 쌓아 둡니다. 패킷은 결국 도착하지만 기다린 만큼 늦습니다. 손실은 없는데 지연이 크게 느는 이 현상을 bufferbloat라고 합니다.

### 작은 요청은 왕복 횟수가 시간을 정합니다

RTT(round-trip time)는 데이터를 보내고 그 응답을 받기까지의 왕복 시간입니다. curl 요청은 TCP 연결을 맺는 데 1 RTT, HTTP 요청을 보내고 응답의 첫 바이트를 받는 데 1 RTT를 씁니다. 암호화를 위한 TLS를 쓰면 왕복이 더 늘어납니다.

작은 응답은 전송 지연이 거의 없으므로 응답 시간은 "왕복 횟수 × RTT"에 가깝습니다. 그래서 작은 API 호출에는 대역폭을 늘리기보다 왕복 횟수나 RTT를 줄이는 방법이 효과가 큽니다. 맺은 연결을 다시 쓰는 커넥션 재사용은 왕복 횟수를 줄입니다. 사용자와 가까운 데이터센터(리전)나 사용자 가까이에 사본을 두는 CDN은 거리를 줄여 RTT를 줄입니다.

### 큰 전송은 대역폭과 윈도가 시간을 정합니다

큰 파일은 전송 지연(크기 ÷ 대역폭)이 커서 대역폭의 영향을 크게 받습니다. 그런데 대역폭이 넉넉해도 RTT가 길면 다 쓰지 못할 수 있습니다. TCP는 받는 쪽의 확인 응답(ACK)을 받기 전에 정해진 양까지만 보냅니다. 이 양을 윈도(window)라고 합니다. 한 RTT 동안 윈도만큼만 보낼 수 있으므로, 실제로 1초에 전달하는 양인 처리량(throughput)은 "윈도 ÷ RTT"를 넘지 못합니다.

링크를 꽉 채우려면 윈도가 BDP(bandwidth-delay product, 대역폭 × RTT) 이상이어야 합니다. 1Gbit/s, RTT 100ms이면 BDP는 0.1Gbit이고, 8비트가 1바이트이므로 8로 나누면 12.5MB입니다. 또 TCP는 연결 초기에 한 번에 보내는 양을 작게 시작해 ACK를 받을 때마다 늘립니다. 그래서 RTT가 길수록 처음 몇 RTT 동안은 대역폭을 다 쓰지 못합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64), router와 client 컨테이너

router의 두 인터페이스에 `tc`로 지연 50ms와 10Mbit/s 제한을 겁니다. 요청과 응답이 각각 50ms씩 늦어지므로 RTT는 약 100ms입니다.

| 명령 | 뜻 |
|---|---|
| `tc` | Linux가 패킷을 내보내는 방식을 바꾸는 명령 |
| `netem` | 지연과 대역폭 제한을 흉내 내는 `tc`의 기능 |
| `for d in eth0 eth1; do ... done` | 변수 `d`에 eth0, eth1을 차례로 넣어 사이의 명령을 반복. `$d`는 그 값 |
| `tc qdisc add dev $d root netem` | 인터페이스 `$d`의 내보내기 규칙(qdisc) 맨 위(`root`)에 netem을 붙임 |
| `delay 50ms rate 10mbit` | 50ms 늦추고 10Mbit/s로 제한 |
| `tc qdisc del dev $d root` | 붙인 규칙을 지움 |

```bash
# router에서
for d in eth0 eth1; do
  tc qdisc add dev $d root netem \
    delay 50ms rate 10mbit
done
```

client에서는 1KB(small)와 2MB(large) 파일을 받으며 걸린 시간(초)을 출력합니다.

| 명령 | 뜻 |
|---|---|
| `F="$F ..."` | 변수 `F`의 값 뒤에 글자를 이어 붙임 |
| `curl -w "$F"` | 요청이 끝나면 `$F`의 형식대로 값을 출력 |
| `%{time_connect}` | TCP 연결까지 걸린 시간 |
| `%{time_starttransfer}` | 응답의 첫 바이트까지 걸린 시간 |
| `%{time_total}` | 끝까지 걸린 시간 |

```bash
# client에서
F='%{time_connect}'
F="$F %{time_starttransfer}"
F="$F %{time_total}\n"
for f in small large; do
  curl -s -o /dev/null -w "$F" \
    http://10.1.2.10:8000/$f
done
```

```text
0.111449 0.225385 0.226690
0.109802 0.231700 2.155329
```

조건을 바꿀 때는 [실습 준비](labs/two-subnets/README.md)의 주의대로 규칙을 지우고 다시 건 뒤 client 명령을 다시 실행합니다.

```bash
# router에서: 대역폭만 제한
for d in eth0 eth1; do
  tc qdisc del dev $d root
  tc qdisc add dev $d root netem \
    rate 10mbit
done
# router에서: 지연만 줌
for d in eth0 eth1; do
  tc qdisc del dev $d root
  tc qdisc add dev $d root netem \
    delay 50ms
done
```

| 조건 | 1KB | 2MB |
|---|---|---|
| 지연 50ms, 10Mbit/s | 0.23초 | 2.16초 |
| 지연 없음, 10Mbit/s | 0.005초 | 1.68초 |
| 지연 50ms, 제한 없음 | 0.23초 | 1.03초 |

- 연결까지 1 RTT(약 0.1초), 첫 바이트까지 2 RTT(약 0.2초)가 걸립니다.
- 1KB는 대역폭과 관계없이 RTT를 따릅니다.
- 2MB는 16Mbit(2MB × 8)이라 전송 지연 16Mbit ÷ 10Mbit/s = 1.6초가 대부분입니다. 제한이 없어도 1.03초가 걸리는 것은 TCP가 보내는 양을 작게 시작해 RTT마다 늘리기 때문입니다.

실습을 마치면 규칙을 지웁니다. 남기면 다음 노트의 ping에 약 100ms가 더해집니다.

```bash
# router에서
for d in eth0 eth1; do
  tc qdisc del dev $d root
done
```

## 다음 이야기

지금까지 client의 요청이 계층을 내려가 헤더를 얻고, 장비를 지나 web에 닿고, 그 사이에 시간이 쌓이는 과정을 봤습니다. 그런데 응답이 아예 오지 않으면 어디부터 봐야 할까요? [계층으로 장애 범위 좁히기](layer-troubleshooting.md)에서 이어집니다.

## 관련 주제

- [흐름 제어](../04-transport/flow-control.md)
- [혼잡 제어(Reno, CUBIC, BBR)](../04-transport/congestion-control.md)
- [지연 분석](../12-troubleshooting/latency-analysis.md)

## 출처

- [Computer Networks: A Systems Approach, 1.5 Performance](https://book.systemsapproach.org/foundation/performance.html)
- [High Performance Browser Networking, Primer on Latency and Bandwidth](https://hpbn.co/primer-on-latency-and-bandwidth/)
- [RFC 5681: TCP Congestion Control](https://www.rfc-editor.org/rfc/rfc5681)
- [tc-netem(8)](https://man7.org/linux/man-pages/man8/tc-netem.8.html)
