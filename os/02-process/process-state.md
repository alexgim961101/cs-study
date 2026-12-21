# 프로세스 상태

tick은 1초에 한 줄을 출력하고, 나머지 시간에는 `sleep(1)`로 기다립니다. [시분할과 타이머 인터럽트](../01-overview/time-sharing.md)에서 커널은 CPU를 여러 프로세스에 번갈아 나눠 준다고 했습니다. 그렇다면 기다리기만 하는 tick에도 CPU 차례가 돌아갈까요?

> 프로세스 상태는 프로세스가 지금 CPU에서 실행 중인지, CPU 차례를 기다리는지, 다른 일이 끝나기를 기다리는지를 나타냅니다. 커널은 CPU 차례를 기다리는 프로세스에만 CPU를 줍니다.

## 핵심

### 기다리는 프로세스에는 CPU를 주지 않습니다

tick이 `sleep(1)`을 부르면 커널은 tick을 "1초가 지나기를 기다리는 중"으로 표시하고, CPU를 다른 프로세스에 줍니다. 1초 동안 tick은 CPU를 전혀 쓰지 않습니다. 1초가 지나면 커널은 tick을 "CPU 차례를 기다리는 중"으로 바꿉니다. 이렇게 커널이 프로세스마다 기록해 두는 지금의 처지를 프로세스 상태라고 합니다. 교재는 상태를 다섯 가지로 나눕니다.

| 상태 | 뜻 |
|---|---|
| 생성 | 커널이 프로세스를 만드는 중 |
| 준비 | 실행할 수 있고, CPU 차례를 기다리는 중 |
| 실행 | CPU에서 명령을 실행하는 중 |
| 대기 | 시간이 지나거나 입력이 오기를 기다리는 중 |
| 종료 | 실행을 마침 |

준비와 대기는 둘 다 기다리지만 기다리는 대상이 다릅니다. 준비 상태는 CPU만 받으면 바로 실행할 수 있고, 대기 상태는 CPU를 받아도 할 일이 없습니다. 스케줄러는 준비 상태의 프로세스 가운데에서 다음에 실행할 프로세스를 고릅니다.

### 상태는 사건이 일어날 때 바뀝니다

실행 중인 프로세스는 `sleep()`이나 입력 읽기처럼 스스로 기다림을 시작하거나, 타이머 인터럽트로 CPU를 빼앗기면 실행 상태를 벗어납니다. 기다리던 일이 끝난 프로세스는 바로 실행 상태로 가지 않고 준비 상태로 갑니다. 그 순간 CPU에서는 다른 프로세스가 실행 중일 수 있기 때문입니다. 상황마다 상태가 어떻게 바뀌는지 따라가 봅니다.

[인터랙티브: 프로세스 상태가 바뀌는 때](../../docs/sim/os/process-state.html)

### Linux는 ps의 STAT 열로 보여 줍니다

Linux의 상태 표시는 교재의 다섯 상태와 조금 다릅니다. 실행과 준비를 한 글자로 묶고, 대기를 둘로 나눕니다.

| STAT | 뜻 |
|---|---|
| `R` | 실행 또는 준비 |
| `S` | 대기. 기다리던 일이 끝나거나 시그널(커널이 보내는 알림)이 오면 깨어남 |
| `D` | 대기. 디스크 읽기처럼 기다리던 일이 끝나야 깨어남. 시그널이 와도 대부분 깨어나지 않음 |
| `T` | 정지. Ctrl+Z 같은 요청으로 멈춤 |
| `Z` | 종료했지만 부모가 아직 정리하지 않음 |

`T`와 `Z`는 [시그널](signal.md)과 [좀비 프로세스와 고아 프로세스](zombie-orphan.md)에서 다시 봅니다.

### 실무에서 보이는 곳

`uptime`이나 `top`의 첫 줄에 나오는 load average는 `R` 상태와 `D` 상태 프로세스 수의 평균입니다. 그래서 load average가 높다고 CPU가 바쁘다고 단정하지 않습니다. `D` 상태 프로세스가 많다면 CPU보다 디스크나 네트워크 저장장치의 응답이 느린 것일 수 있습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

tick과, 아무 일도 하지 않고 계속 도는 무한 루프 `busy.out`을 함께 실행합니다. `busy.c`의 `main()` 본문은 `for (;;) {}` 한 줄입니다. `ps`의 `-p`는 지정한 PID만 출력하고, `time` 열은 그 프로세스가 지금까지 CPU를 쓴 시간입니다.

```bash
./tick.out > /dev/null & A=$!
./busy.out & B=$!
sleep 2
ps -o pid,stat,time,comm -p $A,$B
```

```text
    PID STAT     TIME COMMAND
      7 S    00:00:00 tick.out
      8 R    00:00:02 busy.out
```

2초 동안 `busy.out`은 `R` 상태로 CPU를 2초 썼고, tick은 `S` 상태로 CPU를 거의 쓰지 않아 0초로 나옵니다.

`/proc/<PID>/wchan`은 대기 중인 프로세스가 커널의 어느 함수에서 기다리는지 보여 줍니다. 이 파일은 끝에 줄바꿈이 없으므로 `echo`로 줄을 바꿉니다.

```bash
cat /proc/$A/wchan; echo
```

```text
hrtimer_nanosleep
```

tick은 커널에서 `sleep()`을 처리하는 함수 `hrtimer_nanosleep`에서 1초가 지나기를 기다리고 있습니다.

## 다음 이야기

1초가 지나 tick 차례가 오면, 커널은 tick을 `sleep(1)` 다음 명령부터 이어서 실행해야 합니다. 커널은 tick의 상태와 이어서 실행할 위치를 어디에 기록해 둘까요? [PCB](pcb.md)에서 이어집니다.

## 관련 주제

- [스케줄링 기본 개념](../04-scheduling/scheduling-basics.md)
- [load average](../15-performance/load-average.md)

## 출처

- Operating System Concepts, 10th Edition, 3.1.2 Process State (Silberschatz, Galvin, Gagne)
- [OSTEP 4장 The Abstraction: The Process](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf)
- [ps(1)](https://man7.org/linux/man-pages/man1/ps.1.html)
- [proc_loadavg(5)](https://man7.org/linux/man-pages/man5/proc_loadavg.5.html)
- [proc_pid_wchan(5)](https://man7.org/linux/man-pages/man5/proc_pid_wchan.5.html)
