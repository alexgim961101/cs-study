# 외래키

앞 노트에서 기본키는 다른 테이블이 행을 가리킬 때 쓰는 값이라고 했습니다. 주문 테이블은 회원의 기본키 `id`로 주문한 회원을 가리킵니다. 그런데 주문에 적힌 회원 번호가 회원 테이블에 없다면 어떻게 될까요?

> 외래키(FK, foreign key)는 한 테이블의 열 값이 다른 테이블의 키 값 중 하나여야 한다는 제약입니다.

## 핵심

### 주문은 회원 번호로 회원을 가리킵니다

주문 테이블 `orders`에는 주문한 회원의 번호 `member_id`가 있습니다. 이 열에 외래키를 선언하면, DBMS는 주문을 넣거나 고칠 때마다 `member`에 그 번호가 있는지 확인하고 없으면 거부합니다. 이때 `member`처럼 참조되는 쪽을 부모 테이블, `orders`처럼 참조하는 쪽을 자식 테이블이라고 합니다.

```sql
CREATE TABLE orders (
  id bigint PRIMARY KEY,
  member_id bigint NOT NULL,
  amount int NOT NULL,
  FOREIGN KEY (member_id)
    REFERENCES member (id)
);
```

**외래키는 위처럼 열 목록 뒤에 `FOREIGN KEY (...) REFERENCES ...`로 선언하십시오.** MySQL 8.4는 열 정의 안에 붙인 `REFERENCES`를 무시해서 외래키가 생기지 않고, 없는 회원의 주문도 들어갑니다.

![외래키: orders의 member_id 값 1과 2는 member의 id에 있고, 999는 없어서 그 행은 거부됩니다](images/foreign-key.svg)

외래키에는 규칙이 두 가지 있습니다.

- 참조 대상은 기본키나 `UNIQUE` 열이어야 합니다. 그래야 값 하나가 부모 행 하나를 가리킵니다. MySQL 8.4도 기본 설정(`restrict_fk_on_non_standard_key=ON`)에서 이 규칙을 강제합니다.
- 외래키 값이 NULL이면 검사를 건너뜁니다. 그래서 위 예에서는 `NOT NULL`도 선언했습니다.

### 외래키 검사에는 자식 열의 인덱스가 필요합니다

DBMS는 두 방향으로 외래키를 검사합니다. 주문을 넣을 때는 부모 `member`의 기본키 인덱스로 회원 번호를 찾으므로 빠릅니다. 반대로 회원을 지울 때는 자식 `orders`에서 그 회원을 가리키는 주문을 찾습니다. 이때 `orders.member_id`에 인덱스가 없으면 주문 테이블을 처음부터 끝까지 읽습니다.

두 DBMS는 이 인덱스를 다르게 다룹니다. MySQL InnoDB는 외래키 열에 인덱스가 없으면 자동으로 만듭니다. PostgreSQL은 만들지 않습니다. 그래서 PostgreSQL에서 부모 행을 지우거나 부모 키를 바꾸는 일이 있으면 자식 열에 인덱스를 직접 만듭니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7, MySQL 8.4.13 (Docker)

이 실습은 `member`의 `id`, `name` 열과 위의 `orders`를 씁니다. 두 DBMS에 회원 1, 2번을 넣고, 없는 회원 999번의 주문까지 세 건을 넣습니다.

```sql
CREATE TABLE member (
  id bigint PRIMARY KEY,
  name text NOT NULL
);
INSERT INTO member
VALUES (1, 'kim'), (2, 'lee');
-- 위의 CREATE TABLE orders 실행
INSERT INTO orders
VALUES (1, 1, 15000);
INSERT INTO orders
VALUES (2, 2, 8000);
INSERT INTO orders
VALUES (3, 999, 8000);
```

아래는 PostgreSQL의 INSERT 출력입니다.

```text
INSERT 0 2
INSERT 0 1
INSERT 0 1
ERROR:  insert or update on table "orders" violates foreign key constraint "orders_member_id_fkey"
DETAIL:  Key (member_id)=(999) is not present in table "member".
```

999번 주문은 외래키 `orders_member_id_fkey`에 막혔습니다. MySQL에서도 같은 INSERT가 `ERROR 1452`로 거부되었습니다.

MySQL에서 `orders`의 인덱스를 보면, 직접 만들지 않은 `member_id`가 있습니다.

```sql
SELECT index_name
  FROM information_schema.statistics
 WHERE table_name = 'orders';
```

```text
+------------+
| INDEX_NAME |
+------------+
| member_id  |
| PRIMARY    |
+------------+
```

PostgreSQL에는 기본키 인덱스만 있습니다.

```sql
SELECT indexname FROM pg_indexes
 WHERE tablename = 'orders';
```

```text
  indexname  
-------------
 orders_pkey
(1 row)
```

이제 PostgreSQL에서 회원을 1001번까지, 주문을 50만 건까지 늘립니다. `generate_series(a, b)`는 a부터 b까지의 수를 행으로 만듭니다. 회원 1001번에는 주문이 없습니다.

```sql
INSERT INTO member
SELECT g, 'm' || g
  FROM generate_series(3, 1001) g;
INSERT INTO orders
SELECT g, g % 1000 + 1, 8000
  FROM generate_series(3, 500000) g;
```

`EXPLAIN ANALYZE`로 회원 1001번 삭제를 실제로 실행하고 단계별 시간을 봅니다. 삭제는 `ROLLBACK`으로 되돌립니다.

```sql
BEGIN;
EXPLAIN (ANALYZE, COSTS OFF)
DELETE FROM member WHERE id = 1001;
ROLLBACK;
```

아래는 출력의 마지막 두 줄입니다. `Trigger for constraint` 줄 끝의 `time=17.764`가 외래키 검사에 걸린 시간(ms)입니다.

```text
 Trigger for constraint orders_member_id_fkey: time=17.764 calls=1
 Execution Time: 17.837 ms
```

`CREATE INDEX ON orders (member_id);`로 인덱스를 만든 뒤 같은 DELETE를 실행하면, 외래키 검사 시간이 `time=0.165`로 줄었습니다.

```text
 Trigger for constraint orders_member_id_fkey: time=0.165 calls=1
 Execution Time: 0.195 ms
```

지울 주문이 하나도 없는데도, 인덱스가 없을 때는 주문 50만 건을 모두 읽느라 외래키 검사가 100배 넘게 오래 걸렸습니다.

## 다음 이야기

외래키는 없는 회원의 주문을 거부했습니다. 주문 금액이 0원이거나 같은 이메일로 두 번 가입하는 일도 막아야 합니다. 이런 규칙은 프로그램에서 확인하면 충분할까요? [무결성 제약 조건](integrity.md)에서 이어집니다.

## 관련 주제

- [인덱스의 원리와 비용](../05-index/index-basics.md)

## 출처

- [Database System Concepts 7th Ed. 2장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch2.pdf)
- [PostgreSQL 18: Constraints (Foreign Keys)](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [MySQL 8.4: FOREIGN KEY Constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html)
- [MySQL 8.4: restrict_fk_on_non_standard_key](https://dev.mysql.com/doc/refman/8.4/en/server-system-variables.html#sysvar_restrict_fk_on_non_standard_key)
