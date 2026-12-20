# 커널 구조와 커널 모듈

hello의 출력을 터미널로 보내는 일은 커널이 맡는다고 했습니다. 이때 터미널, 디스크, 네트워크 카드 같은 장치를 실제로 다루는 코드를 장치 드라이버라고 합니다. 드라이버는 장치 종류마다 따로 있고, 장치를 만든 회사가 쓰기도 합니다. 이런 코드를 커널 안에 둬야 할까요, 밖에 둬야 할까요?

> 커널 구조는 드라이버 같은 기능을 커널 안에서 실행할지, 커널 밖의 프로세스로 실행할지 정한 설계입니다. Linux는 대부분의 기능을 커널 안에 두는 모놀리식 커널입니다.

## 핵심

### 커널 안에 두면 빠르고, 밖에 두면 장애가 갇힙니다

커널 안에 둔 코드는 커널 모드로 실행되고 커널 메모리를 함께 씁니다. 그래서 서로 함수를 부르듯 바로 협력할 수 있어 빠릅니다. 대신 한 부분의 버그가 커널 메모리 전체를 망가뜨릴 수 있습니다.

반대로 마이크로커널은 커널에 꼭 필요한 기능만 남깁니다. 드라이버와 파일 시스템(디스크에 파일을 저장하고 찾는 코드)은 사용자 모드 프로세스로 실행하고, 이런 프로세스를 서버라고 부릅니다. 프로세스는 서로의 메모리를 볼 수 없으므로, 프로그램과 서버는 커널을 거쳐 메시지를 주고받습니다. 이것을 프로세스 간 통신(IPC)이라고 합니다.

| 구분 | 모놀리식 커널 | 마이크로커널 |
|---|---|---|
| 커널 안에 두는 것 | 드라이버, 파일 시스템, 네트워크까지 | IPC, 스케줄러, 프로세스별 메모리 범위 관리 |
| 기능끼리 협력하는 방법 | 함수 호출 | IPC 메시지 |
| 드라이버 버그의 영향 | 커널 전체가 멈출 수 있음 | 그 드라이버 서버만 멈춤 |
| 약점 | 기능 사이를 막아 주는 장치가 없음 | 메시지가 오갈 때마다 비용이 듦 |
| 예 | Linux | seL4 |

같은 요청과 같은 버그가 두 구조에서 어떻게 다른지 따라가 봅니다.

[인터랙티브: 커널 안에 무엇을 둘까](../../docs/sim/os/kernel-structure.html)

### Linux는 커널 모듈로 기능을 더합니다

모든 드라이버를 처음부터 커널에 넣으면 커널이 커지고, 새 장치를 쓸 때마다 커널을 다시 빌드해야 합니다. 그래서 Linux는 드라이버나 파일 시스템을 커널 모듈이라는 파일(`.ko`)로 따로 만들어 두고, 실행 중인 커널에 필요할 때 올립니다. 모듈을 커널 메모리에 올리는 일을 적재라고 합니다. 적재와 제거에는 관리자 권한(`CAP_SYS_MODULE`)이 필요하고, 보통 root 사용자로 실행합니다.

| 명령 | 하는 일 |
|---|---|
| `modprobe <모듈>` | 모듈과, 그 모듈에 필요한 다른 모듈을 함께 적재 |
| `modprobe -r <모듈>` | 모듈 제거 |
| `lsmod` | 적재된 모듈 목록 출력. `/proc/modules`를 정리해 보여 줌 |
| `modinfo <모듈>` | 모듈의 설명, 버전, 라이선스 출력 |

적재한 모듈은 커널 안에서 실행되므로 다른 커널 코드와 분리되지 않습니다. 모듈이 잘못된 주소에 값을 쓰면 커널 메모리가 망가집니다. 커널은 이런 오류를 발견하면 oops라는 오류 보고를 남기고, 계속 실행할 수 없다고 판단하면 panic, 곧 커널 전체를 멈춥니다. **모듈의 버그는 프로세스 하나가 아니라 커널 전체의 장애로 번질 수 있습니다.**

### 실무에서 보이는 곳

- 컨테이너는 같은 커널 위에서 다른 프로세스와 분리된 환경으로 실행되는 프로세스입니다. 컨테이너는 호스트(컨테이너를 실행하는 컴퓨터)의 커널을 함께 쓰므로, 컨테이너 안에서 보이는 모듈 목록은 호스트 커널의 목록입니다.
- Linux 소스 코드와 따로 빌드한 모듈이나 독점 라이선스 모듈을 적재하면, 커널은 taint 표시를 남깁니다. 검증되지 않은 코드가 들어 있다는 표시라서 커널 장애를 분석할 때 함께 봅니다.
- `kernel.panic_on_oops` 설정이 1이면 oops가 나는 즉시 panic합니다. 0이면 커널은 실행을 이어 가려고 합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker Desktop, aarch64)

Docker Desktop은 macOS 위에 Linux 가상 머신(소프트웨어로 만든 컴퓨터)을 하나 띄우고, 컨테이너는 그 가상 머신의 커널을 함께 씁니다. 이미지에 `lsmod`가 없어 `/proc/modules`를 직접 읽습니다. `awk '{print $1, $2, $NF}'`는 줄마다 첫째 열(모듈 이름), 둘째 열(크기, 바이트), 마지막 열만 출력하고, `head -3`은 처음 세 줄만 남깁니다.

```bash
uname -r
awk '{print $1, $2, $NF}' \
  /proc/modules | head -3
cat /proc/sys/kernel/tainted
```

```text
6.10.14-linuxkit
shiftfs 28672 (O)
selfowner 28672 (O)
rosetta 12288 (O)
4096
```

- `uname -r`은 커널 버전을 출력합니다. `linuxkit`은 Docker Desktop 가상 머신의 커널이라는 뜻입니다.
- 마지막 열의 `(O)`는 Linux 소스 코드와 따로 빌드한 모듈이라는 표시입니다. tainted 값 4096(2의 12제곱)도 같은 이유로 남은 taint 표시입니다.

## 다음 이야기

모놀리식 커널에서는 드라이버도 커널 모드로 실행됩니다. 그렇다면 같은 CPU에서 번갈아 실행되는 hello는 왜 커널 메모리를 고치거나 장치를 직접 다루지 못할까요? [사용자 모드와 커널 모드](user-kernel-mode.md)에서 이어집니다.

## 관련 주제

- [VM과 컨테이너](../14-container/vm-vs-container.md)

## 출처

- [Linux Kernel Teaching: Introduction](https://linux-kernel-labs.github.io/refs/heads/master/lectures/intro.html)
- [seL4 FAQ](https://sel4.systems/About/FAQ.html)
- [init_module(2)](https://man7.org/linux/man-pages/man2/init_module.2.html)
- [modprobe(8), Ubuntu 24.04](https://manpages.ubuntu.com/manpages/noble/man8/modprobe.8.html)
- [lsmod(8), Ubuntu 24.04](https://manpages.ubuntu.com/manpages/noble/man8/lsmod.8.html)
- [modinfo(8), Ubuntu 24.04](https://manpages.ubuntu.com/manpages/noble/man8/modinfo.8.html)
- [Tainted kernels](https://docs.kernel.org/admin-guide/tainted-kernels.html)
- [Documentation for /proc/sys/kernel/](https://docs.kernel.org/admin-guide/sysctl/kernel.html)
