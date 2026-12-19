# DB

실력 향상을 위한 CS 공부 기록입니다. 데이터베이스 이론을 MySQL(InnoDB)과 PostgreSQL의 실제 동작과 연결해서 정리합니다.

학습 사이트: https://alexgim961101.github.io/DB/ (노트와 문제를 휴대폰에서 읽고 풀 수 있습니다. 홈 화면에 추가하면 오프라인에서도 열립니다.)

## 구성

| 구성 | 위치 | 설명 |
|---|---|---|
| 학습 노트 | 장 폴더의 `*.md` | 소주제 하나를 파일 하나에 정리합니다. |
| 질문 | 장 폴더의 `questions.md` | 개념을 말로 설명하는 연습용 질문입니다. 답변은 펼쳐서 확인합니다. |
| 학습 사이트 | `docs/` | 노트, 질문, 개념 확인 문제를 한 화면에서 이어서 봅니다. 기록은 브라우저에 저장됩니다. |
| 실습 | 장 폴더의 `labs/` | 실습 DB는 [`lab-env/`](lab-env/)의 Docker Compose로 실행합니다. |

## 목차

| 부 | 장 | 소주제 | 정리 완료 |
|---|---|---|---|
| 기초 | [01. 데이터베이스 기초](01-basics/) | 5 | 5 / 5 |
|  | [02. SQL](02-sql/) | 5 | 0 / 5 |
|  | [03. 데이터 모델링](03-modeling/) | 5 | 0 / 5 |
| 내부 구조 | [04. 저장 구조](04-storage/) | 4 | 0 / 4 |
|  | [05. 인덱스](05-index/) | 7 | 0 / 7 |
|  | [06. 쿼리 처리와 최적화](06-query/) | 6 | 0 / 6 |
| 트랜잭션 | [07. 트랜잭션](07-transaction/) | 5 | 0 / 5 |
|  | [08. 락](08-lock/) | 4 | 0 / 4 |
|  | [09. 로그와 회복](09-recovery/) | 3 | 0 / 3 |
| 확장과 분산 | [10. 복제와 확장](10-replication/) | 5 | 0 / 5 |
|  | [11. 분산 데이터](11-distributed/) | 4 | 0 / 4 |
| 실무 | [12. NoSQL과 캐시](12-nosql-cache/) | 5 | 0 / 5 |
|  | [13. 운영](13-operation/) | 5 | 0 / 5 |

전체 소주제는 63개입니다. 장 폴더의 README에서 소주제 목록과 진행 상태를 볼 수 있습니다.

## 참고 자료

- [CMU 15-445/645 Intro to Database Systems](https://15445.courses.cs.cmu.edu/)
- Database System Concepts, 7th Edition (Silberschatz, Korth, Sudarshan)
- [Use The Index, Luke](https://use-the-index-luke.com/) (Markus Winand)
- [Designing Data-Intensive Applications](https://dataintensive.net/) (Martin Kleppmann)
- [PostgreSQL 문서: Concurrency Control](https://www.postgresql.org/docs/current/mvcc.html)
- [MySQL 8.4 Reference Manual: InnoDB Locking and Transaction Model](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html)
- [Redis 문서](https://redis.io/docs/)
