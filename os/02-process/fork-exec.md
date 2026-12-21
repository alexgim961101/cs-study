# fork와 exec

[프로그램 실행 과정](../01-overview/program-execution.md)에서 bash는 `fork()`로 자기를 복제한 자식을 만들고, 자식이 `execve()`로 hello를 실행했습니다. tick도 같은 방법으로 실행됩니다. 그런데 `fork()` 직후의 부모와 자식은 같은 코드를 실행합니다. 둘은 어떻게 서로 다른 일을 할까요? 그리고 bash의 주소 공간을 통째로 복사하면 느리지 않을까요?

> `fork()`는 부른 프로세스를 복제해 자식 프로세스를 만드는 시스템 콜이고, 부모와 자식에서 한 번씩 모두 두 번 돌아옵니다. `execve()`(줄여서 exec)는 프로세스의 주소 공간을 새 프로그램으로 바꾸는 시스템 콜입니다.

## 핵심

### fork()의 반환값으로 부모와 자식이 갈라집니다

`fork()`가 성공하면 부모와 자식은 모두 `fork()`가 돌아온 지점부터 실행합니다. 자식은 `main()`의 처음부터 다시 실행하지 않습니다. 둘을 구분하는 것은 반환값입니다.

| 받는 쪽 | 반환값 |
|---|---|
| 부모 | 자식의 PID |
| 자식 | 0 |
| 실패했을 때의 부모 | -1. 자식은 만들어지지 않음 |

부모는 나중에 자식이 끝나기를 기다리거나 자식에게 알림을 보내려면 자식의 PID가 필요합니다. 자식은 `getppid()`로 부모의 PID를 알 수 있으므로 0을 받습니다. 그래서 코드는 보통 `if (pid == 0)`으로 자식이 할 일을 나눕니다.

### 주소 공간은 쓸 때 복사합니다

자식은 부모의 주소 공간을 복사해 받습니다. 그래서 `fork()` 뒤에 자식이 변수를 바꿔도 부모의 변수는 그대로입니다. 그런데 `fork()`할 때마다 메모리 전체를 복사하면 오래 걸리고, bash의 자식처럼 곧바로 `execve()`를 부르면 복사한 메모리를 바로 버리게 됩니다.

그래서 Linux는 copy-on-write(쓸 때 복사) 방식을 씁니다. `fork()` 직후 부모와 자식은 같은 물리 메모리를 함께 가리키고, 커널은 이 메모리를 읽기만 할 수 있게 표시해 둡니다. [인터럽트와 예외](../01-overview/interrupt.md)에서 본 페이지 폴트는 아직 실제 메모리가 없는 페이지뿐 아니라, 읽기만 할 수 있게 표시한 페이지에 쓰려고 할 때도 일어납니다. 그래서 둘 중 하나가 쓰려고 하면 페이지 폴트가 일어나고, 커널은 그때 쓰려는 페이지(보통 4KiB) 하나만 복사해 따로 줍니다.

[인터랙티브: fork는 두 번 돌아옵니다](../../docs/sim/os/fork.html)

### execve()는 주소 공간만 바꿉니다

`execve()`는 코드, 데이터, 힙, 스택을 모두 버리고 새 프로그램의 것으로 채웁니다. 하지만 `task_struct`에 적힌 정보는 대부분 남습니다. PID와 PPID, fd 표, 현재 작업 폴더가 그대로이므로, bash가 자식에서 바꿔 둔 fd 1번 칸이 tick에 그대로 이어집니다.

### 실무에서 보이는 곳

`cd`는 실행 파일이 아니라 bash 안에 들어 있는 명령(내장 명령)입니다. 현재 작업 폴더는 프로세스마다 따로 있으므로, `cd`를 자식 프로세스로 실행하면 자식의 폴더만 바뀌고 bash의 폴더는 그대로이기 때문입니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`fork.c`는 전역 변수 `x = 1`을 두고 `fork()`를 부릅니다. 자식은 `x`를 2로 바꾸고, 부모는 `wait(NULL)`로 자식이 끝나기를 기다린 뒤 출력합니다. 둘 다 `fork()`의 반환값, `x`의 값, `x`의 주소(`%p`)를 출력합니다. 아래는 `main()`의 본문입니다.

```c
pid_t pid = fork();
if (pid == 0) {
    x = 2;
    printf("child ret=%d x=%d &x=%p\n",
           pid, x, (void *)&x);
    return 0;
}
wait(NULL);
printf("parent ret=%d x=%d &x=%p\n",
       pid, x, (void *)&x);
```

```bash
./fork.out
```

```text
child ret=0 x=2 &x=0xaaaad4870010
parent ret=7 x=1 &x=0xaaaad4870010
```

자식은 0을, 부모는 자식의 PID를 받았습니다. `x`의 주소는 같은데 값은 다릅니다. 자식이 `x`를 쓸 때 커널이 그 페이지를 복사해, 두 프로세스의 같은 주소가 서로 다른 물리 메모리를 가리키게 되었기 때문입니다.

`bash -c`는 새 bash 프로세스로 명령을 실행합니다. 그 안에서 `cd`로 폴더를 바꾼 뒤, 원래 셸의 폴더를 확인합니다. `pwd`는 현재 작업 폴더를 출력합니다.

```bash
pwd
bash -c 'cd /tmp; pwd'
pwd
```

```text
/work
/tmp
/work
```

자식 bash의 폴더만 `/tmp`로 바뀌었고, 원래 셸은 그대로 `/work`에 있습니다.

## 다음 이야기

`fork()` 뒤 부모와 자식은 메모리가 따로입니다. 그렇다면 `./tick | head -3`처럼 tick의 출력을 다른 프로세스에 넘길 때, 데이터는 어떤 길로 갈까요? [파이프](pipe.md)에서 이어집니다.

## 관련 주제

- [Copy-on-Write](../08-virtual-memory/copy-on-write.md)
- [페이지 폴트](../08-virtual-memory/page-fault.md)

## 출처

- [fork(2)](https://man7.org/linux/man-pages/man2/fork.2.html)
- [execve(2)](https://man7.org/linux/man-pages/man2/execve.2.html)
- [OSTEP 5장 Interlude: Process API](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf)
- [Bash Reference Manual: Bourne Shell Builtins](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html)
