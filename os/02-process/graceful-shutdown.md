# graceful shutdown

[시그널 핸들러](signal-handler.md)의 `term.out`은 SIGTERM을 받으면 `bye`를 출력하고 정리한 뒤 끝났지만, SIGKILL을 받으면 정리하지 못했습니다. 서버에 새 버전을 배포할 때는 실행 중인 서비스를 멈춰야 합니다. 서비스를 멈추는 도구는 SIGTERM과 SIGKILL을 어떤 순서로 보낼까요?

> graceful shutdown은 서비스가 종료 요청을 받으면 새 요청을 받지 않고, 처리 중인 요청을 마친 뒤 스스로 끝나는 종료 방식입니다. 서비스를 멈추는 도구는 먼저 SIGTERM을 보내고, 정한 시간이 지나도 끝나지 않으면 SIGKILL을 보냅니다.

## 핵심

### 먼저 SIGTERM, 시간이 지나면 SIGKILL을 보냅니다

서비스를 멈추는 도구는 SIGTERM으로 정리할 기회를 주고, 정한 시간 안에 끝나지 않으면 막을 수 없는 SIGKILL로 끝냅니다. 기다리는 시간은 도구마다 아래 설정으로 정합니다. Kubernetes는 여러 서버에서 컨테이너를 실행하고 관리하는 시스템이고, Pod는 함께 실행하는 컨테이너 묶음입니다.

| 도구 | 기다리는 시간 설정 |
|---|---|
| `docker stop` | `-t` 옵션 |
| Kubernetes | Pod의 `terminationGracePeriodSeconds` |
| systemd | 서비스의 `TimeoutStopSec` |

### 서버는 SIGTERM 핸들러에서 정리합니다

SIGTERM을 받은 서버는 아래 순서로 끝냅니다.

1. 새 요청 받기를 멈춥니다.
2. 처리 중인 요청을 마칩니다.
3. 버퍼의 데이터를 내보내고, 임시 파일을 지우고, 데이터베이스 연결을 닫습니다.
4. 종료 코드 0으로 끝납니다.

정리에 걸리는 시간이 도구에 설정한 시간보다 길면, 서버는 정리 도중에 SIGKILL을 받고 요청이 끊깁니다. 그래서 두 시간을 함께 맞춥니다.

### 컨테이너의 PID 1에는 핸들러가 없으면 SIGTERM이 전달되지 않습니다

**컨테이너의 첫 프로세스(PID 1)에는 다른 프로세스가 보낸 시그널 가운데 핸들러를 등록한 것만 전달됩니다.** 커널이 PID 1을 함부로 끝내지 않도록 보호하기 때문이고, 컨테이너 밖에서 보낸 SIGKILL과 SIGSTOP만 예외입니다. 그래서 SIGTERM 핸들러가 없는 프로그램을 PID 1로 실행하면, `docker stop`은 정한 시간을 다 기다린 뒤 SIGKILL을 보냅니다.

셸 스크립트로 컨테이너를 시작할 때도 비슷한 문제가 생깁니다. 셸이 PID 1이 되고 앱은 셸의 자식이 되는데, `docker stop`은 SIGTERM을 PID 1인 셸에만 보내기 때문입니다. 이때는 [프로그램 실행 과정](../01-overview/program-execution.md)에서 본 것처럼 스크립트의 마지막 줄을 `exec 앱`으로 써서, 앱이 셸의 PID 1을 이어받게 합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

macOS 터미널에서 `tick.out`과 `term.out`이 있는 폴더로 이동해, 각각을 컨테이너의 PID 1로 실행하고 `docker stop -t 3`으로 멈춥니다. `-v "$PWD:/b"`는 지금 폴더를 컨테이너의 `/b`로 연결하고, `date +%T`는 현재 시각을 출력합니다. `docker inspect`로 종료 코드를 봅니다.

```bash
for p in tick term; do
  docker run -d --name $p \
    -v "$PWD:/b" os-lab /b/$p.out \
    > /dev/null
  sleep 1
  date +%T
  docker stop -t 3 $p > /dev/null
  date +%T
  docker inspect -f \
    '{{.State.ExitCode}}' $p
done
docker rm tick term > /dev/null
```

```text
23:35:34
23:35:37
137
23:35:38
23:35:38
0
```

| 프로그램 | 결과 |
|---|---|
| `tick.out` | SIGTERM이 전달되지 않아 3초를 다 기다린 뒤 SIGKILL로 끝남(137) |
| `term.out` | 핸들러가 SIGTERM을 받아 바로 정리하고 끝남(0) |

이번에는 `term.out`을 bash의 자식으로 실행할 때와 `exec`로 실행할 때를 비교합니다. `; true`는 bash가 `term.out`을 `exec`하지 않고 자식으로 실행하게 하려고 붙였습니다. `docker logs`는 컨테이너의 출력이고, `tail -1`로 마지막 줄만 봅니다.

```bash
for c in '/b/term.out; true' \
  'exec /b/term.out'; do
  docker run -d --name gs \
    -v "$PWD:/b" os-lab bash -c "$c" \
    > /dev/null
  sleep 1
  docker exec gs ps -o pid,ppid,comm
  docker stop -t 3 gs > /dev/null
  docker inspect -f \
    '{{.State.ExitCode}}' gs
  docker logs gs | tail -1
  docker rm gs > /dev/null
done
```

```text
    PID    PPID COMMAND
      1       0 bash
      7       1 term.out
      8       0 ps
137
tick 5
    PID    PPID COMMAND
      1       0 term.out
      6       0 ps
0
bye
```

bash가 PID 1일 때 `term.out`은 SIGTERM을 받지 못하고 `tick 5`까지 출력했습니다. 3초 뒤 PID 1인 bash가 SIGKILL로 끝나면 커널은 컨테이너의 나머지 프로세스에도 SIGKILL을 보내므로, `term.out`도 `bye` 없이 끝났습니다. 137은 bash의 종료 코드입니다. PPID 0은 부모가 컨테이너 밖에 있다는 뜻입니다. `exec`로 실행하면 `term.out`이 PID 1이 되어 SIGTERM을 받고 정리했습니다.

## 다음 이야기

`docker inspect`는 컨테이너의 첫 프로세스가 남긴 종료 코드 137과 0을 보여 줬고, 터미널의 bash도 tick의 종료 코드 130을 알았습니다. 끝난 프로세스의 결과는 누가 받아 두고, 부모는 그 결과를 어떻게 받을까요? [프로세스 종료와 wait](exit-wait.md)에서 이어집니다.

## 관련 주제

- [컨테이너의 PID 1](../14-container/container-pid1.md)
- [systemd](../13-boot-service/systemd.md)

## 출처

- [docker container stop](https://docs.docker.com/reference/cli/docker/container/stop/)
- [Kubernetes: Pod termination](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/#pod-termination)
- [systemd.service(5) (TimeoutStopSec=)](https://man7.org/linux/man-pages/man5/systemd.service.5.html)
- [systemd.kill(5)](https://man7.org/linux/man-pages/man5/systemd.kill.5.html)
- [pid_namespaces(7)](https://man7.org/linux/man-pages/man7/pid_namespaces.7.html)
