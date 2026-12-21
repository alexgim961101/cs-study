# 프로그램과 프로세스

[운영체제 개요](../01-overview/README.md)에서는 터미널에 `./hello`를 입력하면 bash가 `fork()`로 자식 프로세스를 만들고, 자식이 `execve()`로 hello를 실행하는 과정을 따라갔습니다. 그런데 hello는 한 줄을 출력하고 바로 끝나서, 실행 중인 모습을 지켜보기 어렵습니다. 이 장은 오래 실행되는 `./tick`을 예시로, 커널이 실행 중인 프로그램을 어떻게 만들고 관리하고 정리하는지 열두 노트로 나눠 따라갑니다.

![02장 이야기 지도](images/chapter-map.svg)

tick은 1초마다 `tick 1`, `tick 2`처럼 숫자를 하나씩 늘려 출력하는 C 프로그램입니다. 스스로 끝나지 않으므로 Ctrl+C를 눌러 끝냅니다.

```c
#include <stdio.h>
#include <unistd.h>

int main(void) {
    for (int i = 1; ; i++) {
        printf("tick %d\n", i);
        // 버퍼를 바로 비움
        fflush(stdout);
        // 1초 동안 기다림
        sleep(1);
    }
}
```

`fflush(stdout)`은 [printf와 출력 버퍼](../01-overview/stdio-buffer.md)의 버퍼를 바로 비웁니다. 출력을 파일이나 파이프로 보내도 1초마다 한 줄씩 나가게 하려는 줄입니다.

터미널 두 개에서 `./tick`을 하나씩 실행하면, 두 tick은 서로 상관없이 각자 1부터 셉니다. 실행 파일은 하나인데, 커널은 두 tick을 어떻게 구분할까요?

> 프로세스는 실행 중인 프로그램입니다. 커널은 프로세스마다 PID라는 번호를 붙여 구분하고, 실행에 필요한 메모리와 fd 표를 따로 줍니다.

## 핵심

### 같은 파일을 두 번 실행하면 프로세스가 둘 생깁니다

프로그램은 디스크에 저장된 실행 파일입니다. `tick.out`은 파일 하나이고, 실행하기 전에는 아무 일도 하지 않습니다. 이 파일을 실행하면 커널이 프로세스를 하나 만들고, 한 번 더 실행하면 프로세스를 하나 더 만듭니다. 커널은 프로세스마다 PID(process ID)라는 번호를 붙여 구분합니다.

두 tick은 같은 코드를 실행하지만, 아래 항목은 프로세스마다 따로 있습니다.

| 프로세스마다 따로 있는 것 | 뜻 |
|---|---|
| PID | 프로세스를 구분하는 번호 |
| 메모리 | 코드와 변수 `i`를 담는 공간 |
| 실행 위치와 레지스터 값 | 다음에 실행할 명령과 계산 중이던 값 |
| fd 표 | 열린 파일과 터미널을 가리키는 번호 표 |

그래서 한 tick이 `i`를 늘려도 다른 tick의 `i`는 그대로입니다. 한 tick을 끝내도 다른 tick은 계속 실행됩니다.

### 프로세스는 부모와 자식으로 이어집니다

새 프로세스는 이미 있는 프로세스가 `fork()`를 불러야 생깁니다. 커널은 자식마다 부모의 PID를 기록하고, 이 번호를 PPID(parent PID)라고 합니다. 터미널에서 실행한 tick의 부모는 bash입니다. 부모를 계속 거슬러 올라가면 PID 1에 닿습니다. PID 1은 커널이 부팅을 마치고 가장 먼저 실행하는 프로세스이고, Ubuntu 서버에서는 systemd입니다.

### 실무에서 보이는 곳

nginx 웹 서버는 master 프로세스 하나와 worker 프로세스 여러 개로 실행됩니다. 실행 파일은 하나지만, `ps`로 보면 PID가 다른 nginx 프로세스가 여러 개 보입니다. master는 설정 파일을 읽고 worker를 관리하며, 요청은 worker들이 나눠 처리합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

tick을 빌드한 뒤 두 개 실행합니다. `> /dev/null`은 출력을 버리는 파일로 보내 화면에 tick의 출력이 섞이지 않게 합니다. `&`를 붙이면 셸이 명령이 끝나기를 기다리지 않고 다음 명령을 실행하고, `$!`에는 방금 실행한 프로세스의 PID가 들어갑니다. `ps -o pid,ppid,comm`은 프로세스를 PID, PPID, 프로그램 이름 열로 출력합니다.

```bash
gcc tick.c -o tick.out
./tick.out > /dev/null & A=$!
./tick.out > /dev/null & B=$!
ps -o pid,ppid,comm
```

```text
    PID    PPID COMMAND
      1       0 bash
     12       1 tick.out
     13       1 tick.out
     14       1 ps
```

`/proc/<PID>/exe`는 그 프로세스가 실행 중인 파일을 가리킵니다. `/proc`은 커널이 프로세스 정보를 파일 모양으로 보여 주는 폴더입니다.

```bash
readlink /proc/$A/exe /proc/$B/exe
```

```text
/work/tick.out
/work/tick.out
```

두 tick은 PID가 다르고, 실행 파일은 같은 `/work/tick.out`입니다. 부모는 둘 다 PID 1입니다. 이 컨테이너에서는 처음 실행한 bash가 PID 1이기 때문입니다.

## 다음 이야기

tick은 1초에 한 줄을 출력하고, 나머지 시간에는 `sleep(1)`로 기다립니다. 기다리는 동안에도 tick은 CPU를 쓰고 있을까요? [프로세스 상태](process-state.md)에서 이어집니다.

## 관련 주제

- [프로그램 실행 과정](../01-overview/program-execution.md)
- [프로세스와 스레드](../03-thread/process-vs-thread.md)

## 출처

- [OSTEP 4장 The Abstraction: The Process](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf)
- [ps(1)](https://man7.org/linux/man-pages/man1/ps.1.html)
- [proc_pid_exe(5)](https://man7.org/linux/man-pages/man5/proc_pid_exe.5.html)
- [nginx Beginner's Guide](https://nginx.org/en/docs/beginners_guide.html)
