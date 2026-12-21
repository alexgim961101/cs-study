# 프로세스 주소 공간

`task_struct`는 tick의 메모리 정보를 `mm_struct`로 가리킵니다. tick의 메모리에는 `main()`의 기계어, 변수 `i`, [printf와 출력 버퍼](../01-overview/stdio-buffer.md)에서 본 stdout 버퍼가 들어 있습니다. 이것들은 메모리의 어디에, 어떤 순서로 놓일까요?

> 주소 공간은 프로세스가 쓸 수 있는 메모리 주소의 범위입니다. 커널은 프로세스마다 주소 공간을 따로 주고, 그 안을 코드, 데이터, 힙, 스택 같은 영역으로 나눠 씁니다.

## 핵심

### 주소 공간은 쓰임새별 영역으로 나뉩니다

메모리는 바이트마다 번호가 붙어 있고, 이 번호를 주소라고 합니다. 프로세스는 주소로 메모리를 읽고 씁니다. 커널은 프로세스가 쓸 주소 범위를 쓰임새에 따라 여러 영역으로 나눕니다. 아래 그림은 아래쪽이 낮은 주소입니다.

![tick의 주소 공간](images/address-space.svg)

| 영역 | 들어 있는 것 | tick에서 |
|---|---|---|
| 코드 | 프로그램의 기계어 | `main()` |
| 데이터 | 전역 변수, `static` 변수 | tick.c에는 없음 |
| 힙 | 실행 중에 `malloc()`으로 받은 메모리 | stdout 버퍼 |
| 공유 라이브러리 | `libc.so.6` 같은 라이브러리의 코드와 데이터 | `printf()`, `sleep()` |
| 스택 | 함수의 지역 변수와 돌아갈 위치 | 변수 `i` |

코드와 데이터의 크기는 실행 파일을 보고 정해지지만, 힙과 스택은 실행 중에 커집니다. 힙은 `malloc()`이 메모리를 더 받으면 높은 주소 쪽으로 늘어날 수 있고, 스택은 함수를 부를 때마다 낮은 주소 쪽으로 늘어납니다. 스택에는 크기 한도가 있어서, 재귀 호출이 너무 깊어 한도를 넘으면 프로세스가 `SIGSEGV`(잘못된 메모리 접근) 시그널로 종료됩니다.

### 같은 주소도 프로세스마다 다른 메모리입니다

두 tick이 같은 주소에 값을 써도 서로의 값을 덮어쓰지 않습니다. 프로세스가 쓰는 주소는 실제 메모리 칩의 주소가 아니라 가상 주소이기 때문입니다. CPU와 커널은 프로세스마다 가상 주소를 서로 다른 실제 메모리(물리 메모리)로 바꿔 접근합니다. 그래서 커널이 따로 허락하지 않으면 한 프로세스가 다른 프로세스의 메모리를 읽을 수 없고, [운영체제의 역할](../01-overview/os-role.md)에서 본 보호가 이루어집니다. 이 변환은 [논리 주소와 MMU](../07-memory/address-mmu.md)에서 다룹니다.

커널은 프로그램을 실행할 때마다 영역의 시작 주소를 무작위로 정합니다. 공격자가 주소를 미리 알지 못하게 하려는 기능이고, ASLR(address space layout randomization)이라고 합니다.

### 실무에서 보이는 곳

스택 한도는 `ulimit -s`로 KiB 단위의 값을 봅니다. 실습 환경에서는 8192, 곧 8MiB였습니다. 재귀 함수가 깊어지는 입력에서만 프로그램이 `Segmentation fault`로 끝난다면 스택 한도를 먼저 의심합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`where.c`는 함수 `main`, 전역 변수 `count`, `malloc()`으로 받은 메모리, 지역 변수 `local`의 주소를 출력합니다. 출력한 뒤 `pause()`로 멈춰 있어, 그동안 주소 공간을 읽을 수 있습니다. 아래는 `main()`의 본문입니다.

```c
int local = 1;
int *p = malloc(sizeof(int));
printf("code  %p\n", (void *)main);
printf("data  %p\n", (void *)&count);
printf("heap  %p\n", (void *)p);
printf("stack %p\n", (void *)&local);
fflush(stdout);
pause();
```

`/proc/<PID>/maps`는 주소 공간의 영역 목록입니다. 한 줄이 길어서 `awk`로 `where`, `heap`, `stack`이 들어간 줄만 고르고, 시작 주소(첫 열의 앞 12자리), 권한, 이름만 출력합니다.

```bash
./where.out & P=$!
sleep 1
awk '/where|heap|stack/ {
  print substr($1, 1, 12), $2, $NF }' \
  /proc/$P/maps
```

```text
code  0xaaaae13d0958
data  0xaaaae13f0010
heap  0xaaab1b6fd2a0
stack 0xffffe6716c7c
aaaae13d0000 r-xp /work/where.out
aaaae13ef000 r--p /work/where.out
aaaae13f0000 rw-p /work/where.out
aaab1b6fd000 rw-p [heap]
ffffe66f7000 rw-p [stack]
```

- 권한의 `r`은 읽기, `w`는 쓰기, `x`는 실행이고, 끝의 `p`는 이 프로세스만 쓰는 영역이라는 뜻입니다. `r-xp` 영역이 코드이고, 실행 파일의 `rw-p` 영역이 데이터입니다. `r--p` 영역은 동적 링커가 값을 채운 뒤 읽기 전용으로 바꾼 데이터입니다.
- 코드, 데이터, 힙의 주소는 각각 해당 줄의 시작 주소 바로 위에 있습니다. 스택의 주소는 `[stack]` 시작 주소보다 약 127KiB 높습니다. 스택은 영역의 높은 쪽 끝에서 낮은 주소 쪽으로 쌓이기 때문입니다.
- 스택은 가장 높은 주소에 있습니다. 다시 실행하면 주소가 모두 바뀝니다(ASLR).

## 다음 이야기

bash는 tick을 실행할 때 `fork()`로 자기를 복제한 자식을 만듭니다. 복제한 자식은 bash와 같은 코드를 실행하는데, 어떻게 다른 일을 할까요? 그리고 bash의 주소 공간을 통째로 복사하면 느리지 않을까요? [fork와 exec](fork-exec.md)에서 이어집니다.

## 관련 주제

- [힙 메모리 할당](../08-virtual-memory/heap-allocation.md)

## 출처

- [OSTEP 13장 The Abstraction: Address Spaces](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-intro.pdf)
- [proc_pid_maps(5)](https://man7.org/linux/man-pages/man5/proc_pid_maps.5.html)
- [getrlimit(2) (RLIMIT_STACK)](https://man7.org/linux/man-pages/man2/getrlimit.2.html)
- [Documentation for /proc/sys/kernel/ (randomize_va_space)](https://docs.kernel.org/admin-guide/sysctl/kernel.html#randomize-va-space)
