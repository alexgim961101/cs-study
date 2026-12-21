# 파이프

`fork()` 뒤 부모와 자식은 메모리가 따로입니다. 그런데 `./tick | head -3`을 실행하면 tick이 출력한 줄을 head가 받아 처음 세 줄만 화면에 보여 줍니다. head는 입력의 앞부분만 출력하는 명령입니다. 메모리가 따로인 tick과 head 사이에서 데이터는 어떤 길로 갈까요?

> 파이프는 커널 메모리에 있는 버퍼로, 한 프로세스가 쓴 바이트를 다른 프로세스가 쓴 순서대로 읽게 합니다. 두 프로세스는 각자의 fd로 파이프의 쓰는 쪽과 읽는 쪽에 접근합니다.

## 핵심

### bash는 pipe()와 fork()로 두 명령을 잇습니다

`|`로 이은 명령들을 파이프라인이라고 합니다. bash는 `./tick | head -3`을 아래 순서로 실행합니다.

1. bash가 `pipe()` 시스템 콜을 부릅니다. 커널은 파이프를 만들고, 읽는 쪽 fd와 쓰는 쪽 fd를 하나씩 돌려줍니다.
2. bash가 `fork()`를 두 번 불러 자식 둘을 만듭니다. 두 자식은 bash의 fd 표를 복사해 받으므로 파이프의 두 fd를 모두 가집니다.
3. 첫째 자식은 1번 칸을 파이프의 쓰는 쪽으로 바꾸고 tick을 실행합니다. 둘째 자식은 0번 칸을 읽는 쪽으로 바꾸고 head를 실행합니다. 둘 다 쓰지 않는 파이프 fd는 닫습니다.
4. tick이 `write(1, ...)`로 쓴 바이트는 커널의 파이프 버퍼에 들어가고, head가 `read(0, ...)`로 꺼내 갑니다.

tick과 head는 0번, 1번 칸을 쓸 뿐이고 파이프가 연결된 것을 모릅니다. [표준 출력과 파일 디스크립터](../01-overview/standard-output.md)에서 본 것처럼, 칸에 무엇을 연결할지는 bash가 정합니다.

### 비었거나 가득 차면 기다립니다

파이프 버퍼는 크기가 정해져 있고, Linux의 기본 크기는 64KiB입니다. 파이프의 상태에 따라 `read()`와 `write()`는 아래처럼 동작합니다.

| 상황 | 결과 |
|---|---|
| 빈 파이프에서 `read()` | 데이터가 들어올 때까지 대기 상태 |
| 가득 찬 파이프에 `write()` | 읽는 쪽이 꺼내 갈 때까지 대기 상태 |
| 쓰는 쪽 fd가 모두 닫힌 뒤 `read()` | 0을 돌려줌. 입력이 끝났다는 뜻(EOF) |
| 읽는 쪽 fd가 모두 닫힌 뒤 `write()` | 커널이 SIGPIPE 시그널을 보냄. 기본 동작은 종료 |

마지막 줄이 `./tick | head -3`이 끝나는 방법입니다. head는 세 줄을 출력하면 끝나고, 파이프의 읽는 쪽 fd가 모두 닫힙니다. 그다음 tick이 `tick 4`를 쓰면 커널이 SIGPIPE를 보내 tick을 끝냅니다. 쓰지 않는 fd를 닫아야 하는 이유도 이 표에 있습니다. `cat`은 0번 칸에서 읽은 것을 그대로 출력하는 명령입니다. `./hello | cat`에서 `cat`이 물려받은 쓰는 쪽 fd를 닫지 않으면, hello가 끝나도 쓰는 쪽이 남아 있어 `cat`은 EOF를 받지 못하고 계속 기다립니다.

[인터랙티브: ./tick | head -3](../../docs/sim/os/pipe.html)

### 실무에서 보이는 곳

Python은 SIGPIPE를 받아도 끝나지 않도록 설정해 두므로, 닫힌 파이프에 쓰면 `BrokenPipeError`가 납니다. `python3 app.py | head`에서 이 오류가 보이면 head가 먼저 끝났다는 뜻입니다. bash 스크립트에서 `set -o pipefail`을 켜 두면, `| head` 앞의 명령이 SIGPIPE로 끝난 것도 실패로 처리되므로 함께 쓸 때 주의합니다.

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`PIPESTATUS`는 bash가 바로 앞 파이프라인의 명령마다 종료 코드를 담아 두는 변수입니다.

```bash
./tick.out | head -3
echo "${PIPESTATUS[@]}"
```

```text
tick 1
tick 2
tick 3
141 0
```

tick은 141로, head는 0으로 끝났습니다. bash는 시그널로 끝난 프로세스의 종료 코드를 128 + 시그널 번호로 알려 주고, SIGPIPE는 13번입니다.

이번에는 두 프로세스의 fd가 같은 파이프를 가리키는지 봅니다. `cat`은 받은 입력을 그대로 출력합니다. `pgrep`은 이름으로 PID를 찾고, `-x`는 이름이 정확히 같은 프로세스만 찾습니다. `$(...)`는 괄호 안 명령의 출력으로 바뀝니다.

```bash
./tick.out | cat > /dev/null &
sleep 1
readlink /proc/$(pgrep tick.out)/fd/1
readlink /proc/$(pgrep -x cat)/fd/0
```

```text
pipe:[182317]
pipe:[182317]
```

tick의 1번 칸과 cat의 0번 칸이 번호가 같은 파이프(`pipe:[번호]`)를 가리킵니다.

## 다음 이야기

파이프는 부모가 미리 만들어 자식에게 물려줘야 쓸 수 있고, 데이터는 한 방향으로만 흐릅니다. 따로 실행한 두 프로그램이 요청과 응답을 주고받으려면 어떻게 할까요? [IPC](ipc.md)에서 이어집니다.

## 출처

- [pipe(7)](https://man7.org/linux/man-pages/man7/pipe.7.html)
- [pipe(2)](https://man7.org/linux/man-pages/man2/pipe.2.html)
- [Bash Reference Manual: Pipelines](https://www.gnu.org/software/bash/manual/html_node/Pipelines.html)
- [Python signal 모듈: Note on SIGPIPE](https://docs.python.org/3/library/signal.html#note-on-sigpipe)
