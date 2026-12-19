# 사용자 모드와 커널 모드

> CPU가 하드웨어 수준에서 구분하는 실행 권한입니다. 커널 모드에서만 특권 명령을 실행하고 커널 메모리에 접근할 수 있습니다.

## 핵심

### 왜 나누는가

모든 프로그램이 장치와 메모리에 직접 접근하면, 한 프로그램이 디스크 전체나 다른 프로세스의 메모리를 망가뜨릴 수 있습니다. 그래서 CPU는 실행 모드를 두고, 사용자 모드에서 아래 동작을 하면 예외를 일으킵니다.

- 인터럽트 끄기와 켜기
- 장치에 I/O 직접 요청
- 예외 진입점(트랩 테이블) 위치 바꾸기
- 커널 영역 메모리 읽기와 쓰기

### 커널로 들어가는 세 경로

| 경로 | 예 |
|---|---|
| 시스템 콜 | x86-64 `syscall`, arm64 `svc #0` |
| 인터럽트 | 타이머, 디스크, 네트워크 카드 |
| 예외 | 페이지 폴트, x86-64 정수 0 나누기 |

세 경로 모두 커널이 부팅할 때 등록한 진입점으로만 들어갑니다. 사용자 코드가 커널 함수 주소로 직접 점프하면 커널 코드는 실행되지 않고 예외가 납니다.

### 모드 전환은 컨텍스트 스위칭이 아니다

시스템 콜은 같은 프로세스의 문맥에서 커널 코드를 실행하고 돌아옵니다. 커널이 제어권을 가진 사이 스케줄러가 다른 프로세스를 고를 때만 컨텍스트 스위칭이 일어납니다. 데이터가 없어 블로킹되는 `read()`가 대표적인 예입니다.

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
time dd if=/dev/zero of=/dev/null bs=1 count=2000000
time python3 -c 'sum(range(30_000_000))'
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
strace -e trace=clock_gettime python3 -c \
  'import time; [time.monotonic() for _ in range(1000)]'
```

```text
ffff8fcf3000-ffff8fcf4000 r-xp 00000000 00:00 0 [vdso]
+++ exited with 0 +++
```

`kjump.c`는 커널 영역 주소를 함수 포인터로 호출합니다.

```c
int main(void) {
    ((void (*)(void))0xffff800080000000UL)();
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

## 관련 주제

- [시스템 콜](system-call.md)
- [인터럽트와 예외](interrupt.md)
- [CPU 사용률 해석](../15-performance/cpu-utilization.md)

## 출처

- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [OSTEP 28장 Locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf)
- [syscall(2)](https://man7.org/linux/man-pages/man2/syscall.2.html)
- [top(1)](https://man7.org/linux/man-pages/man1/top.1.html)
- [vdso(7)](https://man7.org/linux/man-pages/man7/vdso.7.html)
