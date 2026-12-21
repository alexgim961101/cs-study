# PCB

1초가 지나 tick 차례가 오면, 커널은 tick을 `sleep(1)` 다음 명령부터 이어서 실행해야 합니다. 그러려면 tick이 대기 중이라는 사실, 어디까지 실행했는지, 어떤 파일을 열었는지를 기억해야 합니다. 커널은 이 정보를 어디에 기록해 둘까요?

> PCB(process control block)는 커널이 프로세스 하나를 관리하려고 커널 메모리에 두는 기록입니다. PID, 상태, 부모, 메모리와 fd 표의 위치가 들어 있습니다.

## 핵심

### 커널은 프로세스마다 PCB를 하나 둡니다

Linux에서는 `task_struct`라는 C 구조체가 PCB입니다. 구조체는 여러 값을 묶어 하나로 다루는 C의 자료형입니다. 커널은 프로세스를 만들 때 `task_struct`를 하나 만들고, 프로세스가 끝나 부모가 결과를 받아 가면 지웁니다.

![tick의 task_struct](images/pcb.svg)

`task_struct`는 모든 정보를 직접 담지 않습니다. 메모리 정보(`mm_struct`)와 fd 표(`files_struct`)는 따로 두고 그 위치만 가리킵니다. 그래서 두 `task_struct`가 같은 `mm_struct`를 가리키면 메모리를 함께 쓰게 됩니다. 이것이 다음 장 [스레드](../03-thread/README.md)의 바탕입니다.

### 실행할 프로세스를 바꿀 때 레지스터 값을 저장합니다

tick이 대기 상태가 되면, 커널은 CPU 레지스터에 있던 tick의 값과 다음에 실행할 명령의 위치를 커널 메모리에 저장합니다. 그리고 다른 프로세스 몫으로 저장해 둔 값을 레지스터에 되살려 그 프로세스를 이어서 실행합니다. 이 과정이 [시분할과 타이머 인터럽트](../01-overview/time-sharing.md)에서 본 컨텍스트 스위칭입니다. 1초 뒤 tick 차례가 오면 커널은 tick의 값을 되살리고, tick은 `sleep(1)` 다음 명령부터 실행됩니다.

교재는 이 레지스터 값을 PCB에 저장한다고 설명합니다. Linux는 `task_struct`와, 프로세스마다 커널이 따로 두는 작은 메모리인 커널 스택에 나눠 저장합니다.

### PCB는 커널 메모리에 있습니다

`task_struct`는 커널 메모리에 있으므로 tick은 자기 PCB를 직접 읽거나 고칠 수 없습니다. 고칠 수 있다면 PCB에 적힌 사용자 번호(UID)를 관리자 root의 번호 0으로 바꿔 모든 권한을 얻을 수 있습니다. 프로세스는 `getpid()` 같은 시스템 콜로 필요한 값만 묻고, 사람은 `/proc/<PID>` 아래의 파일로 봅니다. 이 파일들은 디스크에 있지 않고, 읽을 때마다 커널이 PCB를 보고 내용을 만듭니다.

| 파일 | 보여 주는 정보 |
|---|---|
| `status` | 이름, 상태, PID, PPID, UID 등 |
| `fd/` | fd 표 |
| `maps` | 메모리 영역 목록 |
| `cwd` | 현재 작업 폴더 |

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`grep -E '^(Name|State)'`처럼 쓰면 괄호 안의 이름 가운데 하나로 시작하는 줄만 출력합니다.

```bash
./tick.out > /dev/null & A=$!
sleep 1
grep -E '^(Name|State|Pid|PPid|Uid)' \
  /proc/$A/status
```

```text
Name:	tick.out
State:	S (sleeping)
Pid:	7
PPid:	1
Uid:	0	0	0	0
```

`Uid`의 네 값이 모두 0이므로 root 사용자로 실행 중입니다. 컨테이너 안에서 root로 실행했기 때문입니다.

`voluntary_ctxt_switches`는 프로세스가 스스로 CPU를 내놓은 횟수(자발적 전환)입니다. 3초 간격으로 두 번 읽습니다.

```bash
grep ^vol /proc/$A/status
sleep 3
grep ^vol /proc/$A/status
```

```text
voluntary_ctxt_switches:	6
voluntary_ctxt_switches:	9
```

3초 동안 3이 늘었습니다. tick은 `sleep(1)`을 부를 때마다 대기 상태가 되어 CPU를 내놓고, 커널은 그때마다 이 횟수를 PCB에 기록합니다.

## 다음 이야기

`task_struct`는 tick의 메모리 정보를 `mm_struct`로 가리킵니다. tick의 메모리에는 코드와 변수 `i`가 어디에, 어떤 순서로 놓여 있을까요? [프로세스 주소 공간](address-space.md)에서 이어집니다.

## 관련 주제

- [컨텍스트 스위칭](../03-thread/context-switch.md)
- [프로세스와 스레드](../03-thread/process-vs-thread.md)

## 출처

- [OSTEP 4장 The Abstraction: The Process](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf)
- [Linux include/linux/sched.h (task_struct)](https://github.com/torvalds/linux/blob/master/include/linux/sched.h)
- [proc_pid_status(5)](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html)
- [proc_pid_fd(5)](https://man7.org/linux/man-pages/man5/proc_pid_fd.5.html)
