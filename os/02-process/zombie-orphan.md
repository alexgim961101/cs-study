# 좀비 프로세스와 고아 프로세스

커널은 부모가 `wait()`로 결과를 받아 갈 때까지 끝난 자식의 PID와 종료 코드를 남겨 둡니다. 부모가 `wait()`를 부르지 않으면 이 기록은 언제 사라질까요? 부모가 자식보다 먼저 끝나면 자식의 결과는 누가 받을까요?

> 좀비 프로세스는 종료했지만 부모가 아직 결과를 받아 가지 않은 프로세스이고, 고아 프로세스는 부모가 먼저 종료한 프로세스입니다. 고아 프로세스는 PID 1이 새 부모가 되어 결과를 받아 갑니다.

## 핵심

### 좀비는 결과만 남은 프로세스입니다

좀비는 주소 공간과 fd를 이미 반납했고 CPU도 쓰지 않습니다. PID와 끝난 이유를 담은 `task_struct`만 남고, `ps`에서는 상태 `Z`로 보입니다. 이미 끝난 프로세스라서 `kill -9`를 보내도 사라지지 않고, 부모가 `wait()`로 결과를 받아 가야 사라지고, 이것을 거둔다고 합니다.

부모가 계속 거두지 않으면 좀비가 쌓입니다. 좀비도 PID를 하나씩 차지하므로, PID 한도(`/proc/sys/kernel/pid_max`)에 닿으면 `fork()`가 실패해 새 프로세스를 만들 수 없습니다. 해결하려면 부모가 자식을 거두도록 고칩니다. 보통 SIGCHLD 핸들러에서 끝난 자식을 모두 거둡니다.

### 고아는 PID 1이 거둡니다

부모가 먼저 끝나면 커널은 자식의 부모를 PID 1로 바꿉니다. 이것을 입양이라고 합니다. systemd 같은 PID 1은 입양한 자식이 끝날 때마다 거두므로, 고아는 끝난 뒤 좀비로 남지 않습니다. 이미 좀비인 자식도 부모가 끝나면 PID 1에 입양되어 곧 정리됩니다. 세 경우를 따라가 봅니다.

[인터랙티브: 자식이 끝난 뒤](../../docs/sim/os/zombie.html)

### 실무에서 보이는 곳

컨테이너 안의 고아는 컨테이너의 PID 1이 입양합니다. PID 1이 자식을 거두지 않는 일반 서버라면 고아가 끝날 때마다 좀비가 쌓입니다. `docker run --init`은 좀비를 거두고 시그널을 앱에 전달하는 작은 init 프로그램을 PID 1로 넣습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`zombie.c`의 자식은 바로 `exit(0)`으로 끝나고, 부모는 `wait()`를 부르지 않고 30초 동안 잡니다. 아래는 `main()`의 본문입니다.

```c
if (fork() == 0)
    exit(0);
sleep(30);
return 0;
```

`pgrep -P`는 지정한 PID를 부모로 둔 프로세스를 찾습니다.

```bash
./zombie.out & P=$!
sleep 1
ps -o pid,ppid,stat,comm
C=$(pgrep -P $P)
kill -9 $C
ps -o pid,ppid,stat,comm -p $C
```

```text
    PID    PPID STAT COMMAND
      1       0 Ss   bash
      7       1 S    zombie.out
      9       7 Z    zombie.out
     10       1 R    ps
    PID    PPID STAT COMMAND
      9       7 Z    zombie.out
```

자식은 `Z` 상태로 남았고, `kill -9`를 보내도 그대로입니다. `ps -o args`로 보면 이 줄은 이미 끝났다는 뜻의 `[zombie.out] <defunct>`로 나옵니다.

이제 부모를 끝냅니다.

```bash
kill $P
sleep 1
ps -o pid,ppid,stat,comm
```

```text
    PID    PPID STAT COMMAND
      1       0 Ss   bash
     15       1 R    ps
```

좀비는 PID 1에 입양되었고, PID 1인 bash가 거둬서 사라졌습니다.

마지막으로 macOS 터미널에서, 자식을 거두지 않는 `sleep`을 컨테이너의 PID 1로 실행합니다. `docker exec`로 실행한 bash는 `sleep 1`을 백그라운드로 띄우고 바로 끝나므로, `sleep 1`은 고아가 됩니다.

```bash
docker run -d --name zz os-lab \
  sleep 1000 > /dev/null
docker exec zz \
  bash -c 'sleep 1 & exit'
sleep 2
docker exec zz \
  ps -o pid,ppid,stat,comm
docker rm -f zz > /dev/null
```

```text
    PID    PPID STAT COMMAND
      1       0 Ss   sleep
     13       1 Z    sleep
     14       0 Rs   ps
```

입양된 `sleep 1`(PID 13)은 끝난 뒤 좀비로 남았습니다. PID 1인 `sleep 1000`이 자식을 거두지 않기 때문입니다. PPID 0은 부모가 컨테이너 밖에 있다는 뜻입니다. 첫 줄을 `docker run -d --init --name zz os-lab \`로 바꿔 실행하면, PID 1이 `docker-init`이 되고 좀비가 남지 않습니다.

```text
    PID    PPID STAT COMMAND
      1       0 Ss   docker-init
      7       1 S    sleep
     15       0 Rs   ps
```

## 다음 이야기

이제 처음 질문에 답할 수 있습니다.

1. bash가 `fork()`로 자식을 만들고, 자식이 `execve()`로 tick을 실행합니다. 커널은 tick의 `task_struct`와 주소 공간을 둡니다.
2. tick은 대부분 대기 상태로 있다가, 1초마다 준비 상태가 되어 CPU 차례를 받습니다.
3. tick의 출력은 1번 칸을 거쳐 터미널이나 파이프로 갑니다.
4. Ctrl+C를 누르면 커널이 SIGINT를 보내 tick을 끝냅니다. bash가 `wait()`로 결과를 받아 가면 커널은 tick의 `task_struct`를 지웁니다.

프로세스끼리는 메모리가 따로라서 주고받을 때마다 커널을 거쳐야 했습니다. 다음 장 [스레드](../03-thread/README.md)는 한 프로세스 안에서 메모리를 함께 쓰며 여러 일을 동시에 하는 방법을 다룹니다.

## 관련 주제

- [컨테이너의 PID 1](../14-container/container-pid1.md)

## 출처

- [wait(2)](https://man7.org/linux/man-pages/man2/wait.2.html)
- [fork(2) (EAGAIN)](https://man7.org/linux/man-pages/man2/fork.2.html)
- [prctl(2) (PR_SET_CHILD_SUBREAPER)](https://man7.org/linux/man-pages/man2/prctl.2.html)
- [docker container run --init](https://docs.docker.com/reference/cli/docker/container/run/#init)
- [OSTEP 5장 Interlude: Process API](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf)
