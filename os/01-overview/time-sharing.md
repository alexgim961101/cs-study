# 시분할과 타이머 인터럽트

앞 노트에서 hello는 1번 칸으로 글자를 내보냈고, 커널이 그 글자를 터미널로 보냈습니다. 그런데 hello가 실행되는 동안에도 컴퓨터에서는 다른 프로세스 수백 개가 함께 실행됩니다. CPU는 몇 개뿐인데, 이 프로세스들은 CPU를 어떻게 나눠 쓸까요?

> 시분할(time sharing)은 커널이 아주 짧은 간격으로 실행할 프로세스를 바꿔, CPU 하나를 여러 프로세스가 번갈아 쓰게 하는 방식입니다.

## 핵심

### CPU 하나는 한 번에 프로세스 하나만 실행합니다

CPU는 프로그램의 명령을 하나씩 읽어 실행하는 하드웨어입니다. CPU 하나는 한 순간에 프로세스 하나의 명령만 실행합니다. 요즘 컴퓨터에는 이런 실행 단위가 여러 개 있고, Linux는 이 단위 하나를 CPU 하나로 셉니다. `nproc` 명령이 지금 쓸 수 있는 CPU 수를 알려 줍니다.

실행 중인 프로세스는 보통 CPU 수보다 훨씬 많습니다. 그래서 커널은 몇 밀리초마다 실행할 프로세스를 바꿉니다. 간격이 짧아서 사람에게는 모든 프로그램이 동시에 실행되는 것처럼 보입니다. 다음에 실행할 프로세스를 고르는 커널 코드를 스케줄러라고 합니다.

### CPU를 되찾는 방법: 타이머 인터럽트

프로세스가 CPU에서 실행되는 동안 그 CPU는 커널 코드를 실행하지 않습니다. 그래서 커널이 프로세스를 바꾸려면 먼저 CPU를 되찾아야 합니다.

여기서 인터럽트가 쓰입니다. 인터럽트는 하드웨어가 CPU에 보내는 신호입니다. 신호를 받으면 CPU는 하던 일을 멈추고 커널이 미리 정해 둔 코드를 실행합니다. 이 코드를 인터럽트 핸들러라고 합니다. 하드웨어 타이머가 일정한 간격으로 보내는 인터럽트가 타이머 인터럽트입니다.

CPU를 되찾는 방법은 두 가지입니다.

| 방식 | 커널이 CPU를 되찾는 때 | 무한 루프가 있으면 |
|---|---|---|
| 협력 방식 | 프로세스가 시스템 콜을 부르거나 잘못된 동작(0으로 나누기, 허용되지 않은 메모리 접근)을 할 때만 | 그 프로세스가 CPU를 계속 차지함 |
| 타이머 방식 | 타이머 인터럽트가 올 때마다 | 인터럽트가 오면 커널이 CPU를 되찾음 |

그래서 커널은 컴퓨터가 켜질 때 타이머가 일정한 간격으로 인터럽트를 보내도록 설정해 둡니다. 프로세스가 무한 루프에 빠져도 다음 타이머 인터럽트가 오면 인터럽트 핸들러가 실행되고, 스케줄러가 다른 프로세스를 고를 수 있습니다. Linux를 비롯한 요즘 운영체제는 이 방식을 씁니다.

[인터랙티브: CPU 하나를 나눠 쓰기](../../docs/sim/os/time-sharing.html)

### 실무에서 보이는 곳

커널이 실행할 프로세스를 바꾸는 일을 컨텍스트 스위칭이라고 합니다. Linux는 프로세스마다 이 횟수를 `/proc/<PID>/status`에서 보여 줍니다. PID는 프로세스마다 붙는 번호입니다.

| 필드 | 늘어나는 때 |
|---|---|
| `nonvoluntary_ctxt_switches` | 커널이 CPU를 빼앗아 다른 프로세스에 넘길 때(비자발적 전환). 계산을 오래 하는 프로세스가 다른 프로세스와 같은 CPU를 나눠 쓸 때 빠르게 늘어남 |
| `voluntary_ctxt_switches` | 디스크나 네트워크의 응답을 기다리며 스스로 CPU를 내놓을 때(자발적 전환) |

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

아무 일도 하지 않고 계속 도는 무한 루프 두 개를 CPU 0번에서만 실행합니다. `taskset -c 0`은 CPU 0번에서만 실행하라는 뜻입니다. `sh -c '...'`는 따옴표 안의 명령을 새 셸 프로세스로 실행하고, `while :; do :; done`이 무한 루프입니다. `&`를 붙이면 셸이 명령이 끝나기를 기다리지 않고 다음 줄을 실행하고, `$!`에는 방금 실행한 프로세스의 PID가 들어갑니다.

```bash
taskset -c 0 \
  sh -c 'while :; do :; done' & A=$!
taskset -c 0 \
  sh -c 'while :; do :; done' & B=$!
sleep 3
grep ctxt /proc/$A/status
ps -o pid,psr,pcpu,comm -p $A,$B
kill $A $B
```

```text
voluntary_ctxt_switches:	3
nonvoluntary_ctxt_switches:	401
  PID PSR %CPU COMMAND
    8   0 49.5 sh
    9   0 49.8 sh
```

두 루프가 CPU 0번(`PSR` 0)을 절반씩(`%CPU` 약 50) 썼습니다. 루프는 시스템 콜을 부르지 않으므로 스스로 CPU를 내놓지 않습니다. 그런데도 3초 동안 커널이 A에게서 CPU를 401번 빼앗았습니다. 타이머 인터럽트가 있기 때문입니다. 자발적 전환 3번은 루프가 시작되기 전에 생긴 것이고, 루프가 도는 동안에는 늘지 않습니다.

## 다음 이야기

hello의 출력을 터미널로 보내고 CPU를 여러 프로세스에 나눠 주는 일은 모두 커널이 맡습니다. 그렇다면 장치를 다루는 코드(장치 드라이버)는 커널 안에서 실행될까요, 밖에서 실행될까요? [커널 구조와 커널 모듈](kernel-structure.md)에서 이어집니다.

## 관련 주제

- [컨텍스트 스위칭](../03-thread/context-switch.md)
- [CPU 스케줄링](../04-scheduling/README.md)

## 출처

- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [OSTEP 7장 Scheduling: Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf)
- [nproc(1)](https://man7.org/linux/man-pages/man1/nproc.1.html)
- [proc_pid_status(5)](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html)
