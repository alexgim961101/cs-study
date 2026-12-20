# 인터럽트 처리와 폴링

장치가 인터럽트를 보내면 CPU는 하던 일을 멈추고 핸들러를 실행합니다. 그런데 서버의 네트워크 카드에는 패킷(네트워크로 오가는 데이터 묶음)이 1초에 수십만 개씩 도착하기도 합니다. 패킷마다 인터럽트가 오면 CPU는 핸들러만 실행하다가 hello 같은 프로그램을 실행하지 못할 수 있습니다. Linux는 이 문제를 어떻게 피할까요?

> Linux는 인터럽트 처리를 급한 일과 나머지 일로 나눠 핸들러를 짧게 끝냅니다. 장치가 아주 바쁠 때는 인터럽트 대신, CPU가 장치를 직접 확인하는 폴링으로 바꿉니다.

## 핵심

### 핸들러는 급한 일만 하고 나머지는 미룹니다

Linux에서 인터럽트 핸들러가 실행되는 동안 그 CPU는 다른 인터럽트를 받지 않습니다. 핸들러가 길어지면 그동안 다른 장치가 보낸 신호를 늦게 처리하게 됩니다. 그래서 Linux는 처리를 두 단계로 나눕니다.

| 단계 | 하는 일 | 다른 인터럽트 |
|---|---|---|
| top half | 장치에 응답하고, 데이터를 커널 메모리로 옮기고, 나머지 일을 예약 | 받지 않음 |
| bottom half | 예약된 나머지 일을 처리. 예를 들어 패킷을 해석해 받을 프로그램에 전달 | 받음 |

top half는 핸들러 자체입니다. bottom half를 처리하는 방법은 여러 가지인데, 가장 많이 쓰는 것은 softirq입니다. softirq는 커널이 종류별로 정해 둔 미룬 작업입니다. 받은 패킷 처리는 `NET_RX`, 디스크 작업 완료 처리는 `BLOCK`, 타이머 작업은 `TIMER`입니다. softirq는 보통 top half를 실행한 그 CPU에서 이어서 실행됩니다.

softirq는 실행 도중에 무언가를 기다리며 멈출 수 없습니다. 기다려야 하는 작업은 workqueue로 보냅니다. workqueue의 작업은 커널 스레드(커널 안에서 프로세스처럼 스케줄되는 실행 흐름)에서 실행되므로, 기다리는 동안 CPU를 다른 프로세스에 내줄 수 있습니다.

### 패킷이 몰리면 폴링으로 바꿉니다

CPU가 장치의 상태를 반복해서 확인하는 방식을 폴링이라고 합니다. 인터럽트와 폴링은 유리한 때가 반대입니다.

| 방식 | 유리한 때 | 약점 |
|---|---|---|
| 인터럽트 | 이벤트가 드물 때. 이벤트가 없으면 CPU가 다른 일을 함 | 이벤트가 몰리면 인터럽트 처리에 CPU를 다 써서 프로그램이 실행되지 못함 |
| 폴링 | 이벤트가 몰릴 때. 한 번 확인할 때 여러 개를 처리함 | 이벤트가 드물면 빈 확인에 CPU를 씀 |

인터럽트 처리에 CPU를 다 써서 프로그램이 멈추는 상태를 livelock이라고 합니다. Linux 네트워크 드라이버는 NAPI라는 방식으로 두 방식을 섞어 livelock을 피합니다.

1. 첫 패킷이 도착하면 인터럽트가 옵니다.
2. top half가 네트워크 카드의 인터럽트를 끄고 `NET_RX` softirq를 예약합니다.
3. `NET_RX` softirq가 카드에 쌓인 패킷을 정해진 개수(budget)까지 꺼내 처리합니다. 그동안 패킷이 더 와도 인터럽트는 오지 않습니다. 패킷이 남으면 다음 차례에 이어서 폴링합니다.
4. 남은 패킷이 없으면 카드의 인터럽트를 다시 켭니다.

[인터랙티브: 패킷이 몰릴 때](../../docs/sim/os/packet-flood.html)

### 실무에서 보이는 곳

| 위치 | 내용 |
|---|---|
| `/proc/softirqs` | 종류별, CPU별 softirq 실행 횟수 |
| `top`의 `hi`, `si` | top half(`hi`)와 softirq(`si`)를 처리하는 데 쓴 CPU 시간 비율 |
| `/proc/irq/<IRQ>/smp_affinity_list` | 그 인터럽트를 받을 수 있는 CPU 목록. 바꾸면 인터럽트를 여러 CPU로 나눌 수 있음 |

`si`가 CPU 하나에서만 높으면, 장치 인터럽트와 그 뒤의 softirq가 그 CPU에 몰린 것은 아닌지 확인합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker Desktop, aarch64)

`/proc/softirqs`에서 `TIMER`, `NET_RX`, `BLOCK` 줄의 CPU0, CPU1 횟수만 출력합니다. `/^ *(TIMER|NET_RX|BLOCK):/`은 줄이 공백 뒤에 세 이름 가운데 하나로 시작한다는 뜻입니다.

```bash
awk 'NR==1 {print "TYPE", $1, $2; next}
  /^ *(TIMER|NET_RX|BLOCK):/ {
    print $1, $2, $3 }' /proc/softirqs
```

```text
TYPE CPU0 CPU1
TIMER: 190730 157885
NET_RX: 401374 36338
BLOCK: 393977 0
```

`TIMER`는 CPU마다 비슷하지만 `NET_RX`와 `BLOCK`은 CPU0에 몰려 있습니다. [인터럽트와 예외](interrupt.md)의 실습에서 네트워크 장치와 디스크의 인터럽트를 모두 CPU0이 받았고, softirq는 top half를 실행한 CPU에서 이어서 실행되기 때문입니다.

## 다음 이야기

인터럽트와 예외는 프로그램이 원하지 않아도 일어납니다. 남은 길은 프로그램이 스스로 커널에 일을 부탁하는 시스템 콜입니다. hello의 `write(1, "hello\n", 6)`은 어떻게 커널까지 전달되고, 결과는 어떻게 돌아올까요? [시스템 콜](system-call.md)에서 이어집니다.

## 관련 주제

- [I/O 방식(폴링, 인터럽트, DMA)](../11-storage/io-methods.md)

## 출처

- [Linux Device Drivers 3판 10장 Interrupt Handling](https://static.lwn.net/images/pdf/LDD3/ch10.pdf)
- [Unreliable Guide To Hacking The Linux Kernel](https://docs.kernel.org/kernel-hacking/hacking.html)
- [NAPI](https://docs.kernel.org/networking/napi.html)
- [Mogul, Ramakrishnan, Eliminating Receive Livelock in an Interrupt-driven Kernel](https://www.usenix.org/legacy/publications/library/proceedings/sd96/mogul.html)
- [SMP IRQ affinity](https://docs.kernel.org/core-api/irq/irq-affinity.html)
- [top(1)](https://man7.org/linux/man-pages/man1/top.1.html)
