# 관계형 모델

> 관계형 모델은 데이터를 릴레이션(relation)이라는 표로 표현하고, 집합 연산으로 다루는 데이터 모델입니다. 1970년 E. F. Codd가 제안했습니다.

## 핵심

### 용어

| 관계형 모델 | SQL | 뜻 |
|---|---|---|
| 릴레이션 | 테이블 | 튜플의 집합 |
| 튜플 | 행(row) | 레코드 하나 |
| 속성(attribute) | 열(column) | 이름이 붙은 값 |
| 도메인 | 타입과 제약 | 속성이 가질 수 있는 값의 범위 |
| 차수(degree) | 열 개수 | 속성의 수 |
| 카디널리티 | 행 개수 | 튜플의 수 |

스키마는 릴레이션 이름과 속성 목록 같은 구조이고, 인스턴스는 특정 시점에 들어 있는 행의 집합입니다.

### 릴레이션의 성질

- 튜플 사이에는 순서가 없습니다.
- 같은 튜플은 두 번 나오지 않습니다.
- 속성 값은 더 나눌 수 없는 원자값입니다(정규화는 03장).

### SQL 테이블과의 차이

- 키가 없는 테이블에는 같은 행을 여러 번 넣을 수 있습니다. 중복을 막으려면 PK나 UNIQUE를 선언합니다.
- `ORDER BY`가 없으면 행 순서는 정해지지 않습니다. 순서는 실행 계획과 디스크 배치에 따라 달라집니다.
- NULL은 값이 없다는 표시입니다. NULL과 비교한 결과는 참도 거짓도 아닌 UNKNOWN입니다. `WHERE`는 참인 행만 남기므로 `dept <> 'a'`는 `dept`가 NULL인 행을 돌려주지 않습니다.
- NULL 검사는 `IS NULL`로 합니다. NULL끼리 같다고 보는 비교는 PostgreSQL에서 `IS NOT DISTINCT FROM`, MySQL에서 `<=>`입니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7(Docker `postgres:18`)

```sql
INSERT INTO member VALUES (1,'kim'), (2,'lee'), (3,'park');
UPDATE member SET name = 'kim2' WHERE id = 1;
SELECT ctid, * FROM member;
--  ctid  | id | name
-- -------+----+------
--  (0,2) |  2 | lee
--  (0,3) |  3 | park
--  (0,4) |  1 | kim2
```

PostgreSQL은 UPDATE할 때 기존 행을 고치지 않고 새 행 버전을 다른 위치에 씁니다(07장 MVCC). 이 실험에서는 새 버전이 `(0,4)`에 생겨서 `ORDER BY` 없는 조회에서 1번 행이 맨 뒤로 갔습니다. 같은 실험에서 MySQL 8.4.13은 PK 순서로 돌려주었지만, 이것도 보장된 동작이 아닙니다.

## 관련 주제

- [키(기본키, 후보키, 외래키)](keys.md)
- [무결성 제약 조건](integrity.md)
- [정규화](../03-modeling/normalization.md)
- [MVCC 구현](../07-transaction/mvcc-impl.md)

## 출처

- [E. F. Codd, A Relational Model of Data for Large Shared Data Banks (1970)](https://doi.org/10.1145/362384.362685)
- [Database System Concepts 7th Ed. 2장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch2.pdf)
- [PostgreSQL 18: Concepts](https://www.postgresql.org/docs/18/tutorial-concepts.html)
- [PostgreSQL 18: Sorting Rows (ORDER BY)](https://www.postgresql.org/docs/18/queries-order.html)
- [PostgreSQL 18: Comparison Functions and Operators](https://www.postgresql.org/docs/18/functions-comparison.html)
