# 운영체제의 역할

터미널에 `./hello`를 입력하고 Enter를 누르면 화면에 hello가 나옵니다. 이 장은 그 사이에 일어나는 일을 여섯 노트로 따라갑니다.

![01장 이야기 지도](images/chapter-map.svg)

첫 질문은 hello가 왜 하드웨어를 직접 다루지 않고 운영체제를 거치느냐입니다.

> 운영체제는 하드웨어 자원을 쓰기 쉬운 형태로 추상화해 여러 프로그램에 나눠 주고, 프로그램끼리 서로 침범하지 못하게 막는 소프트웨어입니다.

## 핵심

### 추상화

![운영체제의 층](images/os-layers.svg)

hello는 터미널 장치를 직접 다루지 않고 파일 디스크립터 1에 씁니다. 운영체제가 물리 자원을 다루기 쉬운 가상 자원으로 바꿔 두었고, 프로그램은 이 추상화를 시스템 콜로 사용합니다.

가상 주소 공간은 커널이 페이지 테이블로 구현합니다. 페이지 테이블은 장치를 감싼 추상화가 아닙니다.

### 나눠 주기: 시분할

프로세스 수는 보통 CPU 수보다 훨씬 많지만, CPU 하나(`nproc`가 세는 논리 CPU)는 한 순간에 실행 흐름 하나만 실행합니다. 그래서 커널은 짧은 간격으로 실행할 프로세스를 바꾸는 시분할(time sharing)을 씁니다.

### 막기: 타이머 인터럽트

프로그램이 시스템 콜을 부를 때만 커널이 CPU를 돌려받는다면(협력 방식), 무한 루프 하나가 CPU를 독점합니다. 그래서 커널은 부팅할 때 타이머를 설정하고, 타이머 인터럽트가 올 때마다 CPU를 되찾습니다. 이때 스케줄러가 다음에 실행할 프로세스를 고릅니다.

[인터랙티브: CPU 하나를 나눠 쓰기](../../docs/sim/os/time-sharing.html)

메모리와 장치 보호는 세 번째 노트의 CPU 실행 모드가 맡습니다.

### 실무에서 보이는 곳

| `/proc/<PID>/status` 필드 | 늘어나는 때 |
|---|---|
| `nonvoluntary_ctxt_switches` | 커널이 CPU를 빼앗아 다른 프로세스에 넘길 때. CPU를 오래 쓰는 프로세스가 다른 작업과 CPU를 나눠 쓰면 빠르게 늘어남 |
| `voluntary_ctxt_switches` | I/O나 락을 기다리며 스스로 잠들 때 |

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

시스템 콜을 부르지 않는 무한 루프 두 개를 CPU 0에 묶어 실행합니다.

```bash
taskset -c 0 sh -c 'while :; do :; done' & A=$!
taskset -c 0 sh -c 'while :; do :; done' & B=$!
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

두 루프가 CPU 0을 절반씩 썼고, 3초 동안 비자발적 전환이 401번 일어났습니다.

## 다음 이야기

이 일을 맡는 중심이 커널입니다. 그렇다면 장치 드라이버 같은 기능은 커널 안에서 실행될까요, 밖에서 실행될까요? [커널 구조와 커널 모듈](kernel-structure.md)에서 이어집니다.

## 관련 주제

- [컨텍스트 스위칭](../03-thread/context-switch.md)

## 출처

- [OSTEP 2장 Introduction to Operating Systems](https://pages.cs.wisc.edu/~remzi/OSTEP/intro.pdf)
- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [proc_pid_status(5)](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html)
