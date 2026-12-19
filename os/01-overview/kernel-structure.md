# 커널 구조와 커널 모듈

hello의 출력 요청은 결국 터미널 드라이버까지 내려갑니다. 드라이버는 커널 안에 둬야 할까요, 밖에 둬야 할까요?

> 커널 구조는 어떤 기능을 커널 모드에서 실행할지 정한 설계입니다. Linux는 모놀리식 커널이고, 커널 모듈로 실행 중에 기능을 더하거나 뺍니다.

## 핵심

### 모놀리식 커널과 마이크로커널

| 구분 | 모놀리식 | 마이크로커널 |
|---|---|---|
| 커널 안 | 파일 시스템, 드라이버까지 | 주소 공간, 스레드 스케줄링, IPC 같은 최소 기능만 |
| 드라이버 | 커널 모드 | 사용자 공간 서버 |
| 기능 사이 호출 | 한 주소 공간 안의 함수 호출 | IPC |
| 장점 | 빠름 | 장애가 서버 안에 갇힘 |
| 약점 | 하위 시스템 사이에 메모리 보호가 없음 | 서버 사이 IPC 비용 |
| 예 | Linux | seL4 |

같은 요청과 버그가 두 구조에서 어떻게 다른지 따라가 봅니다.

[인터랙티브: 커널 안에 무엇을 둘까](../../docs/sim/os/kernel-structure.html)

### 커널 모듈

Linux는 모놀리식이지만, 드라이버나 파일 시스템을 모듈로 만들어 실행 중에 적재합니다. 적재에는 `CAP_SYS_MODULE` 권한이 필요합니다.

| 명령 | 하는 일 |
|---|---|
| `modprobe <모듈>` | 의존 모듈까지 함께 적재 |
| `modprobe -r`, `rmmod` | 모듈 제거 |
| `lsmod` | `/proc/modules`를 정리해 출력 |
| `modinfo <모듈>` | 모듈 정보 출력 |

### 모듈은 격리되지 않는다

모듈은 커널 주소 공간에 올라가 커널 권한으로 실행됩니다. 모듈이 잘못된 주소에 쓰면 커널 자료구조가 망가지고 oops나 panic으로 이어질 수 있습니다. **모듈의 버그는 프로세스 하나가 아니라 커널 전체의 장애로 번질 수 있습니다.**

`kernel.panic_on_oops`가 1이면 oops가 나는 즉시 panic합니다. 0이면 커널은 동작을 계속하려고 합니다.

### 실무에서 보이는 곳

- 컨테이너는 호스트 커널을 함께 씁니다. 컨테이너 안에서 보이는 모듈 목록은 호스트 커널의 목록입니다.
- 소스 트리 밖에서 빌드한 모듈이나 독점 라이선스 모듈을 적재하면 커널에 taint 표시가 남습니다. 커널 버그를 분석할 때 이 표시를 함께 봅니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker Desktop, aarch64). 이미지에 `kmod`가 없어 `/proc/modules`를 직접 읽습니다.

```bash
uname -r
head -3 /proc/modules
cat /proc/sys/kernel/tainted
```

```text
6.10.14-linuxkit
shiftfs 28672 - - Live 0x0000000000000000 (O)
selfowner 28672 - - Live 0x0000000000000000 (O)
rosetta 12288 - - Live 0x0000000000000000 (O)
4096
```

- 커널 버전과 모듈은 Docker Desktop VM 커널의 것입니다.
- `(O)`는 소스 트리 밖에서 빌드한 모듈 표시이고, tainted 값 4096(비트 12)과 뜻이 같습니다.

## 다음 이야기

hello와 커널은 같은 CPU에서 실행됩니다. 그런데 hello가 커널 메모리를 고치거나 장치를 직접 다루지 못하는 이유는 무엇일까요? [사용자 모드와 커널 모드](user-kernel-mode.md)에서 이어집니다.

## 관련 주제

- [VM과 컨테이너](../14-container/vm-vs-container.md)

## 출처

- [Linux Kernel Teaching: Introduction](https://linux-kernel-labs.github.io/refs/heads/master/lectures/intro.html)
- [seL4 FAQ](https://sel4.systems/About/FAQ.html)
- [init_module(2)](https://man7.org/linux/man-pages/man2/init_module.2.html)
- [modprobe(8), Ubuntu 24.04](https://manpages.ubuntu.com/manpages/noble/man8/modprobe.8.html)
- [rmmod(8), Ubuntu 24.04](https://manpages.ubuntu.com/manpages/noble/man8/rmmod.8.html)
- [lsmod(8), Ubuntu 24.04](https://manpages.ubuntu.com/manpages/noble/man8/lsmod.8.html)
- [modinfo(8), Ubuntu 24.04](https://manpages.ubuntu.com/manpages/noble/man8/modinfo.8.html)
- [Tainted kernels](https://docs.kernel.org/admin-guide/tainted-kernels.html)
- [Documentation for /proc/sys/kernel/](https://docs.kernel.org/admin-guide/sysctl/kernel.html)
