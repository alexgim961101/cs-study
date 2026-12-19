# 시스템 콜

> 프로그램이 파일, 네트워크, 프로세스 생성처럼 커널만 할 수 있는 일을 커널에 요청하는 인터페이스입니다.

## 핵심

### 호출 흐름

![시스템 콜 호출 흐름](images/system-call.svg)

1. 프로그램이 glibc 래퍼 함수(`write()`)를 부릅니다.
2. 래퍼가 번호와 인자를 레지스터에 넣고 트랩 명령을 실행합니다.
3. 커널 모드로 바뀌고, 커널이 번호로 처리 함수를 찾아 실행합니다.
4. 실패하면 커널은 `-ENOENT` 같은 음수를 돌려줍니다. 래퍼는 이를 양수로 바꿔 `errno`에 넣고 -1을 반환합니다.

번호는 아키텍처마다 달라서, `write`는 x86-64에서 1번, arm64에서 64번입니다.

### 라이브러리 함수는 시스템 콜이 아니다

`printf()`와 `malloc()`은 라이브러리 함수이고, 필요할 때만 시스템 콜을 부릅니다. `printf()`는 stdio 버퍼에 모았다가 `write()`로 내보내고, `malloc()`은 확보해 둔 힙으로 충분하면 커널을 부르지 않습니다.

stdout은 터미널에 연결되면 줄 단위, 파일이나 파이프에 연결되면 블록 단위로 버퍼링합니다. stderr는 버퍼링하지 않습니다.

### 호출 비용

시스템 콜마다 모드 전환 비용이 듭니다. **큰 버퍼로 읽고 써서 호출 횟수를 줄입니다.**

### strace 읽는 법

한 줄이 `이름(인자) = 반환값` 형식이고, 실패하면 `= -1 ENOENT (No such file or directory)`처럼 오류 이름이 붙습니다.

| 옵션 | 뜻 |
|---|---|
| `-c` | 시스템 콜별 횟수, 시간, 오류 수 요약 |
| `-f` | 자식 프로세스까지 추적 |
| `-e trace=openat` | 지정한 시스템 콜만 출력 |
| `-p <PID>` | 실행 중인 프로세스에 붙어 추적 |

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

glibc의 `write()` 래퍼입니다(주소 열 생략). `x8`에 번호 64를 넣고 `svc`로 진입한 뒤, `x0`가 오류 범위이면 분기합니다.

```bash
gdb -batch -ex 'disassemble write' \
  /lib/aarch64-linux-gnu/libc.so.6
```

```text
<+32>:  mov   x8, #0x40      // #64
<+36>:  svc   #0x0
<+40>:  mov   x19, x0
<+44>:  cmn   x0, #0x1, lsl #12
<+48>:  b.hi  0xe1db4 <write+148>
```

`hw.out`은 `printf("hello\n")` 뒤에 `write(1, "world\n", 6)`을 부릅니다. 파일로 보내면 hello는 버퍼에 있다가 종료할 때 기록됩니다.

```bash
strace -e trace=write ./hw.out > out.txt
```

```text
write(1, "world\n", 6)                  = 6
write(1, "hello\n", 6)                  = 6
+++ exited with 0 +++
```

64KiB를 1바이트씩, 그리고 한 번에 복사할 때의 호출 수입니다. 추적하면 느려지므로 시간 열은 무시합니다.

```bash
strace -c -e trace=read,write \
  dd if=/dev/zero of=/dev/null bs=1 count=65536
strace -c -e trace=read,write \
  dd if=/dev/zero of=/dev/null bs=64K count=1
```

```text
% time     seconds  usecs/call     calls    errors syscall
 50.16    0.689474          10     65537           read
 49.84    0.685000          10     65539           write

% time     seconds  usecs/call     calls    errors syscall
  0.00    0.000000           0         2           read
  0.00    0.000000           0         4           write
```

## 관련 주제

- [사용자 모드와 커널 모드](user-kernel-mode.md)
- [추적 도구(strace, perf, eBPF)](../15-performance/tracing-tools.md)

## 출처

- [syscalls(2)](https://man7.org/linux/man-pages/man2/syscalls.2.html)
- [intro(2)](https://man7.org/linux/man-pages/man2/intro.2.html)
- [syscall(2)](https://man7.org/linux/man-pages/man2/syscall.2.html)
- [Adding a New System Call](https://docs.kernel.org/process/adding-syscalls.html)
- [x86-64 시스템 콜 표 (syscall_64.tbl)](https://github.com/torvalds/linux/blob/master/arch/x86/entry/syscalls/syscall_64.tbl)
- [setbuf(3)](https://man7.org/linux/man-pages/man3/setbuf.3.html)
- [malloc(3)](https://man7.org/linux/man-pages/man3/malloc.3.html)
- [strace(1)](https://man7.org/linux/man-pages/man1/strace.1.html)
