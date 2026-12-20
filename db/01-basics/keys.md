# 기본키와 후보키

앞 노트에서 NULL은 값을 모른다는 뜻이라 행을 구별하는 데 쓸 수 없다고 했습니다. 이름이 같은 회원도 있습니다. 그렇다면 회원 한 명, 주문 한 건은 무엇으로 정확히 구별할까요?

> 키(key)는 테이블에서 행 하나를 유일하게 가리키는 열 또는 열의 조합입니다. 기본키는 그중 테이블을 대표하는 키로 고른 하나입니다.

## 핵심

### 행을 구별할 수 있는 열을 찾습니다

회원 테이블 `member(id, email, name)`를 봅니다. 이름은 겹칠 수 있으므로 회원을 구별하지 못합니다. 회원 번호 `id`와 이메일 `email`은 회원마다 달라서, 둘 중 하나만 알면 회원 한 명을 찾을 수 있습니다. 이 차이로 키를 아래처럼 나눕니다.

| 용어 | 뜻 |
|---|---|
| 슈퍼키 | 행을 유일하게 구별하는 열 집합 |
| 후보키 | 열을 하나라도 빼면 구별하지 못하는 슈퍼키 |
| 기본키(PK) | 후보키 중 대표로 고른 하나. 테이블에 하나뿐이고 NULL 불가 |
| 대체키 | 기본키로 고르지 않은 후보키 |

member에서는 `{id}`, `{email}`, `{id, name}`이 모두 슈퍼키입니다. 그런데 `{id, name}`은 `name`을 빼도 `{id}`만으로 구별되므로 후보키가 아닙니다. 후보키는 필요 없는 열이 없는 최소 슈퍼키이고, member의 후보키는 `{id}`와 `{email}`입니다. 아래 그림처럼 `{id}`를 기본키로 고르면 `{email}`은 대체키가 됩니다.

![member 테이블의 키: 슈퍼키 안에 후보키 {id}와 {email}이 있고, 후보키는 기본키 {id}와 대체키 {email}로 나뉩니다](images/keys.svg)

SQL에서는 기본키를 `PRIMARY KEY`로, 대체키를 `UNIQUE NOT NULL`로 선언합니다. DBMS는 두 제약을 지키려고 인덱스를 만들고, 같은 값이 다시 들어오면 거부합니다.

### 여러 열을 묶은 키: 복합키

주문 상세 테이블 `order_item`에는 주문 하나에 상품 줄이 여러 개 있습니다. 주문 번호 `order_id`만으로는 줄을 구별하지 못하므로, 줄 번호 `line_no`와 묶은 `(order_id, line_no)`를 기본키로 씁니다. 여러 열로 된 키를 복합키라고 합니다. 복합키는 조합만 유일하면 되므로 `(1, 1)`과 `(1, 2)`는 함께 들어갑니다.

### 기본키는 바뀌지 않는 값으로 고릅니다

기본키는 다른 테이블이 행을 가리킬 때 쓰는 값입니다. 예를 들어 주문 테이블은 회원의 기본키로 주문한 회원을 가리킵니다. 그래서 기본키 값이 바뀌면 그 값을 가리키는 행을 모두 함께 고쳐야 합니다. 이메일은 회원이 바꿀 수 있으므로 기본키로 쓰지 않고, 바뀌지 않는 `id`를 기본키로 씁니다. 자동 증가 번호와 UUID 중 무엇을 쓸지는 03장에서 다룹니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7 (Docker `postgres:18`)

이 실습은 `member`의 `id`, `email`, `name` 열을 만듭니다. 회원 1명을 넣은 뒤, 이메일이 같은 회원과 기본키가 NULL인 회원을 넣어 봅니다.

```sql
CREATE TABLE member (
  id bigint PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL
);
INSERT INTO member
VALUES (1, 'kim@example.com', 'kim');
INSERT INTO member
VALUES (2, 'kim@example.com', 'kim2');
INSERT INTO member
VALUES (NULL, 'lee@example.com',
        'lee');
```

```text
INSERT 0 1
ERROR:  duplicate key value violates unique constraint "member_email_key"
DETAIL:  Key (email)=(kim@example.com) already exists.
ERROR:  null value in column "id" of relation "member" violates not-null constraint
DETAIL:  Failing row contains (null, lee@example.com, lee).
```

`INSERT 0 1`은 행 1개가 들어갔다는 뜻입니다. 이메일이 같은 회원은 `UNIQUE` 제약 `member_email_key`에 막혔고, 기본키가 NULL인 회원은 NOT NULL 검사에 막혔습니다. 이어서 `member`의 인덱스 목록을 조회하면, DBMS가 두 제약을 위해 만든 인덱스가 나옵니다.

```sql
SELECT indexname FROM pg_indexes
 WHERE tablename = 'member';
```

```text
    indexname     
------------------
 member_pkey
 member_email_key
(2 rows)
```

복합키도 확인합니다. 주문 1번에 줄 1, 2를 넣은 뒤 줄 1을 한 번 더 넣습니다.

```sql
CREATE TABLE order_item (
  order_id bigint,
  line_no int,
  product_id bigint,
  PRIMARY KEY (order_id, line_no)
);
INSERT INTO order_item
VALUES (1, 1, 7);
INSERT INTO order_item
VALUES (1, 2, 9);
INSERT INTO order_item
VALUES (1, 1, 5);
```

```text
INSERT 0 1
INSERT 0 1
ERROR:  duplicate key value violates unique constraint "order_item_pkey"
DETAIL:  Key (order_id, line_no)=(1, 1) already exists.
```

`order_id`가 같아도 `line_no`가 다르면 들어가고, 조합 `(1, 1)`이 겹칠 때만 거부됩니다.

## 다음 이야기

주문 테이블은 회원의 기본키 `id`로 주문한 회원을 가리킵니다. 그런데 주문에 적힌 회원 번호가 회원 테이블에 없다면 어떻게 될까요? [외래키](foreign-key.md)에서 이어집니다.

## 관련 주제

- [기본키 전략(자동 증가, UUID)](../03-modeling/id-strategy.md)

## 출처

- [Database System Concepts 7th Ed. 2장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch2.pdf)
- [PostgreSQL 18: Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [MySQL 8.4: CREATE TABLE Statement](https://dev.mysql.com/doc/refman/8.4/en/create-table.html)
- [E. F. Codd, A Relational Model of Data for Large Shared Data Banks (1970)](https://doi.org/10.1145/362384.362685)
