# 운영체제의 역할

> 운영체제는 하드웨어 자원을 쓰기 쉬운 형태로 추상화해 여러 프로그램에 나눠 주고, 프로그램끼리 서로 침범하지 못하게 막는 소프트웨어입니다.

## 핵심

### 추상화

운영체제는 물리 자원을 프로그램이 다루기 쉬운 가상 자원으로 바꿉니다. 프로그램은 이 추상화를 시스템 콜로 사용합니다.

| 물리 자원 | 추상화 |
|---|---|
| CPU | 프로세스, 스레드 |
| 물리 메모리 | 가상 주소 공간 |
| 디스크 블록 | 파일 |
| 네트워크 장치 | 소켓 |

페이지 테이블은 가상 주소 공간을 구현하는 커널 자료구조입니다. 장치를 감싼 추상화가 아닙니다.

### 자원 관리: 시분할

서버의 프로세스 수는 보통 CPU 수보다 훨씬 많습니다. 그래도 모두 동시에 실행되는 것처럼 보이는 이유는, 커널이 짧은 간격으로 실행할 프로세스를 바꾸는 시분할(time sharing) 때문입니다. CPU 하나(`nproc`가 세는 논리 CPU)는 한 순간에 실행 흐름 하나만 실행합니다.

### 보호: 타이머 인터럽트

프로그램이 시스템 콜을 부를 때만 커널이 CPU를 돌려받는다면(협력 방식), 무한 루프 하나가 CPU를 독점합니다. 그래서 커널은 부팅할 때 타이머를 설정하고, 타이머 인터럽트가 올 때마다 제어권을 되찾습니다. 이때 스케줄러가 현재 프로세스를 계속 실행할지, 다른 프로세스로 바꿀지 정합니다.

메모리와 장치 보호는 CPU의 실행 모드가 맡습니다. 사용자 프로그램은 다른 프로세스의 메모리나 장치에 직접 접근할 수 없습니다.

### 실무에서 보이는 곳

`/proc/<PID>/status`의 `nonvoluntary_ctxt_switches`는 커널이 프로세스에게서 CPU를 빼앗아 넘긴 횟수입니다. CPU를 오래 쓰는 프로세스가 다른 작업과 CPU를 나눠 쓰면 빠르게 늘어납니다. I/O나 락을 기다리며 스스로 잠들면 `voluntary_ctxt_switches`가 늘어납니다.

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

## 관련 주제

- [사용자 모드와 커널 모드](user-kernel-mode.md)
- [인터럽트와 예외](interrupt.md)
- [컨텍스트 스위칭](../03-thread/context-switch.md)

## 출처

- [OSTEP 2장 Introduction to Operating Systems](https://pages.cs.wisc.edu/~remzi/OSTEP/intro.pdf)
- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [proc_pid_status(5)](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html)
