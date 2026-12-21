# 프로세스 종료와 wait

Ctrl+C로 끝난 tick의 종료 코드는 130이었고, `docker stop`으로 멈춘 컨테이너의 종료 코드는 137과 0이었습니다. 그런데 tick은 bash와 메모리가 따로인 다른 프로세스입니다. tick이 끝나면 부모 bash는 그 사실과 종료 코드를 어떻게 알까요?

> 프로세스가 끝나면 커널은 끝난 이유(종료 코드나 시그널 번호)를 남겨 두고, 부모는 `wait()` 계열 시스템 콜로 자식이 끝나기를 기다렸다가 그 결과를 받습니다.

## 핵심

### 끝난 프로세스는 결과만 남깁니다

프로세스는 `main()`에서 돌아오거나 `exit()`를 부르면 끝납니다. 이때 넘기는 값이 종료 코드이고, 0은 성공, 그 밖의 값은 실패를 뜻하는 것이 관례입니다. [시그널](signal.md)의 기본 동작으로 끝날 수도 있습니다.

프로세스가 끝나면 커널은 그 프로세스의 주소 공간을 되찾고 fd를 모두 닫습니다. 하지만 `task_struct`는 바로 지우지 않고 PID와 끝난 이유를 남겨 둡니다. 그리고 부모에게 SIGCHLD 시그널을 보내 자식이 끝났다고 알립니다. SIGCHLD의 기본 동작은 무시이므로, 부모가 따로 정하지 않으면 이 알림 때문에 부모에게 일어나는 일은 없습니다.

### 부모는 wait()로 결과를 받습니다

부모는 `wait()`나 `waitpid()`로 자식의 결과를 받습니다. 자식이 아직 실행 중이면 부모는 대기 상태가 되었다가, 자식이 끝나면 결과를 받아 돌아옵니다. 부모가 결과를 받아 가야 커널은 자식의 `task_struct`를 지우고, 그 PID를 다른 프로세스에 다시 줄 수 있습니다.

결과에는 스스로 끝났는지 시그널로 끝났는지가 함께 들어 있습니다. bash는 이것을 `$?` 하나로 보여 줍니다.

| 끝난 방법 | 부모가 받는 결과 | bash의 `$?` |
|---|---|---|
| `return 0` | 종료 코드 0 | 0 |
| `exit(3)` | 종료 코드 3 | 3 |
| Ctrl+C | 시그널 2로 끝남 | 130 |
| `kill -9` | 시그널 9로 끝남 | 137 |

종료 코드는 0부터 255까지만 전달됩니다. `exit()`에 넘긴 값 가운데 아래 8비트만 남으므로, 부모는 256으로 나눈 나머지를 받습니다.

### 실무에서 보이는 곳

셸 스크립트의 `&&`, CI(코드를 올릴 때마다 빌드와 테스트를 자동으로 실행하는 시스템)의 빌드 단계, systemd의 `Restart=on-failure`는 모두 종료 코드로 성공과 실패를 가립니다. 그래서 오류로 끝나는 프로그램이 종료 코드 0을 남기면, 실패한 작업이 성공으로 기록됩니다. 반대로 137이나 143처럼 128보다 큰 값을 보면 프로그램의 오류보다 시그널로 끝난 경우를 먼저 의심합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`waitst.c`는 자식을 만들고, 자식은 `exit(3)`으로 끝납니다. 부모는 `waitpid()`로 결과 `st`를 받습니다. `WIFEXITED(st)`는 자식이 스스로 끝났는지 확인하고, `WEXITSTATUS(st)`는 그때의 종료 코드를 꺼냅니다. 아래는 `main()`의 본문입니다.

```c
int st;
pid_t pid = fork();
if (pid == 0)
    exit(3);
waitpid(pid, &st, 0);
if (WIFEXITED(st))
    printf("exit code %d\n",
           WEXITSTATUS(st));
```

```bash
./waitst.out
bash -c 'exit 300'; echo $?
```

```text
exit code 3
44
```

부모가 자식의 종료 코드 3을 받았습니다. `exit 300`은 300을 256으로 나눈 나머지 44로 전달되었습니다.

부모가 기다리는 모습도 봅니다. `bash -c 'sleep 3; true'`는 자식 `sleep`이 끝나기를 기다리는 bash입니다. `true`를 붙인 이유는 [프로그램 실행 과정](../01-overview/program-execution.md)에 있습니다.

```bash
bash -c 'sleep 3; true' &
sleep 1
ps -o pid,ppid,stat,comm
cat /proc/$!/wchan; echo
```

```text
    PID    PPID STAT COMMAND
      1       0 Ss   bash
     10       1 S    bash
     12      10 S    sleep
     13       1 R    ps
do_wait
```

부모 bash는 `S` 상태로, 커널에서 `wait()`를 처리하는 함수 `do_wait`에서 자식 `sleep`이 끝나기를 기다립니다.

## 다음 이야기

커널은 부모가 결과를 받아 갈 때까지 끝난 자식의 `task_struct`를 남겨 둡니다. 부모가 `wait()`를 부르지 않거나, 자식보다 먼저 끝나면 어떻게 될까요? [좀비 프로세스와 고아 프로세스](zombie-orphan.md)에서 이어집니다.

## 출처

- [exit(3)](https://man7.org/linux/man-pages/man3/exit.3.html)
- [wait(2)](https://man7.org/linux/man-pages/man2/wait.2.html)
- [OSTEP 5장 Interlude: Process API](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf)
- [Bash Reference Manual: Exit Status](https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html)
- [systemd.service(5) (Restart=)](https://man7.org/linux/man-pages/man5/systemd.service.5.html)
