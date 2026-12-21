# 02. 프로세스

터미널에서 `./tick`을 실행하면 1초마다 한 줄씩 출력하다가, Ctrl+C를 누르면 멈춥니다. 그동안 커널은 tick을 어떻게 만들고, 기록하고, 다른 프로세스와 이어 주고, 끝난 뒤 정리할까요? 이 장은 그 질문 하나를 열두 소주제로 나눠 따라갑니다. 순서대로 읽으면 앞 노트가 남긴 질문에 다음 노트가 답합니다.

![02장 이야기 지도](images/chapter-map.svg)

[전체 목차](../README.md) · [질문](questions.md) · [문제 풀기](https://alexgim961101.github.io/cs-study/quiz.html?s=os&ch=process)

## 소주제

| 순서 | 소주제 | 파일 | 우선 | 상태 |
|---|---|---|---|---|
| 1 | [프로그램과 프로세스](process.md) | `process.md` |  | 정리 완료 |
| 2 | [프로세스 상태](process-state.md) | `process-state.md` | O | 정리 완료 |
| 3 | [PCB](pcb.md) | `pcb.md` | O | 정리 완료 |
| 4 | [프로세스 주소 공간](address-space.md) | `address-space.md` | O | 정리 완료 |
| 5 | [fork와 exec](fork-exec.md) | `fork-exec.md` | O | 정리 완료 |
| 6 | [파이프](pipe.md) | `pipe.md` |  | 정리 완료 |
| 7 | [IPC](ipc.md) | `ipc.md` | O | 정리 완료 |
| 8 | [시그널](signal.md) | `signal.md` | O | 정리 완료 |
| 9 | [시그널 핸들러](signal-handler.md) | `signal-handler.md` |  | 정리 완료 |
| 10 | [graceful shutdown](graceful-shutdown.md) | `graceful-shutdown.md` |  | 정리 완료 |
| 11 | [프로세스 종료와 wait](exit-wait.md) | `exit-wait.md` |  | 정리 완료 |
| 12 | [좀비 프로세스와 고아 프로세스](zombie-orphan.md) | `zombie-orphan.md` | O | 정리 완료 |

우선 표시는 자주 다루는 핵심 주제입니다. 상태는 `예정`, `정리 완료`, `복습 필요` 중 하나입니다.
