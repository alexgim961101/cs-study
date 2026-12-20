# 시스템 콜의 비용

`printf()`는 글자를 버퍼에 모았다가 `write()`를 한 번에 부릅니다. 시스템 콜을 부를 때마다 비용이 들기 때문입니다. 시스템 콜 한 번에는 어떤 비용이 들고, 호출이 지나치게 많으면 서버에서 어떻게 보일까요?

> 시스템 콜의 비용은 CPU가 커널 모드로 들어가 요청을 처리하고 사용자 모드로 돌아오는 데 드는 시간입니다. 같은 일을 할 때 시스템 콜을 적게 부를수록 빠릅니다.

## 핵심

### 시스템 콜은 모드만 바꿉니다

시스템 콜은 실행할 프로세스를 바꾸지 않습니다. hello가 `write()`를 부르면 hello 프로세스가 그대로 커널 코드를 실행하고 돌아옵니다. 커널이 실행할 프로세스를 바꾸는 컨텍스트 스위칭과는 다른 일입니다.

다만 키보드 입력을 기다리는 `read()`처럼 바로 끝낼 수 없는 요청이면, 커널은 기다리는 동안 다른 프로세스를 실행합니다. 이때는 컨텍스트 스위칭이 일어나고, [시분할과 타이머 인터럽트](time-sharing.md)에서 본 자발적 전환 횟수가 늘어납니다.

### 호출 횟수만큼 비용이 쌓입니다

모드만 바꾸더라도 시스템 콜마다 CPU가 값을 저장하고, 커널이 진입점에서 요청을 확인하고, 다시 사용자 모드로 돌아오는 시간이 듭니다. 같은 양의 데이터라도 작게 나눠 자주 부르면 이 시간이 호출 횟수만큼 쌓입니다. 이 시간은 CPU가 커널 모드에서 쓴 시간으로 잡힙니다. **파일이나 네트워크로 데이터를 보낼 때는 큰 단위로 모아 시스템 콜 횟수를 줄입니다.**

### 실무에서 보이는 곳

`top`은 CPU 시간을 모드별로 나눠 보여 줍니다. `us`는 사용자 모드, `sy`는 커널 모드에서 쓴 시간의 비율입니다. `sy`가 높으면 시스템 콜을 지나치게 자주 부르는 프로그램이 있는지 `strace -c`로 확인합니다. `strace`로 추적하면 프로그램이 느려지므로 운영 중인 서버에서는 짧게만 붙습니다.

모든 커널 정보가 시스템 콜을 거치지는 않습니다. 현재 시각을 읽는 `clock_gettime()`은 아주 자주 불리므로, Linux는 vDSO라는 작은 코드와 데이터를 모든 프로세스의 메모리에 넣어 둡니다. 프로그램은 vDSO 안의 함수로 시각을 읽으므로 모드가 바뀌지 않고, `strace`에도 이 호출이 나오지 않습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

같은 2,000,000바이트를 1바이트씩, 그리고 한 번에 복사합니다. `dd`는 데이터를 복사하는 명령입니다. `if`는 읽을 파일, `of`는 쓸 파일이고, `/dev/zero`는 0을 끝없이 내주는 파일, `/dev/null`은 쓴 데이터를 버리는 파일입니다. `bs`는 한 번에 읽고 쓸 바이트 수, `count`는 반복 횟수이고, `status=none`은 `dd`의 통계 출력을 끕니다. `time`은 걸린 시간을 실제로 흐른 시간(`real`), 사용자 모드 시간(`user`), 커널 모드 시간(`sys`)으로 나눠 출력합니다.

```bash
time dd if=/dev/zero of=/dev/null \
  bs=1 count=2000000 status=none
time dd if=/dev/zero of=/dev/null \
  bs=2000000 count=1 status=none
```

```text

real	0m0.507s
user	0m0.153s
sys	0m0.354s

real	0m0.001s
user	0m0.000s
sys	0m0.001s
```

1바이트씩 복사할 때만 `sys`가 0.354초입니다. `strace -c`로 시스템 콜 횟수를 셉니다. `strace`는 요약을 표준 에러로 출력하므로 `2>&1`로 표준 출력과 합쳐 `awk`에 넘기고, `awk`는 횟수 열(`$4`)과 이름 열(`$NF`)만 출력합니다.

```bash
strace -c -e trace=read,write \
  dd if=/dev/zero of=/dev/null \
  bs=1 count=2000000 status=none \
  2>&1 |
  awk '/read|write/ {print $4, $NF}'
strace -c -e trace=read,write \
  dd if=/dev/zero of=/dev/null \
  bs=2000000 count=1 status=none \
  2>&1 |
  awk '/read|write/ {print $4, $NF}'
```

```text
2000001 read
2000000 write
2 read
1 write
```

1바이트씩 복사하면 시스템 콜을 4백만 번 부르고, 한 번에 복사하면 3번 부릅니다.

`/proc/self/maps`는 이 명령 프로세스의 메모리 구역 목록이고, `awk`로 vDSO 줄의 주소 범위와 이름만 출력합니다. 이어서 `clock_gettime()`으로 시각을 읽는 Python의 `time.monotonic()`을 1000번 부르며 `strace`로 추적합니다.

```bash
awk '/vdso/ {print $1, $NF}' \
  /proc/self/maps
strace -e trace=clock_gettime \
  python3 -c '
import time
for _ in range(1000):
    time.monotonic()'
```

```text
ffffada61000-ffffada62000 [vdso]
+++ exited with 0 +++
```

1000번 불렀는데 `strace`에는 `clock_gettime`이 한 번도 나오지 않습니다.

## 다음 이야기

지금까지는 hello가 이미 실행 중이라고 가정했습니다. 그런데 hello는 처음에 `hello.c`라는 C 소스 파일이었고, 그 안에 `printf()`의 코드는 없었습니다. `hello.c`는 어떻게 실행 파일이 되고, `printf()`의 코드는 어디에서 올까요? [빌드와 링킹](build-linking.md)에서 이어집니다.

## 관련 주제

- [CPU 사용률 해석](../15-performance/cpu-utilization.md)
- [추적 도구(strace, perf, eBPF)](../15-performance/tracing-tools.md)

## 출처

- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [dd(1)](https://man7.org/linux/man-pages/man1/dd.1.html)
- [top(1)](https://man7.org/linux/man-pages/man1/top.1.html)
- [strace(1)](https://man7.org/linux/man-pages/man1/strace.1.html)
- [vdso(7)](https://man7.org/linux/man-pages/man7/vdso.7.html)
