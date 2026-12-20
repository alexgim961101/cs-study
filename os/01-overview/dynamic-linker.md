# 동적 링커

`execve()`가 hello를 메모리에 올리면 바로 `main()`이 실행될까요? [빌드와 링킹](build-linking.md)에서 본 것처럼, 동적 링킹한 hello에는 `printf()`의 코드가 없고 "glibc가 필요하다"는 표시만 있습니다. 이 코드는 누가, 언제 연결할까요?

> 동적 링커는 동적 링킹한 프로그램을 실행할 때, 필요한 공유 라이브러리를 메모리에 올려 프로그램과 연결하는 프로그램입니다. 커널은 프로그램보다 동적 링커를 먼저 실행합니다.

## 핵심

### 커널은 헤더에 적힌 동적 링커를 먼저 실행합니다

ELF 파일의 앞부분(헤더)에는 실행할 때 필요한 정보가 적혀 있습니다. 동적 링킹한 파일의 헤더에는 동적 링커의 경로가 들어 있고, 이 항목을 `PT_INTERP`라고 합니다. `execve()`는 아래 순서로 hello를 시작합니다.

1. 커널이 hello의 헤더를 읽어 `PT_INTERP`의 동적 링커를 찾습니다.
2. 커널이 hello와 동적 링커를 함께 메모리에 올리고, 동적 링커부터 실행합니다.
3. 동적 링커가 `libc.so.6`을 찾아 메모리에 올리고, hello가 부르는 `puts()` 같은 함수를 glibc의 코드와 연결합니다.
4. 동적 링커가 hello의 시작 지점(`_start`)으로 넘어갑니다. 여기에는 C 라이브러리가 넣어 둔 준비 코드가 있고, 이 코드가 `main()`을 부릅니다.

정적 링킹한 파일에는 `PT_INTERP`가 없습니다. 커널은 1~3단계 없이 바로 `_start`부터 실행합니다. 동적 링커 경로는 아키텍처와 C 라이브러리마다 다릅니다.

| 아키텍처 | glibc 동적 링커 경로 |
|---|---|
| arm64 | `/lib/ld-linux-aarch64.so.1` |
| x86-64 | `/lib64/ld-linux-x86-64.so.2` |

셸에서 `./hello`를 입력한 뒤 실행이 시작되기까지를 링킹 방식별로 따라갑니다.

[인터랙티브: ./hello가 실행되기까지](../../docs/sim/os/program-execution.html)

### 실무에서 보이는 곳

**동적 링커가 없으면 실행 파일이 있어도 `execve()`가 ENOENT(파일 없음)로 실패합니다.** 커널이 `PT_INTERP`의 경로에서 파일을 찾지 못한 것인데, 메시지만 보면 실행 파일이 없는 것처럼 보입니다. glibc로 빌드한 파일을, musl이라는 다른 C 라이브러리를 쓰는 Alpine 이미지에서 실행할 때 자주 봅니다. 이때는 `readelf -l`로 동적 링커 경로를 확인하고, 그 경로에 파일이 있는지 봅니다. 해결 방법은 같은 C 라이브러리를 쓰는 이미지로 바꾸거나, 정적 링킹으로 다시 빌드하는 것입니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04와 Alpine 3.25 (Docker, aarch64)

`readelf -l`은 ELF 헤더의 정보를 출력합니다. `grep -o`는 일치한 부분만 출력하고, `/lib[^]]*`는 `/lib`로 시작해 `]` 앞까지를 뜻합니다.

```bash
readelf -l hello.out |
  grep -o '/lib[^]]*'
```

```text
/lib/ld-linux-aarch64.so.1
```

없는 동적 링커 경로를 넣어 빌드하면, 파일이 있어도 실행이 실패합니다. `-Wl,--dynamic-linker=$L`은 링크할 때 `PT_INTERP`에 `$L`의 경로를 적으라는 옵션입니다.

```bash
L=/lib/ld-missing.so.1
gcc hello.c -o bad.out \
  -Wl,--dynamic-linker=$L
bash -c './bad.out; echo "exit=$?"'
```

```text
bash: line 1: ./bad.out: cannot execute: required file not found
exit=127
```

bash는 실행할 파일을 찾지 못하면 종료 코드 127을 씁니다. `bad.out`은 있지만, 필요한 동적 링커 파일이 없습니다.

마지막으로 Alpine 컨테이너에서 [빌드와 링킹](build-linking.md)의 두 파일을 실행합니다. macOS 터미널에서 `hello.out`과 `hello-static.out`이 있는 폴더로 이동해 실행합니다. `-v "$PWD:/b"`는 지금 폴더를 컨테이너의 `/b`로 연결합니다. `2>&1`은 오류 메시지도 표준 출력으로 보내 출력 순서를 지킵니다.

```bash
C='/b/hello.out 2>&1; echo "exit=$?"'
S='/b/hello-static.out; echo "exit=$?"'
docker run --rm -v "$PWD:/b" \
  alpine:3.25 sh -c "$C; $S"
```

```text
sh: line 0: /b/hello.out: not found
exit=127
hello
exit=0
```

동적 링킹한 파일은 Alpine에 glibc 동적 링커가 없어 `not found`로 실패하고, 정적 링킹한 파일은 실행됩니다.

## 다음 이야기

이제 처음 질문에 답할 수 있습니다.

1. bash가 `fork()`로 자식을 만들고, 자식이 `execve()`로 hello를 메모리에 올립니다.
2. 동적 링커가 glibc를 연결한 뒤 `main()`이 실행됩니다.
3. `printf()`가 글자를 버퍼에 넣고, 줄바꿈을 만나 `write(1, "hello\n", 6)`을 부릅니다.
4. `svc` 명령으로 커널 모드에 들어가면, 커널이 1번 칸에 연결된 터미널로 글자를 보냅니다.

그동안 타이머 인터럽트는 CPU를 다른 프로세스와 나눠 쓰게 합니다. 다음 장 [프로세스](../02-process/README.md)는 실행 중인 hello, 곧 프로세스를 커널이 어떻게 관리하는지 다룹니다.

## 출처

- [execve(2)](https://man7.org/linux/man-pages/man2/execve.2.html)
- [ld.so(8)](https://man7.org/linux/man-pages/man8/ld.so.8.html)
- [elf(5)](https://man7.org/linux/man-pages/man5/elf.5.html)
- [Bash Reference Manual: Exit Status](https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html)
- [musl: Functional differences from glibc](https://wiki.musl-libc.org/functional-differences-from-glibc.html)
