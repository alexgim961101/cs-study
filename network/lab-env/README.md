# 실습 환경

macOS에는 network namespace, iptables, conntrack이 없습니다. 이 기능을 쓰는 실습은 Ubuntu에서 실행합니다.

## Docker로 실행하기

repo 루트에서 아래 명령을 실행합니다.

```bash
docker build -t net-lab lab-env
docker run --rm -it --cap-add NET_ADMIN --cap-add NET_RAW -v "$PWD":/work net-lab
```

- `NET_ADMIN`은 인터페이스, 라우팅, iptables, network namespace를 바꿀 때 필요합니다.
- `NET_RAW`는 `ping`, `tcpdump`처럼 raw socket을 쓰는 도구에 필요합니다.
- 패킷 캡처 파일(`*.pcap`)은 `.gitignore`가 제외합니다.

## VM이 필요한 실습

Docker Desktop의 컨테이너는 Docker가 관리하는 VM의 커널을 공유합니다. 여러 namespace를 연결하는 실습이나 커널 파라미터를 바꾸는 실습은 Lima, OrbStack, Multipass 같은 도구로 Ubuntu VM을 만들어 실행합니다.
