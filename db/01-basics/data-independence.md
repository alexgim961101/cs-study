# SQL과 데이터 독립성

앞 노트에서 프로그램은 파일을 직접 다루지 않고 DBMS에 저장과 조회를 요청한다고 했습니다. 정산 배치가 회원 42의 주문을 모두 가져와야 한다면, DBMS에 무엇을 어떻게 요청할까요? 그리고 DBMS는 주문 20만 건 사이에서 그 주문을 어떻게 찾을까요?

> SQL은 DBMS에 데이터를 요청하는 언어입니다. 프로그램은 어떤 데이터를 원하는지만 적고, 그 데이터를 찾는 방법은 DBMS가 고릅니다.

## 핵심

### SQL에는 원하는 결과만 적습니다

DBMS는 주문을 테이블(table)에 저장합니다. 테이블은 행과 열로 된 표이고, 주문 한 건이 행 하나입니다. 회원 42의 주문을 가져오는 SQL은 아래 한 줄입니다.

```sql
-- member_id가 42인 주문을 모두 가져옴
SELECT * FROM orders
 WHERE member_id = 42;
```

이 SQL에는 주문이 디스크의 어디에 있는지, 어떤 순서로 읽을지가 없습니다. 이렇게 원하는 결과만 적는 언어를 선언형 언어라고 합니다. 파일을 쓸 때는 줄을 읽고 나눠 비교하는 코드를 직접 짰지만, SQL에서는 DBMS가 그 일을 맡습니다.

DBMS 안에서 찾는 방법을 고르는 부분을 옵티마이저(optimizer)라고 합니다. 옵티마이저가 고른 방법을 실행 계획이라고 하고, `EXPLAIN` 명령으로 볼 수 있습니다. 찾는 방법은 크게 두 가지입니다.

| 방법 | 뜻 |
|---|---|
| 전체 스캔 | 테이블의 행을 처음부터 끝까지 모두 읽으며 조건을 확인함 |
| 인덱스 사용 | 인덱스에서 행의 위치를 먼저 찾음. 인덱스는 열 값으로 정렬해 둔 별도 자료 구조 |

### 저장 방식이 바뀌어도 SQL은 그대로입니다

`orders`의 `member_id` 열에 인덱스를 새로 만들면, 옵티마이저는 같은 SQL에 인덱스를 쓰는 실행 계획을 고를 수 있습니다. 프로그램의 SQL은 바꾸지 않아도 되고, 프로그램을 다시 배포하지 않아도 됩니다. 이렇게 데이터를 저장하는 방식이 바뀌어도 프로그램이 영향을 받지 않는 성질을 물리적 데이터 독립성이라고 합니다.

E. F. Codd는 1970년 논문에서 데이터를 쓰는 사람이 데이터의 내부 표현을 몰라도 되어야 한다고 썼습니다. 이 생각이 관계형 모델의 출발점입니다.

인덱스가 있다고 옵티마이저가 항상 인덱스를 쓰지는 않습니다. 조건에 맞는 행이 테이블의 대부분이면 전체 스캔이 더 빠를 수 있고, 옵티마이저는 테이블 통계를 보고 더 빠를 것으로 예상되는 쪽을 고릅니다. 인덱스는 05장, 옵티마이저는 06장에서 다룹니다.

### 실무에서 보이는 곳

느린 조회를 고칠 때는 SQL을 고치기 전에 인덱스부터 추가해 보는 경우가 많습니다. 데이터 독립성 덕분에 애플리케이션을 배포하지 않고 DB 쪽 변경만으로 실행 계획을 바꿀 수 있습니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7 (Docker `postgres:18`)

`orders`의 `id`, `member_id`, `amount` 열에 회원 1000명의 주문 20만 건을 넣고, 같은 SQL의 실행 계획을 인덱스를 만들기 전과 후에 봅니다. `EXPLAIN`은 SQL을 실행하지 않고 실행 계획만 보여 줍니다. `COSTS OFF`는 예상 비용 숫자를 빼고 보여 달라는 옵션입니다.

```sql
EXPLAIN (COSTS OFF)
SELECT * FROM orders
 WHERE member_id = 42;
CREATE INDEX mid_idx
    ON orders (member_id);
EXPLAIN (COSTS OFF)
SELECT * FROM orders
 WHERE member_id = 42;
```

```text
         QUERY PLAN         
----------------------------
 Seq Scan on orders
   Filter: (member_id = 42)
(2 rows)

CREATE INDEX
              QUERY PLAN              
--------------------------------------
 Bitmap Heap Scan on orders
   Recheck Cond: (member_id = 42)
   ->  Bitmap Index Scan on mid_idx
         Index Cond: (member_id = 42)
(4 rows)
```

인덱스를 만들기 전에는 `Seq Scan`, 즉 전체 스캔으로 행을 모두 읽으며 `member_id = 42`를 확인합니다. 인덱스를 만든 뒤에는 `Bitmap Index Scan`으로 인덱스에서 행의 위치를 먼저 찾고, `Bitmap Heap Scan`으로 그 위치의 행을 읽습니다. SQL은 한 글자도 바뀌지 않았습니다. MySQL 8.4.13에서 같은 실험을 하면 `EXPLAIN` 결과의 `type`이 전체 스캔을 뜻하는 `ALL`에서 인덱스를 쓰는 `ref`로 바뀝니다.

## 다음 이야기

SQL은 테이블, 행, 열의 이름으로 데이터를 가리킵니다. DBMS가 데이터를 이런 표 모양으로 다루는 이유는 무엇이고, 이 표에는 어떤 성질이 있을까요? [관계형 모델](relational-model.md)에서 이어집니다.

## 관련 주제

- [인덱스의 원리와 비용](../05-index/index-basics.md)
- [실행 계획 읽기](../06-query/explain.md)

## 출처

- [E. F. Codd, A Relational Model of Data for Large Shared Data Banks (1970)](https://doi.org/10.1145/362384.362685)
- [PostgreSQL 18: Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html)
- [MySQL 8.4: EXPLAIN Output Format](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html)
- [Database System Concepts 7th Ed. 1장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch1.pdf)
