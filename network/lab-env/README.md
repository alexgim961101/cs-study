# 실습 환경

macOS에는 network namespace, iptables, conntrack이 없습니다. 이 기능을 쓰는 실습은 Ubuntu에서 실행합니다.

## Docker로 실행하기

`network/` 폴더에서 이미지를 빌드합니다. 아래 `docker run` 명령도 같은 폴더에서 실행합니다.

```bash
docker build -t net-lab lab-env
```

기본 실습은 아래 명령으로 실행합니다.

```bash
docker run --rm -it --cap-add NET_ADMIN --cap-add NET_RAW -v "$PWD":/work net-lab
```

- `NET_ADMIN`은 인터페이스, 주소, 라우팅, iptables, nftables, conntrack, veth, 네트워크 sysctl을 바꿀 때 필요합니다.
- `NET_RAW`는 `ping`, `tcpdump`처럼 raw socket을 쓰는 도구에 필요합니다.
- 패킷 캡처 파일(`*.pcap`)은 `.gitignore`가 제외합니다.

## network namespace 실습

`ip netns add`와 `unshare -n`은 namespace를 만들 때 마운트를 하므로 `SYS_ADMIN`이 추가로 필요합니다. namespace 실습에서만 아래 명령으로 실행합니다.

```bash
docker run --rm -it --cap-add NET_ADMIN --cap-add NET_RAW --cap-add SYS_ADMIN -v "$PWD":/work net-lab
```

`SYS_ADMIN`은 권한 범위가 넓습니다. 다른 실습에서는 붙이지 마십시오. 이 설정으로 namespace 두 개를 veth로 연결하고 ping이 통하는 것을 확인했습니다.

## VM이 필요한 실습

Docker Desktop의 컨테이너는 Docker가 관리하는 VM의 커널을 공유합니다. 커널 모듈, eBPF, XDP처럼 커널 자체를 다루는 실습은 Lima, OrbStack, Multipass 같은 도구로 Ubuntu VM을 만들어 실행합니다.
