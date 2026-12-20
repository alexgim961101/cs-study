# 빌드와 링킹

hello는 처음에 `hello.c`라는 C 소스 파일이었습니다. CPU는 C 코드를 읽지 못하고, 숫자로 된 명령인 기계어만 실행합니다. 그리고 `hello.c`에는 `printf()`를 부르는 줄만 있고 `printf()`의 코드는 없습니다. `hello.c`는 어떻게 실행 파일이 되고, `printf()`의 코드는 어디에서 올까요?

> 빌드는 소스 코드를 CPU가 실행할 수 있는 실행 파일로 바꾸는 과정입니다. 빌드의 마지막 단계인 링킹은 프로그램의 코드와 라이브러리의 코드를 이어 붙입니다.

## 핵심

### gcc는 네 단계로 실행 파일을 만듭니다

`gcc hello.c -o hello.out` 한 줄은 안에서 네 단계를 거칩니다.

![gcc 빌드 4단계](images/build-pipeline.svg)

전처리는 `#include`가 가리키는 파일의 내용을 붙여 넣습니다. 컴파일은 C 코드를 어셈블리로 바꿉니다. 어셈블리는 기계어 명령을 `mov`, `svc` 같은 이름으로 적은 언어입니다. 어셈블은 어셈블리를 기계어로 바꿔 목적 파일(`.o`)을 만들고, 링크는 목적 파일과 라이브러리를 이어 붙여 실행 파일을 만듭니다. Linux의 목적 파일과 실행 파일은 ELF라는 형식을 따릅니다.

### 링크가 printf()의 자리를 채웁니다

`hello.o`에는 `main()`의 기계어만 있습니다. `printf()`를 부르는 자리에는 "이 이름의 함수가 필요하다"는 표시만 남아 있고, 이 표시를 채우는 일이 링크입니다. `printf()`의 코드는 C 라이브러리 glibc에 들어 있습니다. 라이브러리는 여러 프로그램이 함께 쓰는 함수를 모아 둔 파일입니다. 라이브러리를 이어 붙이는 방법은 두 가지입니다.

| 구분 | 정적 링킹 | 동적 링킹 |
|---|---|---|
| 라이브러리 코드 | 빌드할 때 실행 파일 안에 복사 | 실행 파일에는 필요한 라이브러리 이름만 적고, 실행할 때 연결 |
| 실행 파일 크기 | 큼 | 작음 |
| 실행할 때 필요한 것 | 실행 파일만 | 공유 라이브러리 파일(`.so`)과 동적 링커 |
| 라이브러리를 고칠 때 | 프로그램마다 다시 빌드 | 라이브러리 파일만 바꾸면 모든 프로그램에 적용 |
| 메모리 | 프로그램마다 라이브러리 코드를 따로 올림 | 여러 프로세스가 같은 라이브러리 코드를 물리 메모리에서 함께 씀 |

동적 링킹에서 실행할 때 라이브러리를 찾아 연결하는 프로그램을 동적 링커라고 합니다. gcc는 따로 지정하지 않으면 동적 링킹을 씁니다.

### 실무에서 보이는 곳

- `ldd`는 실행 파일에 필요한 공유 라이브러리 목록을 보여 줍니다. 다만 대상 파일을 실행할 수도 있으므로 믿을 수 없는 파일에는 읽기만 하는 `readelf -d`를 씁니다.
- glibc에 보안 패치가 나오면, 동적 링킹한 프로그램은 glibc만 업데이트하고 프로그램을 다시 시작하면 적용됩니다. 정적 링킹한 프로그램은 다시 빌드해야 합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

네 단계를 하나씩 실행합니다. `-E`는 전처리, `-S`는 컴파일, `-c`는 어셈블까지만 하고 멈추는 옵션이고, 옵션이 없는 마지막 줄이 링크입니다. `wc -l`은 파일의 줄 수를 셉니다.

```bash
gcc -E hello.c -o hello.i
gcc -S hello.i
gcc -c hello.s
gcc hello.o -o hello.out
wc -l < hello.i
```

```text
823
```

6줄짜리 `hello.c`가 전처리 뒤 823줄이 되었습니다. `#include <stdio.h>`가 가리키는 헤더 파일(함수 선언을 모아 둔 파일)의 내용이 붙었기 때문입니다.

`grep -w bl`은 어셈블리에서 함수를 부르는 arm64 명령 `bl` 줄을 찾습니다. `nm`은 목적 파일에 적힌 함수 이름 목록을 출력합니다.

```bash
grep -w bl hello.s
nm hello.o
```

```text
	bl	puts
0000000000000000 T main
                 U puts
```

- `printf()`가 아니라 `puts()`(문자열을 출력하고 줄을 바꾸는 함수)를 부릅니다. 줄바꿈으로 끝나는 문자열만 출력하는 `printf()`를 gcc가 같은 일을 하는 `puts()`로 바꿨기 때문입니다.
- `T`는 이 파일 안에 코드가 있다는 뜻이고, `U`는 링크할 때 다른 곳에서 찾아야 한다는 뜻입니다.

`-static`으로 정적 링킹한 파일을 만들어 비교합니다. `ls -l`의 다섯째 열은 파일 크기(바이트)입니다. `ldd`가 출력한 줄에서는 `awk`로 첫 열(라이브러리 이름)만 남깁니다.

```bash
gcc -static hello.c -o hello-static.out
ls -l hello.out hello-static.out |
  awk '{print $5, $9}'
ldd hello.out | awk '{print $1}'
ldd hello-static.out
```

```text
705480 hello-static.out
70312 hello.out
linux-vdso.so.1
libc.so.6
/lib/ld-linux-aarch64.so.1
	not a dynamic executable
```

- 정적 링킹한 파일이 10배쯤 큽니다. glibc의 코드가 들어갔기 때문입니다.
- 동적 링킹한 파일은 glibc(`libc.so.6`)와 동적 링커(`/lib/ld-linux-aarch64.so.1`)가 있어야 실행됩니다. `linux-vdso.so.1`은 [시스템 콜의 비용](syscall-cost.md)의 vDSO로, 파일이 아니라 커널이 넣어 주는 코드입니다.
- 정적 링킹한 파일은 동적 링킹한 실행 파일이 아니라는 메시지가 나옵니다.

## 다음 이야기

이제 디스크에 실행 파일이 있습니다. 터미널에 `./hello`를 입력하면, 셸은 이 파일을 어떻게 프로세스로 만들어 실행할까요? [프로그램 실행 과정](program-execution.md)에서 이어집니다.

## 출처

- [GCC Overall Options](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html)
- [nm, GNU Binutils](https://sourceware.org/binutils/docs/binutils/nm.html)
- [ld.so(8)](https://man7.org/linux/man-pages/man8/ld.so.8.html)
- [ldd(1)](https://man7.org/linux/man-pages/man1/ldd.1.html)
- [elf(5)](https://man7.org/linux/man-pages/man5/elf.5.html)
- [Ulrich Drepper, How To Write Shared Libraries](https://www.akkadia.org/drepper/dsohowto.pdf)
