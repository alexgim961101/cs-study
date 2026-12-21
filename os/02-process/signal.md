# 시그널

tick은 스스로 끝나지 않습니다. 터미널에서 Ctrl+C를 누르면 tick이 끝나는데, tick 코드에는 키보드를 읽는 부분이 없습니다. 키를 누른 일이 어떻게 tick을 끝낼까요?

> 시그널은 커널이 프로세스에 보내는 짧은 알림입니다. 알림에는 번호 하나만 들어 있고, 받은 프로세스는 번호마다 정해진 동작(종료, 정지, 무시 등)을 합니다.

## 핵심

### Ctrl+C를 누르면 커널이 SIGINT를 보냅니다

터미널에서 Ctrl+C를 누르면, 터미널을 다루는 커널 코드(터미널 드라이버)는 이 키를 글자로 넘기지 않습니다. 대신 지금 터미널 앞에서 실행 중인 명령의 프로세스에 SIGINT 시그널을 보냅니다. 앞에서 실행 중인 명령은 bash가 끝나기를 기다리고 있는 명령이고, 포그라운드 작업이라고 합니다.

tick은 SIGINT를 받았을 때 할 일을 정해 두지 않았으므로 기본 동작인 종료가 일어납니다. 시그널마다 번호와 기본 동작이 정해져 있습니다. 아래 번호는 실습 환경(arm64 Linux) 기준입니다.

| 시그널(번호) | 보내는 때 | 기본 동작 |
|---|---|---|
| SIGINT(2) | Ctrl+C | 종료 |
| SIGKILL(9) | `kill -9` | 종료. 막을 수 없음 |
| SIGSEGV(11) | 잘못된 메모리 접근 | 종료 |
| SIGPIPE(13) | 읽는 쪽이 없는 파이프에 씀 | 종료 |
| SIGTERM(15) | `kill`의 기본값 | 종료 |
| SIGCHLD(17) | 자식 프로세스가 끝남 | 무시 |
| SIGCONT(18) | `fg`, `bg` 명령 | 정지했으면 이어서 실행 |
| SIGTSTP(20) | Ctrl+Z | 정지 |

### kill 명령으로 시그널을 보냅니다

`kill` 명령은 이름과 달리 프로세스를 끝내는 명령이 아니라, 원하는 시그널을 보내는 명령입니다. `kill -TERM 8`은 PID 8에 SIGTERM을 보내고, 시그널을 적지 않으면 SIGTERM을 보냅니다. 같은 이름의 `kill()` 시스템 콜이 이 일을 합니다. 일반 사용자는 자기 프로세스에만 시그널을 보낼 수 있고, root는 모든 프로세스에 보낼 수 있습니다.

### 시그널은 커널에서 돌아갈 때 처리됩니다

시그널을 보내면 커널은 받는 프로세스의 `task_struct`에 "이 시그널이 와 있음"이라고 표시만 합니다. 받는 프로세스가 시스템 콜이나 인터럽트 처리를 마치고 사용자 모드로 돌아가기 직전에, 커널이 이 표시를 확인하고 정해진 동작을 합니다. tick처럼 `S` 상태로 기다리는 프로세스는 시그널이 오면 깨어나 이 확인을 거칩니다. 반면 `D` 상태의 프로세스는 대부분 기다리던 일이 끝나야 깨어나므로, `kill -9`를 보내도 바로 끝나지 않을 수 있습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

키를 직접 눌러야 하므로 대화형 bash에서 실행합니다. `$ `로 시작하는 줄이 입력한 명령이고, `^C`와 `^Z`는 Ctrl+C와 Ctrl+Z를 누른 자리입니다. `fg`는 정지한 작업을 다시 포그라운드에서 실행합니다.

```text
$ ./tick.out
tick 1
tick 2
tick 3
^C
$ echo $?
130
$ ./tick.out
tick 1
tick 2
^Z
[1]+  Stopped                 ./tick.out
$ ps -o pid,stat,comm
    PID STAT COMMAND
      8 Ss   bash
     10 T    tick.out
     11 R+   ps
$ fg
./tick.out
tick 3
tick 4
^C
$ echo $?
130
```

- Ctrl+C로 끝난 tick의 종료 코드는 130입니다. bash는 시그널로 끝난 프로세스의 종료 코드를 128 + 시그널 번호로 알려 주므로, 130은 SIGINT(2)입니다.
- Ctrl+Z를 누르자 tick이 정지 상태 `T`가 되었습니다. `STAT` 뒤의 `s`, `+`는 터미널과 관련된 표시이므로 여기서는 첫 글자만 봅니다.
- `fg`로 다시 실행한 tick은 처음부터가 아니라 `tick 3`부터 셉니다. 정지한 동안에도 메모리의 `i`가 그대로 남아 있었기 때문입니다.

`kill`에 시그널을 적지 않고 보내 봅니다. `wait`는 지정한 프로세스가 끝나기를 기다립니다.

```bash
./tick.out > /dev/null &
sleep 1
kill $!
wait $!
echo "exit=$?"
```

```text
exit=143
```

143은 128 + 15이므로 SIGTERM으로 끝났습니다.

## 다음 이야기

시그널을 받은 tick은 하던 일을 그 자리에서 멈추고 끝납니다. 서버라면 처리 중이던 요청이 끊깁니다. 프로세스가 시그널을 받았을 때 정리할 기회를 가질 수 있을까요? [시그널 핸들러](signal-handler.md)에서 이어집니다.

## 관련 주제

- [사용자 모드와 커널 모드](../01-overview/user-kernel-mode.md)

## 출처

- [signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html)
- [kill(1)](https://man7.org/linux/man-pages/man1/kill.1.html)
- [kill(2)](https://man7.org/linux/man-pages/man2/kill.2.html)
- [termios(3) (VINTR, VSUSP)](https://man7.org/linux/man-pages/man3/termios.3.html)
- [Bash Reference Manual: Job Control Basics](https://www.gnu.org/software/bash/manual/html_node/Job-Control-Basics.html)
