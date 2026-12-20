# printf와 출력 버퍼

`write()`는 `svc` 명령으로 커널에 출력을 요청합니다. 그런데 hello가 부른 것은 `write()`가 아니라 `printf()`입니다. `printf()`를 부를 때마다 시스템 콜이 한 번씩 일어날까요?

> `printf()`는 시스템 콜이 아니라 C 라이브러리 함수입니다. 출력할 글자를 프로그램 안의 버퍼에 모았다가, 정해진 때에 `write()` 시스템 콜로 한꺼번에 내보냅니다.

## 핵심

### printf()는 버퍼에 모았다가 write()를 부릅니다

버퍼는 데이터를 잠시 모아 두는 메모리입니다. glibc의 표준 입출력 함수(stdio, `printf()`와 `fopen()` 등)는 표준 출력(stdout)용 버퍼를 hello의 메모리 안에 둡니다. `printf()`는 만든 글자를 먼저 이 버퍼에 넣는데, 이것은 hello의 메모리에 쓰는 일이라 커널이 필요 없습니다. 버퍼를 비울 때만 `write()`를 부릅니다.

이렇게 모으는 이유는 시스템 콜마다 모드를 바꾸는 비용이 들기 때문입니다. 글자 몇 개마다 `write()`를 부르는 대신 모아서 한 번에 부르면 호출 횟수가 줄어듭니다.

### 버퍼를 비우는 때는 연결 대상에 따라 다릅니다

glibc는 stdout을 처음 쓸 때 stdout이 무엇에 연결되었는지 확인하고, 버퍼를 비우는 때를 정합니다. 터미널에는 사람이 보도록 글자가 바로 나와야 하고, 파일에는 모아서 쓰는 편이 빠르기 때문입니다.

| 연결 대상 | 버퍼를 비우는 때 |
|---|---|
| stdout이 터미널 | 줄바꿈(`\n`)을 넣을 때 (줄 단위) |
| stdout이 파일이나 파이프 | 버퍼가 찰 때, 프로그램이 끝날 때 (블록 단위) |
| 표준 에러(stderr) | 모으지 않고 바로 씀 |

`fflush(stdout)`을 부르면 언제든 버퍼를 비웁니다. `printf()`와 `write()`를 섞어 쓰면 이 차이가 출력 순서로 드러납니다. `printf("hello\n")` 뒤에 `write(1, "world\n", 6)`을 부르는 `hw.c`를 터미널과 파일에 실행해 봅니다.

[인터랙티브: printf와 write의 출력 순서](../../docs/sim/os/stdio-buffer.html)

### 실무에서 보이는 곳

다른 언어의 출력 함수도 대부분 같은 방식으로 버퍼를 씁니다. Python의 `print()`도 stdout이 터미널이 아니면 모아서 씁니다. 컨테이너처럼 프로그램의 stdout을 파이프로 받아 로그를 모으는 환경에서는, 버퍼가 찰 때까지 로그가 늦게 보일 수 있습니다. 이때는 버퍼를 비우는 코드를 넣거나, Python이면 `python3 -u` 또는 환경 변수 `PYTHONUNBUFFERED=1`로 버퍼링을 끕니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`hw.out`을 터미널에 출력할 때와 파일 `out.txt`로 보낼 때를 비교합니다.

```bash
./hw.out
./hw.out > out.txt
cat out.txt
```

```text
hello
world
world
hello
```

터미널에서는 코드 순서대로 나오지만, 파일에서는 world가 먼저입니다. `strace`로 두 번의 `write`를 보면 이유를 알 수 있습니다. `-a1`은 반환값을 바로 붙여 출력하는 옵션입니다.

```bash
strace -a1 -e trace=write \
  ./hw.out > out.txt
```

```text
write(1, "world\n", 6) = 6
write(1, "hello\n", 6) = 6
+++ exited with 0 +++
```

`write()`가 world를 먼저 썼고, 버퍼에 있던 hello는 프로그램이 끝날 때 기록되었습니다.

Python도 확인합니다. 두 줄을 출력하는 같은 코드를, 출력을 `/dev/null`(쓴 데이터를 버리는 파일)로 보내며 실행합니다. 두 번째 명령은 `-u`로 버퍼링을 끕니다.

```bash
strace -a1 -e trace=write \
  python3 -c 'print(1); print(2)' \
  > /dev/null
strace -a1 -e trace=write \
  python3 -u -c 'print(1); print(2)' \
  > /dev/null
```

```text
write(1, "1\n2\n", 4) = 4
+++ exited with 0 +++
write(1, "1", 1) = 1
write(1, "\n", 1) = 1
write(1, "2", 1) = 1
write(1, "\n", 1) = 1
+++ exited with 0 +++
```

버퍼를 쓰면 두 줄을 `write` 한 번에 내보냈고, 버퍼링을 끄면 `write`를 네 번 불렀습니다.

## 다음 이야기

버퍼는 시스템 콜 횟수를 줄이려고 씁니다. 그렇다면 시스템 콜 한 번에는 어떤 비용이 들고, 호출이 지나치게 많으면 서버에서 어떻게 보일까요? [시스템 콜의 비용](syscall-cost.md)에서 이어집니다.

## 관련 주제

- [버퍼링과 fsync](../11-storage/fsync.md)

## 출처

- [stdio(3)](https://man7.org/linux/man-pages/man3/stdio.3.html)
- [setbuf(3)](https://man7.org/linux/man-pages/man3/setbuf.3.html)
- [Python 명령줄 옵션 -u](https://docs.python.org/3/using/cmdline.html#cmdoption-u)
