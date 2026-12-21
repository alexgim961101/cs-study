# IPC

파이프는 부모가 미리 만들어 자식에게 물려줘야 쓸 수 있고, 데이터는 한 방향으로만 흐릅니다. 그런데 서버에서는 따로 실행한 nginx와 PHP-FPM(PHP 코드를 실행하는 서버 프로그램)이 요청과 응답을 주고받습니다. 부모와 자식 사이가 아닌 프로세스끼리, 양방향으로 주고받으려면 어떻게 할까요?

> IPC(inter-process communication, 프로세스 간 통신)는 메모리가 따로인 프로세스끼리 데이터를 주고받는 방법입니다. 커널은 파이프, 소켓, 공유 메모리 같은 여러 방법을 제공합니다.

## 핵심

### 상대를 찾는 방법과 방향이 다릅니다

[커널 구조와 커널 모듈](../01-overview/kernel-structure.md)에서 프로세스는 서로의 메모리를 볼 수 없어서 커널을 거쳐 주고받는다고 했습니다. Linux의 주요 IPC는 상대를 찾는 방법과 데이터가 흐르는 방향이 다릅니다.

| 방식 | 특징 | 쓰는 곳 |
|---|---|---|
| 파이프 | 부모가 만들어 자식에게 물려줌. 한 방향 | 셸 파이프라인 |
| FIFO | 파일 경로로 찾는 파이프. 한 방향 | 관계없는 프로세스 사이의 간단한 전달 |
| Unix 도메인 소켓 | 파일 경로로 찾음. 양방향. 같은 컴퓨터 안에서만 씀 | nginx와 PHP-FPM, Docker CLI와 dockerd |
| 메시지 큐 | 보낸 단위(메시지)를 지켜 넣고 꺼냄 | 작업을 메시지로 나눠 넘길 때 |
| 공유 메모리 | 같은 물리 메모리를 두 주소 공간에 연결 | PostgreSQL의 공유 버퍼 |
| 시그널 | 번호 하나만 전달 | 종료 요청 |

[운영체제의 역할](../01-overview/os-role.md)에서 소켓은 다른 컴퓨터와 데이터를 주고받는 대상이라고 했지만, 같은 컴퓨터의 프로세스끼리도 소켓을 씁니다. 파이프와, 연결해서 쓰는 스트림 소켓은 바이트를 이어진 흐름으로 전달합니다. 그래서 두 번 나눠 보낸 데이터를 받는 쪽이 한 번에 읽을 수도 있습니다. 메시지 큐는 보낸 단위 그대로 꺼냅니다.

### 커널을 거쳐 복사하거나, 메모리를 함께 씁니다

파이프, 소켓, 메시지 큐는 보내는 프로세스가 `write()` 같은 시스템 콜로 데이터를 커널에 복사하고, 받는 프로세스가 `read()` 같은 시스템 콜로 커널에서 복사해 갑니다. 커널이 순서를 지키고 기다림을 처리해 주는 대신, 데이터를 두 번 복사하고 시스템 콜을 부릅니다.

공유 메모리는 같은 물리 메모리를 두 프로세스의 주소 공간에 연결합니다. 연결한 뒤에는 시스템 콜 없이 일반 변수처럼 읽고 쓰므로 가장 빠릅니다. 대신 두 프로세스가 같은 곳을 동시에 고치지 않도록 순서를 직접 맞춰야 합니다. 이 방법은 [동기화](../05-synchronization/README.md) 장에서 다룹니다.

### 실무에서 보이는 곳

같은 서버의 프로세스끼리는 네트워크 통신 방식인 TCP로 자기 컴퓨터를 가리키는 주소 `127.0.0.1`에 접속하는 대신 Unix 도메인 소켓을 쓰기도 합니다. 같은 컴퓨터 안에서만 오가므로 네트워크 처리를 하지 않고, 소켓 파일의 권한으로 접속할 수 있는 사용자를 정할 수 있습니다. Docker CLI는 `/var/run/docker.sock` 소켓으로 dockerd에 요청을 보내므로, 이 파일에 쓰기 권한이 있으면 Docker를 다룰 수 있습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`mkfifo`는 FIFO를 만듭니다. `ls -l`의 첫 글자는 파일 종류이고, `cut -c1-10`은 앞 10글자만 남깁니다. tick은 출력을 FIFO에 쓰고, 따로 실행한 head는 같은 경로에서 읽습니다. `<`는 파일을 0번 칸에 연결합니다.

```bash
mkfifo /tmp/ticks
ls -l /tmp/ticks | cut -c1-10
./tick.out > /tmp/ticks &
head -2 < /tmp/ticks
wait $!; echo "tick exit=$?"
```

```text
prw-r--r--
tick 1
tick 2
tick exit=141
```

파일 종류 `p`가 FIFO입니다. bash가 파이프를 만들어 물려주지 않았는데도, tick과 head는 경로로 서로를 찾았습니다. head가 두 줄을 읽고 끝나자 tick은 파이프와 같이 SIGPIPE로 끝났습니다(141).

이번에는 Python으로 Unix 도메인 소켓 `/tmp/app.sock`을 만들고 연결을 기다리게 합니다. `ss -xl`은 연결을 기다리는 Unix 도메인 소켓 목록이고, `awk`로 종류, 상태, 경로 열만 출력합니다.

```bash
python3 -c '
import socket, time
s = socket.socket(socket.AF_UNIX)
s.bind("/tmp/app.sock")
s.listen()
time.sleep(5)' &
sleep 1
ls -l /tmp/app.sock | cut -c1-10
ss -xl | awk '{print $1, $2, $5}'
```

```text
srwxr-xr-x
Netid State Local
u_str LISTEN /tmp/app.sock
```

파일 종류 `s`가 소켓입니다. 다른 프로세스는 이 경로로 접속합니다.

## 다음 이야기

IPC 가운데 가장 짧은 것은 번호 하나만 전달하는 시그널입니다. 터미널에서 Ctrl+C를 누르면 tick이 끝나는 것도 시그널 때문입니다. 키를 누른 일이 어떻게 tick을 끝낼까요? [시그널](signal.md)에서 이어집니다.

## 관련 주제

- [select, poll, epoll](../12-io-model/io-multiplexing.md)

## 출처

- [fifo(7)](https://man7.org/linux/man-pages/man7/fifo.7.html)
- [unix(7)](https://man7.org/linux/man-pages/man7/unix.7.html)
- [mq_overview(7)](https://man7.org/linux/man-pages/man7/mq_overview.7.html)
- [shm_overview(7)](https://man7.org/linux/man-pages/man7/shm_overview.7.html)
- [Docker: Protect the Docker daemon socket](https://docs.docker.com/engine/security/protect-access/)
- [PostgreSQL: Resource Consumption (shared_buffers)](https://www.postgresql.org/docs/current/runtime-config-resource.html)
