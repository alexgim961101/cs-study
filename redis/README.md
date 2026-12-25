# Redis

[CS 공부](../README.md)의 Redis 과목입니다. Redis를 캐시로만 쓰지 않고, 자료구조와 내부 동작, 복제와 운영까지 이해하도록 정리합니다.

학습 사이트: https://alexgim961101.github.io/cs-study/?s=redis

## 구성

| 구성 | 위치 | 설명 |
|---|---|---|
| 학습 노트 | 장 폴더의 `*.md` | 소주제 하나를 파일 하나에 정리합니다. |
| 질문 | 장 폴더의 `questions.md` | 개념을 말로 설명하는 연습용 질문입니다. 답변은 펼쳐서 확인합니다. |
| 학습 사이트 | repo 루트의 [`docs/`](../docs/) | 노트, 질문, 개념 확인 문제를 한 화면에서 이어서 봅니다. |
| 실습 | 장 폴더의 `labs/` | 실습 서버는 [`lab-env/`](lab-env/)의 Docker Compose로 실행합니다. |
| 자료 | [`sources/`](sources/) | 강의와 책의 어느 부분을 어느 노트에 반영했는지 기록합니다. |

## 목차

| 부 | 장 | 소주제 | 정리 완료 |
|---|---|---|---|
| 기초 | [01. Redis 기초](01-basics/) | 5 | 0 / 5 |
|  | [02. 자료구조](02-data-types/) | 9 | 0 / 9 |
| 동작 원리 | [03. 원자성과 스크립트](03-atomicity/) | 3 | 0 / 3 |
|  | [04. 메모리 관리](04-memory/) | 4 | 0 / 4 |
|  | [05. 영속성](05-persistence/) | 4 | 0 / 4 |
| 확장과 가용성 | [06. 복제와 Sentinel](06-replication/) | 3 | 0 / 3 |
|  | [07. Cluster](07-cluster/) | 4 | 0 / 4 |
| 활용과 운영 | [08. 활용 패턴](08-patterns/) | 6 | 0 / 6 |
|  | [09. 운영](09-operation/) | 4 | 0 / 4 |

전체 소주제는 42개입니다. 장 폴더의 README에서 소주제 목록과 진행 상태를 볼 수 있습니다.

## 참고 자료

- [Redis 공식 문서](https://redis.io/docs/latest/). 장마다 볼 문서는 [자료 목록](sources/README.md)에 있습니다.
- [Designing Data-Intensive Applications](https://dataintensive.net/) (Martin Kleppmann)
