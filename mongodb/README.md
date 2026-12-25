# MongoDB

[CS 공부](../README.md)의 MongoDB 과목입니다. MongoDB의 문서 모델에 맞게 데이터를 설계하고, 인덱스와 복제, 샤딩이 실제로 어떻게 동작하는지 정리합니다.

학습 사이트: https://alexgim961101.github.io/cs-study/?s=mongodb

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
| 기초 | [01. MongoDB 기초](01-basics/) | 4 | 0 / 4 |
|  | [02. 조회와 집계](02-query/) | 5 | 0 / 5 |
| 설계 | [03. 데이터 모델링](03-modeling/) | 5 | 0 / 5 |
|  | [04. 인덱스](04-index/) | 5 | 0 / 5 |
| 내부 구조 | [05. WiredTiger 저장 엔진](05-storage/) | 4 | 0 / 4 |
| 정합성과 분산 | [06. 복제](06-replication/) | 5 | 0 / 5 |
|  | [07. 정합성과 트랜잭션](07-consistency/) | 4 | 0 / 4 |
|  | [08. 샤딩](08-sharding/) | 4 | 0 / 4 |
| 운영 | [09. 운영](09-operation/) | 5 | 0 / 5 |

전체 소주제는 41개입니다. 장 폴더의 README에서 소주제 목록과 진행 상태를 볼 수 있습니다.

## 참고 자료

- [MongoDB 공식 문서](https://www.mongodb.com/docs/manual/). 장마다 볼 문서는 [자료 목록](sources/README.md)에 있습니다.
- [Designing Data-Intensive Applications](https://dataintensive.net/) (Martin Kleppmann)
