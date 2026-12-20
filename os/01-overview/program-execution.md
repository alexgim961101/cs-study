# 프로그램 실행 과정

마지막 질문입니다. 디스크에 있던 hello 파일은 어떻게 프로세스가 되어 `main()`부터 실행을 시작할까요? 파일을 만드는 빌드부터 따라갑니다.

> 소스 코드를 실행 파일로 빌드하고, `execve()`로 그 파일을 프로세스에 올려 실행을 시작하는 과정입니다.

## 핵심

### 빌드 4단계

![gcc 빌드 4단계](images/build-pipeline.svg)

### 정적 링킹과 동적 링킹

| 구분 | 정적 링킹 | 동적 링킹 |
|---|---|---|
| 라이브러리 코드 | 실행 파일에 포함 | 실행할 때 적재 |
| 파일 크기 | 큼 | 작음 |
| 실행에 필요한 것 | 거의 없음 | 동적 링커, 라이브러리 |
| 라이브러리 패치 | 다시 빌드 | 라이브러리만 교체 |
| 메모리 | 프로그램마다 라이브러리 코드를 따로 가짐 | 여러 프로세스가 같은 라이브러리 코드를 물리 메모리에서 공유 |

### execve()가 하는 일

`execve()`는 새 프로세스를 만들지 않고, 호출한 프로세스의 프로그램을 바꿉니다. 새 프로세스는 `fork()`가 만듭니다.

| 구분 | 내용 |
|---|---|
| 유지 | PID와 부모 프로세스, close-on-exec가 없는 파일 디스크립터 |
| 새로 구성 | 코드, 데이터, 힙, 스택 |
| 성공하면 | 호출한 곳으로 돌아오지 않음 |

셸에서 `./hello`를 실행하는 과정을 링크 방식별로 따라갑니다.

[인터랙티브: ./hello가 실행되기까지](../../docs/sim/os/program-execution.html)

### 동적 링커

동적 링크된 ELF는 `PT_INTERP`에 동적 링커 경로를 적어 둡니다. 이 링커가 공유 라이브러리를 적재한 뒤 프로그램을 시작합니다.

| glibc 아키텍처 | 동적 링커 경로 |
|---|---|
| x86-64 | `/lib64/ld-linux-x86-64.so.2` |
| arm64 | `/lib/ld-linux-aarch64.so.1` |

**동적 링커가 없으면 실행 파일이 있어도 `execve()`가 ENOENT로 실패합니다.** glibc로 빌드한 바이너리를 musl 기반 Alpine 이미지에서 실행할 때 자주 봅니다. 실행 권한이 없을 때는 EACCES입니다.

| 명령 | 용도 |
|---|---|
| `ldd` | 의존 라이브러리 목록. 대상을 실행할 수도 있어 신뢰할 수 없는 파일에는 쓰지 않음 |
| `readelf -d` | 의존 라이브러리를 실행 없이 확인 |
| `readelf -l` | `PT_INTERP`의 동적 링커 경로 확인 |

## Linux에서 확인하기

실행 환경: Ubuntu 24.04와 Alpine 3.25 (Docker, aarch64). `hw.c`는 `printf()`와 `write()`로 두 줄을 출력합니다.

```bash
readelf -l hw.out | grep interpreter
ldd hw.out
```

```text
      [Requesting program interpreter: /lib/ld-linux-aarch64.so.1]
	linux-vdso.so.1 (0x0000ffffbdfa0000)
	libc.so.6 => /lib/aarch64-linux-gnu/libc.so.6 (0x0000ffffbdd80000)
	/lib/ld-linux-aarch64.so.1 (0x0000ffffbdf63000)
```

```bash
gcc -static hw.c -o hw-static.out
ls -l hw.out hw-static.out |
  awk '{print $5, $9}'
ldd hw-static.out
```

```text
639872 hw-static.out
70352 hw.out
	not a dynamic executable
```

없는 동적 링커 경로를 넣어 빌드하면 파일이 있어도 실행이 실패합니다.

```bash
L=/lib/ld-missing.so.1
gcc hw.c -o bad.out \
  -Wl,--dynamic-linker=$L
bash -c './bad.out; echo "exit=$?"'
```

```text
bash: line 1: ./bad.out: cannot execute: required file not found
exit=127
```

Alpine 컨테이너에서는 동적 링크 파일만 실패합니다. 두 파일이 있는 디렉터리에서 실행합니다.

```bash
C='/b/hw.out; echo "exit=$?"'
S='/b/hw-static.out; echo "exit=$?"'
docker run --rm -v "$PWD:/b" \
  alpine:3.25 sh -c "$C; $S"
```

```text
sh: line 0: /b/hw.out: not found
exit=127
world
hello
exit=0
```

`-t`가 없어 stdout이 터미널이 아니므로 world가 먼저 나옵니다.

`exec`는 PID를 바꾸지 않습니다.

```bash
bash -c 'echo "bash pid=$$"
exec sh -c "echo \"sh pid=\$\$\""'
```

```text
bash pid=52
sh pid=52
```

## 다음 이야기

이제 처음 질문에 답할 수 있습니다. bash가 `fork()`와 `execve()`로 hello를 실행하고, hello는 사용자 모드에서 돌다가 `write()` 시스템 콜로 커널에 출력을 부탁합니다. 그동안 타이머 인터럽트가 CPU를 다른 프로세스와 나눠 쓰게 합니다. 다음 장은 [프로세스](../02-process/README.md)를 다룹니다.

## 관련 주제

- [fork와 exec](../02-process/fork-exec.md)

## 출처

- [GCC Overall Options](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html)
- [execve(2)](https://man7.org/linux/man-pages/man2/execve.2.html)
- [ld.so(8)](https://man7.org/linux/man-pages/man8/ld.so.8.html)
- [ldd(1)](https://man7.org/linux/man-pages/man1/ldd.1.html)
- [Ulrich Drepper, How To Write Shared Libraries](https://www.akkadia.org/drepper/dsohowto.pdf)
