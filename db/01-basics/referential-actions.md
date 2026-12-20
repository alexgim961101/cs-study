# 참조 동작

앞 노트에서 참조 무결성 덕분에 주문은 항상 있는 회원을 가리킨다고 했습니다. 그렇다면 탈퇴한 회원을 지울 때, 그 회원을 가리키는 주문과 장바구니와 리뷰는 어떻게 될까요?

> 참조 동작(referential action)은 부모 행을 지우거나 부모 키를 바꿀 때, 그 행을 가리키는 자식 행을 어떻게 처리할지 외래키에 정해 두는 규칙입니다.

## 핵심

### 자식 행마다 처리 방법을 고릅니다

외래키를 선언할 때 `ON DELETE` 뒤에 동작을 적습니다. 부모 키를 바꿀 때의 동작은 `ON UPDATE` 뒤에 적습니다. 예를 들어 `ON UPDATE CASCADE`는 회원 번호가 2에서 3으로 바뀌면 자식 행의 외래키 값도 3으로 바꿉니다. 자주 쓰는 동작은 아래 네 가지입니다.

| 동작 | 자식 행이 있을 때 |
|---|---|
| `NO ACTION` (기본값) | 부모 행 삭제를 거부함 |
| `RESTRICT` | 부모 행 삭제를 바로 거부함 |
| `CASCADE` | 자식 행도 함께 삭제함 |
| `SET NULL` | 자식 행의 외래키 값을 NULL로 바꿈 |

쇼핑몰에서는 자식 테이블마다 다른 동작을 고릅니다. 주문은 정산과 환불에 필요하므로, 회원을 지운다고 함께 지우면 안 됩니다(`NO ACTION`). 장바구니는 회원이 없으면 쓸 데가 없으므로 함께 지웁니다(`CASCADE`). 리뷰는 남기고 작성자 칸만 비웁니다(`SET NULL`). `SET NULL`을 쓰려면 외래키 열이 NULL을 허용해야 합니다.

`CASCADE`는 편하지만, DELETE 한 번이 여러 테이블의 많은 행을 지울 수 있습니다. 실수했을 때 지워지는 범위가 커지므로, 자식 행이 부모 없이는 쓸 데가 없을 때만 씁니다.

### NO ACTION과 RESTRICT는 검사 시점이 다를 수 있습니다

두 동작 모두 자식 행이 있으면 거부하지만, PostgreSQL에서는 검사 시점이 다를 수 있습니다. 외래키를 `DEFERRABLE INITIALLY DEFERRED`로 선언하거나, `DEFERRABLE`로 선언하고 트랜잭션 안에서 `SET CONSTRAINTS ... DEFERRED`를 실행하면 `NO ACTION` 검사를 트랜잭션의 끝(COMMIT)으로 미룰 수 있습니다. `DEFERRABLE`만 적으면 기본값이 `INITIALLY IMMEDIATE`라서 바로 검사합니다. 그래서 한 트랜잭션 안에서 회원을 지웠다가 같은 번호로 다시 넣으면, COMMIT할 때는 규칙이 지켜져 있으므로 성공합니다. `RESTRICT`는 미룰 수 없어서 DELETE하는 순간 거부합니다.

MySQL InnoDB는 `DEFERRABLE`을 지원하지 않습니다. `NO ACTION`도 `RESTRICT`처럼 DELETE하는 순간 거부합니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7 (Docker `postgres:18`)

이 실습은 `member`의 `id`, `name` 열에 회원 1, 2번을 넣은 상태에서 시작합니다. 회원 1은 주문이 있고, 회원 2는 장바구니와 리뷰가 있습니다. 세 자식 테이블의 외래키를 각각 다른 동작으로 선언하고 두 회원을 지웁니다. 동작을 적지 않은 `orders`는 기본값 `NO ACTION`입니다.

```sql
CREATE TABLE orders (
  id bigint PRIMARY KEY,
  member_id bigint,
  amount int,
  FOREIGN KEY (member_id)
    REFERENCES member (id));
CREATE TABLE cart (
  member_id bigint,
  product_id bigint,
  FOREIGN KEY (member_id)
    REFERENCES member (id)
    ON DELETE CASCADE);
CREATE TABLE review (
  id bigint PRIMARY KEY,
  member_id bigint,
  FOREIGN KEY (member_id)
    REFERENCES member (id)
    ON DELETE SET NULL);
INSERT INTO orders
VALUES (1, 1, 15000);
INSERT INTO cart VALUES (2, 7);
INSERT INTO review VALUES (1, 2);
DELETE FROM member WHERE id = 1;
DELETE FROM member WHERE id = 2;
\pset null '(null)'
SELECT * FROM cart;
SELECT * FROM review;
```

`\pset null '(null)'`은 psql이 NULL을 `(null)`로 보여 주게 하는 설정입니다. 아래는 두 DELETE부터의 출력입니다.

```text
ERROR:  update or delete on table "member" violates foreign key constraint "orders_member_id_fkey" on table "orders"
DETAIL:  Key (id)=(1) is still referenced from table "orders".
DELETE 1
Null display is "(null)".
 member_id | product_id 
-----------+------------
(0 rows)

 id | member_id 
----+-----------
  1 |    (null)
(1 row)
```

회원 1은 주문이 있어서 삭제가 거부되었습니다. 회원 2는 지워졌고(`DELETE 1`), 장바구니 행은 함께 지워졌습니다(`0 rows`). 리뷰는 남았고 `member_id`만 NULL이 되었습니다.

`DEFERRABLE INITIALLY DEFERRED`로 선언한 외래키에서는, 한 트랜잭션 안에서 회원 1을 지웠다가 다시 넣은 뒤 COMMIT이 성공했습니다. 같은 선언에 `ON DELETE RESTRICT`를 붙이자 DELETE하는 순간 `violates RESTRICT setting` 오류가 났습니다.

## 다음 이야기

지금까지 테이블을 만들고(CREATE TABLE), 주문을 넣고(INSERT), 회원을 지웠습니다(DELETE). 같은 SQL이지만 테이블을 만드는 문장과 행을 다루는 문장은 하는 일이 다릅니다. 이 둘을 한 트랜잭션에서 실행하고 ROLLBACK하면 어디까지 되돌아갈까요? [DDL, DML, DCL](sql-categories.md)에서 이어집니다.

## 관련 주제

- [외래키](foreign-key.md)
- [트랜잭션과 ACID](../07-transaction/acid.md)

## 출처

- [PostgreSQL 18: Constraints (Foreign Keys)](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [PostgreSQL 18: SET CONSTRAINTS](https://www.postgresql.org/docs/18/sql-set-constraints.html)
- [MySQL 8.4: FOREIGN KEY Constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html)
