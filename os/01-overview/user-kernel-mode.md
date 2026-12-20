# 사용자 모드와 커널 모드

모놀리식 커널에서는 드라이버도 커널 모드로 실행됩니다. hello와 커널은 같은 CPU에서 번갈아 실행되는데, hello는 커널 메모리를 고치거나 장치를 직접 다루지 못합니다. 이것을 막는 것은 CPU입니다.

> 사용자 모드와 커널 모드는 CPU가 명령을 실행할 때 구분하는 권한 단계입니다. 커널은 커널 모드에서, hello 같은 프로그램은 권한이 적은 사용자 모드에서 실행됩니다.

## 핵심

### CPU는 명령을 실행하기 전에 지금 모드를 확인합니다

CPU는 지금 어느 모드로 실행 중인지 CPU 안에 기록해 둡니다. 그리고 명령을 실행하거나 메모리에 접근할 때마다 지금 모드에서 허용되는 일인지 확인합니다. 커널 모드에서만 실행할 수 있는 명령을 특권 명령이라고 합니다. 메모리도 주소 범위마다 사용자 모드에서 접근할 수 있는지가 정해져 있고, 커널 메모리는 사용자 모드에서 접근할 수 없습니다.

| 사용자 모드에서 막는 동작 | 막지 않으면 생기는 일 |
|---|---|
| 인터럽트 끄기 | 타이머 인터럽트가 오지 않아 프로그램 하나가 CPU를 독점함 |
| 장치 직접 다루기 | 다른 프로세스가 디스크에 쓴 데이터를 덮어씀 |
| 커널 메모리 읽고 쓰기 | fd 표 같은 커널 자료를 고치거나 다른 프로세스의 데이터를 엿봄 |
| 모드를 직접 바꾸기 | 자기 코드를 커널 모드로 실행함 |

사용자 모드에서 막는 동작을 실행하면 CPU는 그 명령을 실행하지 않고 예외를 일으킵니다. 예외는 실행 중인 명령 때문에 CPU가 하던 일을 멈추고 커널 코드로 넘어가는 사건입니다. 커널은 그 프로세스에 시그널을 보냅니다. 시그널은 커널이 프로세스에 보내는 알림이고, 이런 시그널을 처리하는 코드가 없으면 프로세스는 종료됩니다. 커널과 다른 프로세스는 그대로 실행됩니다.

명령을 하나씩 골라 CPU가 어떻게 판단하는지 확인해 봅니다.

[인터랙티브: 이 명령을 실행할 수 있을까](../../docs/sim/os/privilege.html)

### 커널 모드로 들어가는 길은 세 가지뿐입니다

그렇다면 hello가 출력을 부탁하려면 어떻게 커널 모드로 들어갈까요? 사용자 모드에서 커널 모드로 바뀌는 때는 아래 그림의 세 가지뿐입니다.

![커널로 들어가는 세 경로](images/kernel-entry.svg)

어느 길로 들어오든 CPU는 커널이 부팅할 때(컴퓨터가 켜질 때) 등록해 둔 주소로만 갑니다. 이 주소를 진입점이라고 합니다. 진입점의 커널 코드가 왜 들어왔는지 확인하고 처리합니다. 그래서 프로그램이 커널 함수의 주소를 알아내 그 주소로 바로 점프해도 커널 코드는 실행되지 않고 예외가 납니다.

CPU 설계의 종류를 아키텍처라고 합니다. Apple 실리콘 Mac과 휴대폰은 arm64(Linux에서는 aarch64라고도 부름)를, 많은 PC와 서버는 x86-64를 씁니다. 모드를 나누는 방식은 같지만 명령 이름이 다릅니다. 예를 들어 시스템 콜 명령은 arm64에서 `svc`, x86-64에서 `syscall`입니다. 이 장의 실습은 arm64에서 실행합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

사용자 모드에서 막는 동작을 직접 실행해 봅니다. `irqoff.c`는 인터럽트를 끄는 arm64 특권 명령 `msr daifset, #2`를 실행합니다. `asm`은 C 코드 안에 CPU 명령을 직접 적는 문법입니다.

```c
int main(void) {
    // 인터럽트를 끄는 arm64 특권 명령
    asm volatile("msr daifset, #2");
    return 0;
}
```

`kjump.c`는 커널 메모리의 주소를 함수 주소로 여기고 호출합니다. aarch64 Linux에서 커널 메모리는 `0xffff000000000000`부터 시작하는 가장 높은 주소 범위에 있습니다.

```c
typedef void (*fn)(void);

int main(void) {
    fn f = (fn)0xffff800080000000UL;
    f();
    return 0;
}
```

`bash -c '...'`는 따옴표 안의 명령을 새 bash로 실행합니다. 프로그램이 시그널로 종료되면 이 bash가 그 프로세스의 PID(18, 20)와 시그널 이름을 출력합니다. `$?`에는 바로 앞 명령의 종료 코드가 들어 있습니다.

```bash
gcc irqoff.c -o irqoff.out
gcc kjump.c -o kjump.out
bash -c './irqoff.out; echo "exit=$?"'
bash -c './kjump.out; echo "exit=$?"'
```

```text
bash: line 1:    18 Illegal instruction     ./irqoff.out
exit=132
bash: line 1:    20 Segmentation fault      ./kjump.out
exit=139
```

| 프로그램 | 결과 |
|---|---|
| `irqoff.out` | 특권 명령이라 예외가 나고, 커널이 `SIGILL`(잘못된 명령, 4번 시그널)을 보내 종료 |
| `kjump.out` | 커널 메모리라 명령을 가져오지 못해 예외가 나고, `SIGSEGV`(잘못된 메모리 접근, 11번 시그널)로 종료 |

셸은 시그널로 끝난 프로세스의 종료 코드를 128 + 시그널 번호로 알려 줍니다. 132는 128 + 4, 139는 128 + 11입니다. 두 경우 모두 프로그램만 종료되고, 커널과 셸은 계속 실행됩니다.

## 다음 이야기

세 길 가운데 인터럽트와 예외는 hello가 부르지 않아도 CPU를 커널로 데려갑니다. [시분할과 타이머 인터럽트](time-sharing.md)의 타이머 인터럽트도 그중 하나입니다. 인터럽트와 예외는 무엇이 다르고, 처리가 끝나면 CPU는 어디로 돌아갈까요? [인터럽트와 예외](interrupt.md)에서 이어집니다.

## 관련 주제

- [시그널](../02-process/signal.md)

## 출처

- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [Memory Layout on AArch64 Linux](https://docs.kernel.org/arch/arm64/memory.html)
- [syscall(2)](https://man7.org/linux/man-pages/man2/syscall.2.html)
- [signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html)
- [Bash Reference Manual: Exit Status](https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html)
