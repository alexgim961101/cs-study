# 사용자 모드와 커널 모드

hello와 커널은 같은 CPU에서 실행됩니다. hello가 커널 메모리를 고치거나 디스크에 마음대로 쓸 수 있다면, 프로그램 하나의 버그가 시스템 전체를 망가뜨립니다. CPU는 이것을 하드웨어에서 막습니다.

> CPU가 하드웨어 수준에서 구분하는 실행 권한입니다. 커널 모드에서만 특권 명령을 실행하고 커널 메모리에 접근할 수 있습니다.

## 핵심

### 사용자 모드에서 막는 동작

사용자 모드에서 아래 동작을 하면 CPU가 예외를 일으킵니다.

| 막는 동작 | 막지 않으면 |
|---|---|
| 인터럽트 끄기와 켜기 | 타이머 인터럽트가 멈춰 CPU를 독점 |
| 장치에 I/O 직접 요청 | 다른 프로세스의 디스크 데이터를 덮어씀 |
| 예외 진입점(트랩 테이블) 위치 바꾸기 | 자기 코드를 커널 모드로 실행 |
| 커널 영역 메모리 읽기와 쓰기 | 커널 자료구조를 망가뜨림 |

명령을 골라 CPU가 어떻게 판단하는지 확인해 봅니다.

[인터랙티브: 이 명령을 실행할 수 있을까](../../docs/sim/os/privilege.html)

### 커널로 들어가는 세 경로

![커널로 들어가는 세 경로](images/kernel-entry.svg)

시스템 콜 명령은 x86-64의 `syscall`, arm64의 `svc #0`입니다. 커널 함수 주소로 직접 점프하면 커널 코드는 실행되지 않고 예외가 납니다.

### 모드 전환은 컨텍스트 스위칭이 아니다

| 상황 | 일어나는 일 |
|---|---|
| 시스템 콜 | 모드 전환만 일어남. 같은 프로세스의 문맥에서 커널 코드를 실행하고 돌아옴 |
| 커널에 있는 동안 스케줄러가 다른 프로세스를 고름 | 컨텍스트 스위칭. 데이터가 없어 블로킹되는 `read()`가 대표적인 예 |

### 실무: CPU 사용률과 vDSO

`top`은 CPU 시간을 모드별로 나눠 보여 줍니다.

| 필드 | 뜻 |
|---|---|
| `us` | 사용자 모드 실행 |
| `sy` | 커널 모드 실행 |
| `hi`, `si` | 하드웨어, 소프트웨어 인터럽트 처리 |
| `wa` | I/O 완료 대기 |
| `st` | 하이퍼바이저가 가져간 시간 |

`sy`가 높으면 시스템 콜이나 페이지 폴트가 지나치게 많은지 의심합니다.

`clock_gettime()`은 보통 vDSO로 실행합니다. vDSO는 커널이 사용자 주소 공간에 매핑해 둔 코드라서 모드 전환이 없고, `strace`에도 보이지 않습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`dd`는 1바이트마다 `read`와 `write`를 부르고, `python3`는 계산만 합니다.

```bash
time dd if=/dev/zero of=/dev/null \
  bs=1 count=2000000
time python3 -c \
  'sum(range(30_000_000))'
```

```text
# dd
real	0m0.523s
user	0m0.155s
sys	0m0.368s
# python3
real	0m0.333s
user	0m0.331s
sys	0m0.001s
```

Python의 `time.monotonic()`은 `clock_gettime()`을 부릅니다. 1000번 불러도 `strace`에는 한 번도 잡히지 않습니다.

```bash
grep vdso /proc/self/maps | tr -s ' '
strace -e trace=clock_gettime \
  python3 -c '
import time
for _ in range(1000):
    time.monotonic()'
```

```text
ffff8fcf3000-ffff8fcf4000 r-xp 00000000 00:00 0 [vdso]
+++ exited with 0 +++
```

`kjump.c`는 커널 영역 주소를 함수 포인터로 호출합니다.

```c
typedef void (*fn)(void);

int main(void) {
    fn f = (fn)0xffff800080000000UL;
    f();
    return 0;
}
```

```bash
gcc kjump.c -o kjump.out
bash -c './kjump.out; echo "exit=$?"'
```

```text
bash: line 1:    31 Segmentation fault      ./kjump.out
exit=139
```

종료 코드 139는 128 + 11(`SIGSEGV`)입니다.

## 다음 이야기

세 경로 가운데 인터럽트와 예외는 프로그램이 부르지 않아도 CPU를 커널로 데려갑니다. 첫 노트의 타이머 인터럽트도 여기에 속합니다. 둘은 무엇이 다르고, 커널은 어떻게 처리할까요? [인터럽트와 예외](interrupt.md)에서 이어집니다.

## 관련 주제

- [CPU 사용률 해석](../15-performance/cpu-utilization.md)

## 출처

- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [OSTEP 28장 Locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf)
- [syscall(2)](https://man7.org/linux/man-pages/man2/syscall.2.html)
- [top(1)](https://man7.org/linux/man-pages/man1/top.1.html)
- [vdso(7)](https://man7.org/linux/man-pages/man7/vdso.7.html)
