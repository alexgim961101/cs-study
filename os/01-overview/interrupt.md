# 인터럽트와 예외

> CPU가 하던 일을 멈추고 커널의 처리 코드로 가게 만드는 사건입니다. 외부 장치가 보내면 인터럽트, 실행 중인 명령이 일으키면 예외입니다.

## 핵심

### 인터럽트와 예외의 차이

| 구분 | 인터럽트 | 예외 |
|---|---|---|
| 원인 | 장치, 타이머 | 실행 중인 명령 |
| 시점 | 비동기 | 동기 |
| 예 | 타이머 만료, 디스크 I/O 완료, 패킷 도착 | 페이지 폴트, x86-64 정수 0 나누기 |

arm64는 정수를 0으로 나눠도 예외 없이 0을 돌려줍니다.

인터럽트가 오면 CPU는 현재 상태를 저장하고 커널이 등록한 핸들러로 갑니다. 처리가 끝나면 중단된 코드로 돌아갑니다.

### top half와 bottom half

핸들러가 도는 동안 인터럽트가 막히므로 핸들러는 빨리 끝나야 합니다. 그래서 Linux는 처리를 둘로 나눕니다.

- top half: 장치에 응답하고 데이터를 버퍼로 옮긴 뒤 나머지 작업을 예약
- bottom half: 인터럽트를 켠 상태에서 나머지 작업을 처리. softirq, tasklet, workqueue가 있고, 이 중 잠들 수 있는 것은 프로세스 문맥에서 도는 workqueue

### 폴링과 NAPI

폴링은 CPU가 장치 상태를 반복해서 확인하는 방식입니다. 이벤트가 드물면 헛되이 확인하느라 CPU를 낭비하므로 인터럽트가 유리합니다. 반대로 패킷이 폭주하면 인터럽트만 처리하다 애플리케이션이 실행되지 못하는 livelock이 생길 수 있습니다.

Linux 네트워크 드라이버는 NAPI로 두 방식을 섞습니다. 첫 인터럽트 뒤 장치 인터럽트를 막고, 보통 `NET_RX` softirq에서 budget만큼씩 패킷을 폴링합니다. 처리할 패킷이 남지 않으면 인터럽트를 다시 켭니다.

### 실무에서 보이는 곳

| 위치 | 내용 |
|---|---|
| `/proc/interrupts` | IRQ별, CPU별 하드웨어 인터럽트 횟수 |
| `/proc/softirqs` | 종류별, CPU별 softirq 횟수 |
| `top`의 `hi`, `si` | 인터럽트 처리에 쓴 CPU 시간 |
| `/proc/irq/<IRQ>/smp_affinity_list` | 그 인터럽트를 받을 수 있는 CPU |

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker Desktop, aarch64). CPU0과 CPU1 열, 일부 줄만 남깁니다.

```bash
awk 'NR==1 {print "IRQ", $1, $2; next}
  $NF ~ /arch_timer|virtio[02]$/ {print $1, $2, $3, $NF}' \
  /proc/interrupts
awk 'NR==1 {print "TYPE", $1, $2; next}
  /^ *(TIMER|NET_RX|BLOCK):/ {print $1, $2, $3}' /proc/softirqs
```

```text
IRQ CPU0 CPU1
11: 126573 121505 arch_timer
14: 107104 0 virtio0
16: 149757 0 virtio2
TYPE CPU0 CPU1
TIMER: 28152 24171
NET_RX: 105048 7604
BLOCK: 150924 0
```

타이머 인터럽트는 CPU마다 고르게 왔지만, 장치(`virtio`) 인터럽트와 `NET_RX`, `BLOCK` softirq는 CPU0에 몰려 있습니다. 이름과 형식은 아키텍처마다 다릅니다.

## 관련 주제

- [사용자 모드와 커널 모드](user-kernel-mode.md)
- [I/O 방식(폴링, 인터럽트, DMA)](../11-storage/io-methods.md)

## 출처

- [OSTEP 36장 I/O Devices](https://pages.cs.wisc.edu/~remzi/OSTEP/file-devices.pdf)
- [Linux Device Drivers 3판 10장 Interrupt Handling](https://static.lwn.net/images/pdf/LDD3/ch10.pdf)
- [Unreliable Guide To Hacking The Linux Kernel](https://docs.kernel.org/kernel-hacking/hacking.html)
- [NAPI](https://docs.kernel.org/networking/napi.html)
- [SMP IRQ affinity](https://docs.kernel.org/core-api/irq/irq-affinity.html)
- [proc_interrupts(5)](https://man7.org/linux/man-pages/man5/proc_interrupts.5.html)
