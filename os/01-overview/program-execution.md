# 프로그램 실행 과정

이제 디스크에 실행 파일이 있습니다. 처음 질문으로 돌아갑니다. 터미널에 `./hello`를 입력하고 Enter를 누르면, 셸은 이 파일을 어떻게 프로세스로 만들어 실행할까요?

> 프로그램 실행은 셸이 `fork()`로 자기를 복제한 프로세스를 만들고, 그 프로세스가 `execve()`로 실행 파일을 메모리에 올려 실행을 시작하는 과정입니다.

## 핵심

### 셸은 fork()로 복제하고 execve()로 프로그램을 바꿉니다

Linux에서 새 프로그램을 실행하는 일은 두 시스템 콜로 나뉩니다.

1. 셸(bash)이 `fork()`를 부릅니다. 커널은 bash를 복제한 새 프로세스를 만듭니다. 새 프로세스를 자식, bash를 부모라고 합니다. 자식은 새 PID를 받지만, 처음에는 bash와 같은 프로그램을 실행하고 fd 표도 복사해 받습니다.
2. 부모 bash는 자식이 끝나기를 기다립니다.
3. 자식이 `execve()`에 `./hello`를 넘겨 부릅니다. 커널은 자식의 메모리를 비우고 hello의 코드와 데이터를 올린 뒤, hello의 시작 지점부터 실행합니다.

왜 한 번에 실행하지 않고 둘로 나눌까요? `fork()`와 `execve()` 사이에는 자식이 아직 bash 코드를 실행하므로, 셸이 자식의 실행 환경을 바꿀 수 있습니다. `./hello > out.txt`로 실행할 때 셸이 자식의 1번 칸을 파일로 바꾸는 때가 바로 이 사이입니다.

`execve()`는 새 프로세스를 만들지 않고, 부른 프로세스가 실행하는 프로그램만 바꿉니다. 그래서 PID와 부모, 열린 fd는 그대로입니다. 성공한 `execve()`는 돌아오지 않습니다. 돌아갈 bash 코드가 메모리에서 사라졌기 때문입니다.

### 실무에서 보이는 곳

컨테이너 안에서는 처음 실행한 프로세스가 PID 1이 되고, `docker stop`은 이 프로세스에 종료를 요청하는 시그널(`SIGTERM`)을 보냅니다. 컨테이너를 셸 스크립트로 시작할 때 마지막 줄에 `exec 앱`을 쓰면, 앱이 셸의 PID 1을 이어받아 이 시그널을 직접 받습니다. `exec`가 없으면 앱은 셸의 자식으로 실행되고, 시그널은 셸이 받습니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`pid.c`는 자기 PID와 부모의 PID를 출력합니다. 아래는 `main()`의 본문입니다.

```c
printf("pid=%d ppid=%d\n",
       getpid(), getppid());
```

`$$`는 셸 자신의 PID입니다. `bash -c`는 마지막 명령을 `fork()` 없이 바로 실행하므로, 첫 번째 명령에는 아무 일도 하지 않는 `true`를 뒤에 붙였습니다. `exec`는 `fork()` 없이 지금 셸 프로세스에서 `execve()`를 부르는 bash 명령입니다.

```bash
bash -c 'echo "bash pid=$$"
./pid.out; true'
bash -c 'echo "bash pid=$$"
exec ./pid.out'
```

```text
bash pid=12
pid=13 ppid=12
bash pid=14
pid=14 ppid=1
```

| 실행 방법 | 결과 |
|---|---|
| 그대로 실행 | 새 PID 13을 받았고, 부모는 bash(12). `fork()`로 만든 자식임 |
| `exec`로 실행 | bash의 PID 14를 그대로 씀. `execve()`는 프로그램만 바꿈 |

두 번째 bash의 부모 1은 이 명령들을 실행한 컨테이너의 첫 프로세스입니다.

이번에는 `exec`를 컨테이너의 첫 프로세스에서 씁니다. macOS 터미널에서 `pid.out`이 있는 폴더로 이동해 실행합니다. `-v "$PWD:/b"`는 지금 폴더를 컨테이너의 `/b`로 연결합니다.

```bash
docker run --rm -v "$PWD:/b" \
  os-lab bash -c 'echo "bash pid=$$"
exec /b/pid.out'
```

```text
bash pid=1
pid=1 ppid=0
```

bash가 PID 1이었고, `exec`로 실행한 `pid.out`이 PID 1을 이어받았습니다. 부모 0은 컨테이너 밖에 있어 컨테이너 안에서는 보이지 않는다는 뜻입니다.

## 다음 이야기

`execve()`가 hello를 메모리에 올리면 바로 `main()`이 실행될까요? [빌드와 링킹](build-linking.md)에서 본 동적 링킹 파일에는 `printf()`의 코드가 없었습니다. 그 코드는 누가, 언제 연결할까요? [동적 링커](dynamic-linker.md)에서 이어집니다.

## 관련 주제

- [fork와 exec](../02-process/fork-exec.md)

## 출처

- [fork(2)](https://man7.org/linux/man-pages/man2/fork.2.html)
- [execve(2)](https://man7.org/linux/man-pages/man2/execve.2.html)
- [OSTEP 5장 Interlude: Process API](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf)
- [docker container stop](https://docs.docker.com/reference/cli/docker/container/stop/)
- [pid_namespaces(7)](https://man7.org/linux/man-pages/man7/pid_namespaces.7.html)
