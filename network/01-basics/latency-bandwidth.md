# 지연과 대역폭

> 지연(latency)은 데이터가 목적지에 닿기까지 걸리는 시간이고, 대역폭(bandwidth)은 링크가 단위 시간에 보낼 수 있는 데이터 양의 상한입니다.

## 핵심

### 지연의 구성

- 전파 지연: 신호가 거리를 가는 시간. 광섬유에서 빛은 초속 약 20만 km라 1000km에 약 5ms
- 전송 지연: 데이터를 링크에 싣는 시간. 크기 ÷ 대역폭
- 큐잉 지연: 라우터나 송신 큐에서 기다리는 시간. 큐가 크면 혼잡 때 크게 늘어남(bufferbloat)
- 처리 지연: 헤더를 검사하고 경로를 정하는 시간

### RTT와 작은 요청

- RTT(round-trip time)는 요청과 응답의 왕복 시간입니다.
- 작은 요청의 응답 시간은 "왕복 횟수 × RTT"에 가깝습니다. TCP 연결에 1 RTT, HTTP 요청과 응답에 1 RTT가 들고, TLS를 쓰면 더 늘어납니다.
- 그래서 작은 API 호출에는 대역폭보다 왕복을 줄이는 커넥션 재사용, 가까운 리전, CDN이 효과적입니다.

### 큰 전송과 BDP

- BDP(bandwidth-delay product)는 대역폭 × RTT입니다. 1Gbit/s, RTT 100ms이면 12.5MB입니다.
- ACK를 받기 전에 보낼 수 있는 양(윈도)이 BDP보다 작으면, 처리량(throughput)은 "윈도 ÷ RTT"에서 멈춥니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04(`net-lab` Docker 이미지). `lo`에 `tc netem`으로 지연과 대역폭 제한을 걸고 1KB, 2MB 파일을 받았습니다. 양방향이 50ms씩 늦어져 RTT는 약 100ms입니다.

```bash
$ tc qdisc add dev lo root netem delay 50ms rate 10mbit
$ F='%{time_connect} %{time_starttransfer} %{time_total}\n'
$ curl -s -o /dev/null -w "$F" http://127.0.0.1:8000/small
0.106849 0.217184 0.217268
$ curl -s -o /dev/null -w "$F" http://127.0.0.1:8000/large
0.101022 0.206150 2.211685
```

| 조건별 `time_total` | 1KB | 2MB |
|---|---|---|
| 지연 50ms, 10Mbit/s | 0.22초 | 2.21초 |
| 지연 없음, 10Mbit/s | 0.007초 | 1.67초 |
| 지연 50ms, 제한 없음 | 0.23초 | 0.77초 |

- 연결까지 1 RTT, 첫 바이트까지 2 RTT가 걸립니다.
- 1KB는 대역폭과 관계없이 RTT를 따릅니다.
- 2MB는 전송 지연(16Mbit ÷ 10Mbit/s = 1.6초)이 대부분입니다. 제한이 없어도 0.77초인 것은 윈도가 작게 시작해 RTT마다 커지기 때문입니다. 이 실습에서 처리량을 제한한 것은 64KB에서 시작한 수신 윈도였습니다.

## 관련 주제

- [혼잡 제어(Reno, CUBIC, BBR)](../04-transport/congestion-control.md)
- [지연 분석](../12-troubleshooting/latency-analysis.md)

## 출처

- [Computer Networks: A Systems Approach, 1.5 Performance](https://book.systemsapproach.org/foundation/performance.html)
- [High Performance Browser Networking, Primer on Latency and Bandwidth](https://hpbn.co/primer-on-latency-and-bandwidth/)
- [tc-netem(8)](https://man7.org/linux/man-pages/man8/tc-netem.8.html)
