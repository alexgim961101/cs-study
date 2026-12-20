# 시스템 콜

hello의 `printf()`는 결국 `write(1, "hello\n", 6)`으로 커널에 출력을 요청합니다. 그런데 hello는 사용자 모드에서 실행되므로 커널 함수를 직접 부를 수 없습니다. `write()`는 어떻게 커널까지 요청을 전달하고, 결과를 돌려받을까요?

> 시스템 콜은 프로그램이 커널에 일을 요청하는 정해진 방법입니다. 프로그램은 요청 번호와 인자를 CPU에 넣고 시스템 콜 명령을 실행해 커널 모드로 들어갑니다.

## 핵심

### write()는 번호를 넣고 svc 명령을 실행합니다

C 프로그램이 부르는 `write()`는 커널 함수가 아니라 C 라이브러리의 함수입니다. C 라이브러리는 C 프로그램이 쓰는 기본 함수 모음이고, Ubuntu는 glibc를 씁니다. glibc의 `write()`는 시스템 콜을 부르는 일만 하므로 래퍼(wrapper) 함수라고 합니다.

래퍼는 요청 내용을 레지스터에 넣습니다. 레지스터는 CPU 안에 있는 작은 저장 칸이고, arm64에는 `x0`부터 `x30`까지 있습니다. 아래는 arm64 Linux의 순서입니다.

1. 래퍼가 시스템 콜 번호를 `x8`에 넣습니다. 커널은 요청할 수 있는 일마다 번호를 붙여 두었고, `write`는 64번입니다.
2. 인자 1, 문자열의 주소, 6을 차례로 `x0`, `x1`, `x2`에 넣습니다.
3. `svc #0` 명령을 실행합니다. CPU가 커널 모드로 바뀌고 커널의 진입점으로 갑니다.
4. 커널은 `x8`의 번호로 시스템 콜 표(번호마다 처리 함수를 적은 표)에서 함수를 찾아 실행합니다. `write`의 처리 함수는 fd 표의 1번 칸을 보고 터미널에 글자를 보냅니다.
5. 커널은 결과(쓴 바이트 수 6)를 `x0`에 넣고, 사용자 모드로 바꿔 `svc` 다음 명령으로 돌아갑니다.

아키텍처가 다르면 명령, 레지스터, 번호가 모두 다릅니다.

| 아키텍처 | 시스템 콜 명령 | `write` 번호 |
|---|---|---|
| arm64 | `svc #0` | 64 |
| x86-64 | `syscall` | 1 |

[인터랙티브: write() 따라가기](../../docs/sim/os/system-call.html)

### 실패하면 -1을 돌려주고 errno에 원인을 적습니다

요청이 실패하면 커널은 `x0`에 음수 오류 번호를 넣어 돌려줍니다. 예를 들어 없는 파일을 열면 -2를 돌려줍니다. 2는 `ENOENT`(파일이나 디렉터리가 없음)의 번호입니다. 래퍼는 이 값을 양수로 바꿔 `errno`라는 변수에 넣고, 함수의 반환값으로는 -1을 돌려줍니다. 그래서 프로그램은 반환값이 -1인지 확인한 뒤 `errno`로 원인을 봅니다.

### strace로 시스템 콜을 봅니다

`strace`는 프로그램이 부르는 시스템 콜을 한 줄에 하나씩 출력하는 도구입니다. 한 줄은 `이름(인자) = 반환값` 형식이고, 실패하면 반환값 -1 뒤에 `ENOENT (No such file or directory)`처럼 오류 이름과 설명이 붙습니다.

| 옵션 | 뜻 |
|---|---|
| `-e trace=write` | 지정한 시스템 콜만 출력 |
| `-f` | 자식 프로세스(이 프로세스가 만든 프로세스)까지 추적 |
| `-p <PID>` | 이미 실행 중인 프로세스에 붙어 추적 |
| `-c` | 시스템 콜별 호출 횟수와 시간을 요약 |

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`gdb`는 프로그램을 들여다보는 도구(디버거)입니다. `-batch -ex 'disassemble write'`는 glibc 파일 `libc.so.6`에 있는 `write()`의 기계어를 명령 이름으로 바꿔 출력합니다. `awk`와 `head -2`로 `x8`에 값을 넣는 줄과 `svc` 줄의 명령 부분만 남깁니다.

```bash
gdb -batch -ex 'disassemble write' \
  /lib/aarch64-linux-gnu/libc.so.6 |
  awk '/x8,|svc/ {print $3, $4, $5}' |
  head -2
```

```text
mov x8, #0x40
svc #0x0
```

`mov x8, #0x40`은 `x8`에 64(16진수 0x40)를 넣고, 바로 다음 명령이 `svc`입니다.

hello를 `strace`로 실행합니다. `-a1`은 반환값을 줄 오른쪽에 맞추지 않고 바로 붙여 출력합니다. `> /dev/null`은 hello의 출력을 버리는 파일로 보내 화면에 `strace`의 출력만 남깁니다.

```bash
strace -a1 -e trace=write \
  ./hello.out > /dev/null
```

```text
write(1, "hello\n", 6) = 6
+++ exited with 0 +++
```

`write`가 1번 칸에 6바이트를 쓰라고 요청했고, 커널이 6을 돌려줬습니다. 마지막 줄은 hello가 종료 코드 0으로 끝났다는 뜻입니다.

`errno.c`는 없는 파일 `/x`를 열고, 반환값과 `errno`, `strerror()`로 바꾼 오류 설명을 출력합니다. 아래는 `main()`의 본문입니다.

```c
int fd = open("/x", O_RDONLY);
printf("fd=%d errno=%d\n", fd, errno);
printf("%s\n", strerror(errno));
```

```bash
gcc errno.c -o errno.out
./errno.out
```

```text
fd=-1 errno=2
No such file or directory
```

반환값은 -1이고, 원인 2(`ENOENT`)는 `errno`에 들어 있습니다.

## 다음 이야기

hello가 부른 것은 `write()`가 아니라 `printf()`입니다. `printf()`를 부를 때마다 시스템 콜이 한 번씩 일어날까요? [printf와 출력 버퍼](stdio-buffer.md)에서 이어집니다.

## 관련 주제

- [추적 도구(strace, perf, eBPF)](../15-performance/tracing-tools.md)

## 출처

- [syscalls(2)](https://man7.org/linux/man-pages/man2/syscalls.2.html)
- [syscall(2)](https://man7.org/linux/man-pages/man2/syscall.2.html)
- [errno(3)](https://man7.org/linux/man-pages/man3/errno.3.html)
- [strace(1)](https://man7.org/linux/man-pages/man1/strace.1.html)
- [Linux asm-generic/unistd.h (arm64 시스템 콜 번호)](https://github.com/torvalds/linux/blob/master/include/uapi/asm-generic/unistd.h)
- [x86-64 시스템 콜 표 (syscall_64.tbl)](https://github.com/torvalds/linux/blob/master/arch/x86/entry/syscalls/syscall_64.tbl)
