# 시그널 핸들러

시그널을 받은 tick은 하던 일을 그 자리에서 멈추고 끝납니다. tick이라면 괜찮지만, 서버라면 처리 중이던 요청이 끊기고 쓰던 임시 파일이 남습니다. 프로세스가 시그널을 받았을 때 정리할 기회를 가질 수 있을까요?

> 시그널 핸들러는 특정 시그널을 받았을 때 실행하도록 프로세스가 커널에 등록해 둔 함수입니다. 핸들러를 등록하면 그 시그널의 기본 동작 대신 핸들러가 실행됩니다.

## 핵심

### 핸들러를 등록하면 종료 대신 함수가 실행됩니다

`term.c`는 tick에 SIGTERM 핸들러를 더한 프로그램입니다.

```c
volatile sig_atomic_t stop = 0;

void on_term(int sig) {
    stop = 1;
}

int main(void) {
    // SIGTERM이 오면 on_term 실행
    signal(SIGTERM, on_term);
    for (int i = 1; !stop; i++) {
        printf("tick %d\n", i);
        fflush(stdout);
        sleep(1);
    }
    printf("bye\n");
    return 0;
}
```

`signal()`은 시그널 번호와 함수를 커널에 등록합니다. SIGTERM이 오면 커널은 사용자 모드로 돌아가기 직전에 `term.out`을 `on_term()`으로 보내고, `on_term()`이 끝나면 원래 실행하던 곳으로 돌려보냅니다. 이때 `sleep()`은 1초를 다 채우지 않고 돌아옵니다. 반복문은 `stop`이 1인 것을 보고 끝나고, `term.out`은 `bye`를 출력한 뒤 종료 코드 0으로 끝납니다.

### 핸들러에서는 표시만 남깁니다

핸들러는 프로그램의 어느 줄에서든 끼어들 수 있습니다. `printf()`가 stdout 버퍼를 고치던 중에 끼어든 핸들러가 다시 `printf()`를 부르면 버퍼가 망가질 수 있습니다. 그래서 핸들러에서는 중간에 끼어들어도 안전하다고 정해진 함수(async-signal-safe 함수)만 부릅니다. `write()`, `_exit()`가 그 예입니다. 보통은 `on_term()`처럼 변수에 표시만 남기고, 실제 정리는 원래 코드가 표시를 보고 합니다. `sig_atomic_t`는 한 번에 읽고 쓸 수 있는 정수 자료형이고, `volatile`은 컴파일러가 이 변수를 매번 메모리에서 다시 읽게 합니다. 핸들러가 바꾼 값을 원래 코드가 놓치지 않게 하려는 것입니다.

### SIGKILL과 SIGSTOP은 막을 수 없습니다

SIGKILL(9)과 SIGSTOP(19)에는 핸들러를 등록할 수 없고, 무시하도록 설정할 수도 없습니다. 관리자가 어떤 프로세스든 확실히 끝내거나 멈출 수 있어야 하기 때문입니다. 그래서 `kill -9`를 받은 프로세스는 정리 코드를 실행하지 못합니다. 같은 시그널이라도 프로세스의 설정에 따라 결과가 달라지는 모습을 따라가 봅니다.

[인터랙티브: 시그널이 도착하면](../../docs/sim/os/signal.html)

## Linux에서 확인하기

실행 환경: Ubuntu 24.04 (Docker, aarch64)

`/proc/<PID>/status`의 `SigCgt`는 핸들러를 등록한 시그널 목록입니다.

```bash
./term.out & A=$!
sleep 2.5
grep SigCgt /proc/$A/status
kill -TERM $A
wait $A
echo "exit=$?"
```

```text
tick 1
tick 2
tick 3
SigCgt:	0000000000004000
bye
exit=0
```

`SigCgt`는 16진수로 적은 비트 목록이고, 가장 오른쪽 비트가 1번 시그널입니다. 16진수 4000은 오른쪽에서 15번째 비트만 켜진 값이므로 SIGTERM(15)입니다. SIGTERM을 받자 `term.out`은 `bye`를 출력하고 종료 코드 0으로 끝났습니다.

같은 프로그램에 SIGKILL을 보냅니다. `2>/dev/null`은 bash가 표준 에러로 출력하는 `Killed` 안내를 버립니다.

```bash
./term.out > /dev/null & A=$!
sleep 1
kill -KILL $A
wait $A 2>/dev/null
echo "exit=$?"
```

```text
exit=137
```

핸들러가 실행되지 않고 SIGKILL(9)로 끝났습니다(128 + 9).

## 다음 이야기

핸들러가 있으면 프로세스는 SIGTERM을 받고 정리할 수 있지만, SIGKILL을 받으면 정리하지 못합니다. 운영 중인 서비스를 멈추는 도구는 이 둘을 어떤 순서로 보낼까요? [graceful shutdown](graceful-shutdown.md)에서 이어집니다.

## 출처

- [signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html)
- [sigaction(2)](https://man7.org/linux/man-pages/man2/sigaction.2.html)
- [signal-safety(7)](https://man7.org/linux/man-pages/man7/signal-safety.7.html)
- [sleep(3)](https://man7.org/linux/man-pages/man3/sleep.3.html)
- [proc_pid_status(5)](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html)
