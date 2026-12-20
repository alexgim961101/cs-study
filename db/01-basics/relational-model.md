# 관계형 모델

앞 노트에서 SQL에는 원하는 결과만 적고, 찾는 방법은 DBMS가 고른다고 했습니다. SQL이 테이블, 행, 열의 이름으로 데이터를 가리키는 것은 1970년 Codd가 제안한 관계형 모델에서 나왔습니다. 회원과 주문을 담은 이 표에는 어떤 성질이 있을까요?

> 관계형 모델은 데이터를 릴레이션(relation)이라는 표로 표현하고, 표 단위의 연산으로 다루는 데이터 모델입니다. MySQL과 PostgreSQL처럼 이 모델을 따르는 DBMS를 관계형 DBMS라고 합니다.

## 핵심

### 회원 표 하나가 릴레이션 하나입니다

아래는 회원 테이블 `member`입니다. 관계형 모델에서는 이 표를 릴레이션이라고 부르고, SQL에서는 테이블이라고 부릅니다. 같은 대상을 부르는 이름이 둘이므로 아래 표로 짝을 지어 둡니다.

```text
 id | name
----+------
  1 | kim
  2 | lee
```

| 관계형 모델 | SQL | 뜻 |
|---|---|---|
| 릴레이션 | 테이블 | 튜플의 집합 |
| 튜플 | 행(row) | 회원 한 명처럼 데이터 한 건 |
| 속성(attribute) | 열(column) | 이름이 붙은 값. 예: `name` |
| 도메인 | 타입과 제약 | 속성이 가질 수 있는 값의 범위 |
| 차수(degree) | 열 개수 | 속성의 수 |
| 카디널리티 | 행 개수 | 튜플의 수 |

릴레이션 이름과 속성 목록처럼 표의 구조를 스키마(schema)라고 합니다. 특정 시점에 표에 들어 있는 행들은 인스턴스(instance)라고 합니다. 회원이 가입하면 인스턴스는 바뀌지만 스키마는 그대로입니다.

### 릴레이션은 튜플의 집합입니다

릴레이션은 수학의 집합으로 정의되어서 아래 성질이 있습니다.

- 튜플 사이에는 순서가 없습니다.
- 같은 튜플은 두 번 나오지 않습니다.
- 속성 값은 더 나눌 수 없는 원자값(atomic value)입니다. 예를 들어 전화번호 여러 개를 한 칸에 넣지 않습니다. 이 성질은 03장의 정규화에서 다시 다룹니다.

### SQL 테이블은 집합과 조금 다릅니다

실제 SQL 테이블은 이 성질을 모두 강제하지는 않습니다. 장바구니 테이블에 키를 선언하지 않으면, 같은 회원이 같은 상품을 담은 행이 두 번 들어갈 수 있습니다. 키는 행 하나를 구별하는 열입니다. 중복을 막으려면 기본키(`PRIMARY KEY`)나 `UNIQUE` 제약을 선언하고, 이 내용은 [기본키와 후보키](keys.md)에서 다룹니다.

행의 순서도 정해져 있지 않습니다. `ORDER BY`로 정렬을 요청하지 않으면, DBMS는 그때의 실행 계획과 디스크 배치에 따라 행을 돌려줍니다. 같은 조회를 다시 해도 순서가 바뀔 수 있습니다. 그래서 순서가 필요한 조회와, 목록을 몇 건씩 나눠 보여 주는 조회에는 `ORDER BY`를 씁니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7, MySQL 8.4.13 (Docker)

이 실습은 `member`의 `id`, `name` 열과 `cart`의 두 열을 씁니다. PostgreSQL에서 회원 세 명을 넣고 한 명의 이름을 바꾼 뒤, `ORDER BY` 없이 조회합니다. `ctid`는 PostgreSQL이 행마다 붙이는 저장 위치입니다. `(0,2)`는 0번 페이지의 2번째 칸이라는 뜻이고, 페이지는 DBMS가 디스크를 읽고 쓰는 단위입니다.

```sql
CREATE TABLE member (
  id int PRIMARY KEY, name text);
INSERT INTO member VALUES
  (1, 'kim'), (2, 'lee'), (3, 'park');
UPDATE member SET name = 'kim2'
 WHERE id = 1;
SELECT ctid, * FROM member;
```

```text
 ctid  | id | name 
-------+----+------
 (0,2) |  2 | lee
 (0,3) |  3 | park
 (0,4) |  1 | kim2
(3 rows)
```

UPDATE 전에 `(0,1)`에 있던 1번 회원이 `(0,4)`로 옮겨 가서 맨 뒤에 나왔습니다. PostgreSQL은 UPDATE할 때 기존 행을 그 자리에서 고치지 않고 다른 위치에 새로 쓰기 때문입니다. 이 방식은 07장에서 다룹니다. 같은 실험에서 MySQL 8.4.13은 기본키 순서로 돌려주었지만, 이것도 보장된 동작이 아닙니다.

키가 없는 장바구니 테이블에 같은 행을 두 번 넣으면 두 행이 모두 들어갑니다. 아래는 PostgreSQL의 출력이고, MySQL 8.4.13도 같았습니다.

```sql
CREATE TABLE cart (
  member_id int, product_id int);
INSERT INTO cart VALUES (1, 7);
INSERT INTO cart VALUES (1, 7);
SELECT * FROM cart;
```

```text
 member_id | product_id 
-----------+------------
         1 |          7
         1 |          7
(2 rows)
```

## 다음 이야기

SQL 테이블이 집합과 다른 점이 하나 더 있습니다. 회원 등급을 아직 정하지 않은 회원이 있다면, 그 칸에는 무엇이 들어가고 조회 결과는 어떻게 될까요? [NULL과 3값 논리](null.md)에서 이어집니다.

## 관련 주제

- [정규화](../03-modeling/normalization.md)
- [MVCC 구현](../07-transaction/mvcc-impl.md)

## 출처

- [E. F. Codd, A Relational Model of Data for Large Shared Data Banks (1970)](https://doi.org/10.1145/362384.362685)
- [Database System Concepts 7th Ed. 2장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch2.pdf)
- [PostgreSQL 18: Concepts](https://www.postgresql.org/docs/18/tutorial-concepts.html)
- [PostgreSQL 18: Sorting Rows (ORDER BY)](https://www.postgresql.org/docs/18/queries-order.html)
- [PostgreSQL 18: System Columns (ctid)](https://www.postgresql.org/docs/18/ddl-system-columns.html)
