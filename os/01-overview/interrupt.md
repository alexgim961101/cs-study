# 인터럽트와 예외

CPU가 사용자 모드에서 커널 모드로 바뀌는 길은 시스템 콜, 인터럽트, 예외 세 가지입니다. 이 가운데 인터럽트와 예외는 hello가 부르지 않아도 일어납니다. hello가 계산하는 동안에도 타이머는 신호를 보내고, 네트워크 카드에는 데이터가 도착합니다. 두 사건은 무엇이 다르고, 처리가 끝나면 CPU는 어디로 돌아갈까요?

> 인터럽트와 예외는 CPU가 하던 일을 멈추고 커널 코드를 실행하게 만드는 사건입니다. 장치가 알리면 인터럽트, 실행 중인 명령이 일으키면 예외입니다.

## 핵심

### 인터럽트는 장치가, 예외는 명령이 일으킵니다

인터럽트는 타이머, 디스크, 네트워크 카드 같은 장치가 CPU에 보내는 신호입니다. 장치는 프로그램이 어떤 명령을 실행하든 상관없이 일이 생기면 신호를 보냅니다. 그래서 같은 프로그램을 다시 실행해도 인터럽트가 오는 시점은 매번 다릅니다. 이런 성질을 비동기라고 합니다.

예외는 실행 중인 명령 때문에 생깁니다. [사용자 모드와 커널 모드](user-kernel-mode.md)에서 본 커널 메모리 접근이 예입니다. 같은 프로그램을 같은 입력으로 다시 실행하면 같은 명령에서 다시 생기므로 동기라고 합니다. 시스템 콜 명령 `svc`도 CPU 입장에서는 프로그램이 일부러 일으키는 예외입니다.

가장 자주 일어나는 예외는 페이지 폴트입니다. 커널은 메모리를 페이지라는 일정한 크기(보통 4KiB)로 나눠 관리합니다. 프로세스가 메모리를 받아도, 커널은 그 페이지에 처음 접근할 때 실제 메모리를 연결합니다. 아직 실제 메모리가 없는 페이지에 접근하면 CPU가 페이지 폴트 예외를 일으키고, 커널이 그때 메모리를 연결합니다.

| 구분 | 인터럽트 | 예외 |
|---|---|---|
| 일으키는 것 | 장치 | 실행 중인 명령 |
| 오는 시점 | 아무 때나 (비동기) | 그 명령을 실행할 때 (동기) |
| 예 | 타이머, 디스크 작업 완료, 데이터 도착 | 페이지 폴트, 커널 메모리 접근, `svc` |

### 처리한 뒤 돌아가는 곳이 다릅니다

어느 사건이든 CPU는 먼저 실행하던 위치와 계산 중이던 값을 저장하고, 커널 모드로 바꿔 진입점으로 갑니다. 진입점은 사건에 맞는 처리 코드, 곧 핸들러를 부릅니다. 핸들러가 끝나면 저장한 값을 되살리는데, 다시 실행할 위치는 사건마다 다릅니다.

| 사건 | 핸들러가 끝난 뒤 |
|---|---|
| 인터럽트 | 멈췄던 다음 명령부터 이어서 실행 |
| 페이지 폴트 | 메모리를 연결한 뒤 예외를 일으킨 그 명령을 다시 실행 |
| 커널 메모리 접근 | 고칠 수 없으므로 시그널을 보내 프로세스를 종료 |
| `svc` (시스템 콜) | 요청을 처리한 뒤 `svc` 다음 명령부터 실행 |

인터럽트와 페이지 폴트가 일어나도 hello는 그 사실을 알지 못하고 이어서 실행됩니다. 사건마다 CPU와 커널이 하는 일을 따라가 봅니다.

[인터랙티브: 무엇이 CPU를 멈추나](../../docs/sim/os/interrupt.html)

### 실무에서 보이는 곳

Linux는 인터럽트를 보내는 장치마다 번호(IRQ)를 붙이고, `/proc/interrupts`에서 IRQ별, CPU별로 받은 횟수를 보여 줍니다. 장치 인터럽트가 CPU 하나에 몰리면 그 CPU만 바빠지므로, 서버에서는 이 파일로 인터럽트가 고르게 나뉘는지 봅니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker Desktop, aarch64)

이 가상 머신에는 CPU가 8개 있어 `/proc/interrupts`의 줄이 깁니다. `awk`로 첫 줄(`NR==1`)에서는 CPU0, CPU1 이름만 출력하고, 마지막 열(`$NF`)이 장치 이름과 맞는 줄에서는 IRQ 번호, CPU0과 CPU1의 횟수, 장치 이름만 출력합니다. `arch_timer`는 타이머, `virtio0`은 네트워크 장치, `virtio2`는 디스크입니다.

```bash
awk 'NR==1 {print "IRQ", $1, $2; next}
  $NF ~ /arch_timer|virtio[02]$/ {
    print $1, $2, $3, $NF }' \
  /proc/interrupts
```

```text
IRQ CPU0 CPU1
11: 750091 697981 arch_timer
14: 404677 0 virtio0
16: 394161 0 virtio2
```

타이머는 CPU마다 따로 인터럽트를 보내므로 CPU0과 CPU1의 횟수가 모두 큽니다. 네트워크와 디스크의 인터럽트는 모두 CPU0이 받았습니다.

이번에는 1초 동안 CPU0에 온 타이머 인터럽트를 셉니다. [시분할과 타이머 인터럽트](time-sharing.md)의 무한 루프로 CPU0을 계속 바쁘게 해 두고, 1초 간격으로 횟수를 두 번 읽어 뺍니다. `$(...)`는 명령의 출력을 변수에 넣고, `$((b - a))`는 뺄셈을 계산합니다.

```bash
taskset -c 0 \
  sh -c 'while :; do :; done' &
sleep 1
a=$(awk '/arch_timer/ {print $2}' \
  /proc/interrupts)
sleep 1
b=$(awk '/arch_timer/ {print $2}' \
  /proc/interrupts)
echo $((b - a))
kill $!
```

```text
1012
```

CPU0이 일하는 동안 타이머 인터럽트가 1초에 약 1000번, 곧 1밀리초마다 왔습니다. 무한 루프 없이 같은 방법으로 재면 5번이었습니다. CPU가 쉬는 동안에는 커널이 타이머 인터럽트를 줄이기 때문입니다.

## 다음 이야기

서버의 네트워크 카드에는 데이터가 1초에 수십만 번 도착하기도 합니다. 그때마다 인터럽트가 오면 CPU는 hello 같은 프로그램을 실행할 수 있을까요? [인터럽트 처리와 폴링](interrupt-handling.md)에서 이어집니다.

## 관련 주제

- [페이지 폴트](../08-virtual-memory/page-fault.md)

## 출처

- [OSTEP 6장 Mechanism: Limited Direct Execution](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf)
- [OSTEP 21장 Beyond Physical Memory: Mechanisms](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf)
- [Linux Device Drivers 3판 10장 Interrupt Handling](https://static.lwn.net/images/pdf/LDD3/ch10.pdf)
- [proc_interrupts(5)](https://man7.org/linux/man-pages/man5/proc_interrupts.5.html)
- [NO_HZ: Reducing Scheduling-Clock Ticks](https://docs.kernel.org/timers/no_hz.html)
