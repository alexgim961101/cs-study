# DBMS를 쓰는 이유

> DBMS(Database Management System)는 여러 프로그램이 함께 쓰는 데이터를 저장하고, 조회, 동시 변경, 장애 복구, 권한을 한곳에서 관리하는 소프트웨어입니다.

## 핵심

### 파일에 직접 저장하면 생기는 문제

- 중복과 불일치: 같은 정보가 여러 파일에 있으면 한쪽만 고치기 쉽습니다.
- 접근의 어려움: 새 조회 조건마다 파싱과 검색 코드를 새로 짭니다.
- 무결성: "잔액은 0 이상" 같은 규칙을 프로그램마다 따로 구현해야 합니다.
- 원자성: 이체 도중 프로세스가 죽으면 출금만 반영된 상태로 남습니다.
- 동시 접근: 두 프로세스가 같은 값을 읽고 각자 덮어쓰면 한쪽 변경이 사라집니다.
- 보안: 파일 권한으로는 "이 열만 읽기 금지" 같은 제어가 어렵습니다.

### DBMS가 대신 하는 일

- 제약 조건을 스키마에 선언하면 모든 프로그램이 같은 규칙을 따릅니다.
- 트랜잭션으로 원자성, 동시성 제어, 장애 복구를 제공합니다(07장, 09장).
- SQL은 선언형 언어입니다. 무엇을 원하는지만 쓰고, 어떻게 찾을지는 옵티마이저가 고릅니다.

### 데이터 독립성

물리적 데이터 독립성은 저장 구조를 바꿔도 애플리케이션이 영향을 받지 않는 성질입니다. Codd는 1970년 논문에서 사용자가 데이터의 내부 표현을 몰라도 되어야 한다고 썼고, 이것이 관계형 모델의 출발점입니다.

### 한계

DBMS에는 파싱, 락, 로그 쓰기 같은 비용이 있습니다. 갱신과 조인이 거의 없는 로그 보관에는 파일이나 객체 스토리지가 더 맞을 수 있습니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7(Docker `postgres:18`). 20만 행 테이블에서 같은 SQL의 실행 계획을 인덱스 생성 전후로 비교했습니다.

```sql
EXPLAIN (COSTS OFF) SELECT * FROM orders WHERE user_id = 42;
--  Seq Scan on orders
--    Filter: (user_id = 42)

CREATE INDEX orders_user_id_idx ON orders (user_id);

EXPLAIN (COSTS OFF) SELECT * FROM orders WHERE user_id = 42;
--  Bitmap Heap Scan on orders
--    Recheck Cond: (user_id = 42)
--    ->  Bitmap Index Scan on orders_user_id_idx
--          Index Cond: (user_id = 42)
```

SQL은 그대로인데 접근 경로만 바뀌었습니다. MySQL 8.4.13에서도 `EXPLAIN`의 `type`이 `ALL`에서 `ref`로 바뀌었습니다.

## 관련 주제

- [관계형 모델](relational-model.md)
- [무결성 제약 조건](integrity.md)
- [트랜잭션과 ACID](../07-transaction/acid.md)
- [RDB와 NoSQL 선택 기준](../12-nosql-cache/rdb-vs-nosql.md)

## 출처

- [Database System Concepts 7th Ed. 1장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch1.pdf)
- [CMU 15-445 Fall 2024, Lecture #01 노트](https://15445.courses.cs.cmu.edu/fall2024/notes/01-relationalmodel.pdf)
- [E. F. Codd, A Relational Model of Data for Large Shared Data Banks (1970)](https://doi.org/10.1145/362384.362685)
