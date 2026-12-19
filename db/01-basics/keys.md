# 키(기본키, 후보키, 외래키)

> 키는 테이블에서 행 하나를 유일하게 가리키거나, 다른 테이블의 행을 참조하는 열 또는 열의 조합입니다.

## 핵심

![슈퍼키 안에 후보키가 있고, 후보키는 기본키와 대체키로 나뉩니다](images/keys.svg)

### 행을 식별하는 키

- 슈퍼키: 행을 유일하게 식별하는 열 집합입니다. `{id}`도 `{id, name}`도 슈퍼키입니다.
- 후보키: 열을 하나라도 빼면 유일성이 깨지는 최소 슈퍼키입니다. 회원 테이블이면 `{id}`와 `{email}`입니다.
- 기본키(PK): 후보키 중 대표로 고른 하나입니다. 테이블당 하나이고 NULL을 허용하지 않습니다.
- 대체키: 고르지 않은 후보키입니다. SQL에서는 `UNIQUE NOT NULL`로 선언합니다.
- 복합키: 여러 열로 된 키입니다. `(order_id, line_no)`는 조합만 유일하면 되고 각 열 값은 중복될 수 있습니다.

PK 값이 바뀌면 참조하는 FK도 모두 고쳐야 하므로, PK는 바뀌지 않는 값으로 고릅니다. 자동 증가와 UUID 비교는 03장에서 다룹니다.

### 외래키(FK)

- FK는 열 값이 다른 테이블의 키 값 중 하나여야 한다는 제약입니다.
- 참조 대상은 PK나 UNIQUE 열이어야 합니다. MySQL 8.4도 기본값(`restrict_fk_on_non_standard_key=ON`)에서 이를 강제합니다.
- FK 값이 NULL이면 참조 검사를 건너뜁니다. 관계가 필수라면 `NOT NULL`도 선언합니다.

### 두 DBMS의 차이

- MySQL InnoDB는 FK 열에 인덱스가 없으면 자동으로 만듭니다. PostgreSQL은 만들지 않습니다.
- 부모 행을 지우면 DBMS는 자식 테이블에서 참조하는 행을 찾습니다. PostgreSQL은 FK 열에 인덱스가 없으면 이때 자식 테이블을 순차 스캔합니다.

## DB에서 확인하기

실행 환경: MySQL 8.4.13, PostgreSQL 18.7(Docker). 같은 DDL로 만든 자식 테이블의 인덱스를 비교했습니다.

```sql
CREATE TABLE posts (
  id bigint PRIMARY KEY,
  user_id bigint NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users (id)
);
-- MySQL: SHOW CREATE TABLE posts
--   PRIMARY KEY (`id`),
--   KEY `user_id` (`user_id`),
-- PostgreSQL: \d posts
--   Indexes:
--       "posts_pkey" PRIMARY KEY, btree (id)
```

PostgreSQL에서 자식 테이블이 50만 행일 때 부모 행 하나를 지운 `EXPLAIN ANALYZE` 결과의 일부입니다.

```text
-- posts(user_id) 인덱스 없음
Trigger for constraint posts_user_id_fkey: time=13.588 calls=1
-- posts(user_id) 인덱스 생성 후
Trigger for constraint posts_user_id_fkey: time=0.163 calls=1
```

## 관련 주제

- [무결성 제약 조건](integrity.md)
- [관계형 모델](relational-model.md)
- [기본키 전략(자동 증가, UUID)](../03-modeling/id-strategy.md)

## 출처

- [Database System Concepts 7th Ed. 2장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch2.pdf)
- [PostgreSQL 18: Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [MySQL 8.4: FOREIGN KEY Constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html)
- [MySQL 8.4: restrict_fk_on_non_standard_key](https://dev.mysql.com/doc/refman/8.4/en/server-system-variables.html#sysvar_restrict_fk_on_non_standard_key)
- [E. F. Codd, A Relational Model of Data for Large Shared Data Banks (1970)](https://doi.org/10.1145/362384.362685)
