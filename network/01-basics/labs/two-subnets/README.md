# 01장 실습 네트워크

01장 노트의 "Linux에서 확인하기"는 모두 이 구성에서 실행했습니다.

실행 환경: Ubuntu 24.04 (`net-lab` Docker 이미지, aarch64), Docker 27

| 컨테이너 | 주소 | 역할 |
|---|---|---|
| `csnet01-client` | 10.1.1.10 | curl로 요청을 보내는 컴퓨터 |
| `csnet01-router` | 10.1.1.254, 10.1.2.254 | 두 네트워크를 잇는 라우터. `net.ipv4.ip_forward=1`로 실행 |
| `csnet01-web` | 10.1.2.10 | 8000번 포트에서 `python3 -m http.server`를 실행하는 웹 서버. `small`(1000바이트), `large`(2000000바이트) 파일을 둠 |

네트워크는 두 개입니다. `csnet01-a`(10.1.1.0/24)에는 client와 router가, `csnet01-b`(10.1.2.0/24)에는 router와 web이 연결됩니다. Docker는 네트워크마다 Linux bridge를 하나씩 만들고, 이 bridge가 스위치 역할을 합니다.

## 실행

`net-lab` 이미지를 먼저 빌드합니다([lab-env](../../../lab-env/README.md)). `network/` 폴더에서 실행합니다.

```bash
bash 01-basics/labs/two-subnets/setup.sh
docker exec -it csnet01-client bash
```

router나 web에서 실행하는 명령은 `docker exec -it csnet01-router bash`, `docker exec -it csnet01-web bash`로 들어가서 실행합니다.

## 정리

```bash
bash 01-basics/labs/two-subnets/cleanup.sh
```

## 주의

- 세 컨테이너에 `NET_ADMIN`, `NET_RAW` 권한을 줍니다. 경로, 이웃 표, tc, iptables를 바꾸고 tcpdump로 캡처하는 데 필요합니다.
- netem 조건을 `tc qdisc change`로 바꾸면, 새 명령에 rate를 쓰지 않아도 이전 rate 제한이 남았습니다. 조건을 바꿀 때는 `tc qdisc del`로 지운 뒤 `tc qdisc add`로 다시 겁니다.
