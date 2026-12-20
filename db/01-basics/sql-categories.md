# DDL, DML, DCL

지금까지 테이블을 만들고(CREATE TABLE), 주문을 넣고(INSERT), 회원을 지웠습니다(DELETE). 같은 SQL이지만 테이블을 만드는 문장과 행을 다루는 문장은 하는 일이 다릅니다. 주문 INSERT와 CREATE TABLE을 한 트랜잭션에서 실행하고 ROLLBACK하면, 어디까지 되돌아갈까요?

> SQL 문은 하는 일에 따라 나눕니다. DDL(Data Definition Language)은 테이블 같은 구조를 정의하고, DML(Data Manipulation Language)은 행을 조회하고 바꾸며, DCL(Data Control Language)은 권한을 다룹니다. TCL(Transaction Control Language)은 트랜잭션을 확정하거나 취소합니다.

## 핵심

### 하는 일에 따른 분류

| 분류 | 대표 문장 |
|---|---|
| DDL | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| DML | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| DCL | `GRANT`, `REVOKE` |
| TCL | `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

`SELECT`를 DQL(Data Query Language)로 따로 떼는 자료도 있습니다. MySQL 매뉴얼은 `TRUNCATE TABLE`을 DML이 아닌 DDL로, `GRANT`를 계정 관리 문장(Account Management Statements)으로 분류합니다.

### 트랜잭션 안의 DDL은 DBMS마다 다르게 동작합니다

MySQL 8.4에서 대부분의 DDL과 `CREATE USER`, `GRANT` 같은 계정 관리 문장은, 실행하기 전에 열려 있던 트랜잭션을 먼저 커밋(COMMIT으로 확정)합니다. 이것을 암묵적 커밋(implicit commit)이라고 합니다. 그래서 그 뒤에 `ROLLBACK`해도 앞의 INSERT는 되돌아가지 않습니다.

MySQL 8.4는 InnoDB 테이블의 `CREATE`, `ALTER`, `DROP`, `TRUNCATE`를 atomic DDL로 처리합니다. 서버가 중간에 멈춰도 문장 하나는 전부 반영되거나 전부 취소됩니다. 그래도 다른 문장과 한 트랜잭션으로 묶을 수는 없습니다.

PostgreSQL 18에서는 `CREATE TABLE`, `TRUNCATE`, `GRANT`도 트랜잭션 안에서 실행하고 되돌릴 수 있습니다. 다만 `CREATE DATABASE`, `CREATE INDEX CONCURRENTLY`처럼 트랜잭션 블록 안에서 실행할 수 없는 문장이 있습니다.

[인터랙티브: ROLLBACK은 어디까지 되돌리나](../../docs/sim/db/ddl-rollback.html)

### 실무에서 보이는 곳

테이블 구조를 바꾸는 SQL 파일을 마이그레이션이라고 합니다. MySQL에서는 마이그레이션 도구가 DDL을 한 트랜잭션으로 묶어도, 중간에 실패하면 앞의 DDL은 이미 반영되어 있습니다. 그래서 마이그레이션은 다시 실행해도 되게 작성합니다.

## DB에서 확인하기

실행 환경: MySQL 8.4.13, PostgreSQL 18.7 (Docker)

이 실습은 `orders`의 세 열을 쓰고, 주문 `(1, 1, 15000)` 1건이 있는 상태에서 아래를 실행합니다. PostgreSQL에서는 `START TRANSACTION` 대신 `BEGIN`으로 실행했습니다.

```sql
START TRANSACTION;
INSERT INTO orders
VALUES (2, 1, 8000);
CREATE TABLE audit (id int);
ROLLBACK;
SELECT count(*) FROM orders;
```

MySQL의 출력입니다.

```text
+----------+
| count(*) |
+----------+
|        2 |
+----------+
```

PostgreSQL의 출력입니다.

```text
 count 
-------
     1
(1 row)
```

MySQL에서는 CREATE TABLE 직전에 INSERT가 커밋되어 주문이 2건이 되었고, `audit` 테이블도 남았습니다. PostgreSQL에서는 INSERT와 CREATE TABLE이 모두 취소되어 주문이 1건 그대로였습니다.

## 다음 이야기

이 장의 질문은 "주문 한 건이 사라지거나 틀어지지 않게 저장하려면 무엇이 필요한가"였습니다. 답을 모으면 아래와 같습니다.

1. 주문을 DBMS에 저장해 동시 변경과 장애 복구를 맡깁니다.
2. 주문을 테이블의 행으로 담고, 기본키로 주문 한 건을 구별합니다.
3. 외래키로 주문이 실제 회원을 가리키게 하고, 참조 동작으로 회원을 지울 때 주문을 지킵니다.
4. 금액 같은 규칙은 제약 조건으로 선언해, 어떤 경로로 쓰든 DBMS가 검사하게 합니다.
5. 함께 반영할 변경은 한 트랜잭션으로 묶습니다. 단, DDL은 DBMS에 따라 바로 확정될 수 있습니다.

저장한 주문은 이제 조회하고 집계합니다. SQL 한 문장은 어떤 순서로 실행될까요? [02. SQL](../02-sql/README.md)의 SQL 실행 순서에서 이어집니다.

## 관련 주제

- [트랜잭션과 ACID](../07-transaction/acid.md)
- [운영 중 스키마 변경](../13-operation/online-ddl.md)
- [SQL Injection과 권한 관리](../13-operation/sql-injection.md)

## 출처

- [MySQL 8.4: Statements That Cause an Implicit Commit](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html)
- [MySQL 8.4: SQL Statements](https://dev.mysql.com/doc/refman/8.4/en/sql-statements.html)
- [MySQL 8.4: Atomic Data Definition Statement Support](https://dev.mysql.com/doc/refman/8.4/en/atomic-ddl.html)
- [MySQL 8.4: TRUNCATE TABLE Statement](https://dev.mysql.com/doc/refman/8.4/en/truncate-table.html)
- [PostgreSQL 18: TRUNCATE](https://www.postgresql.org/docs/18/sql-truncate.html)
- [PostgreSQL 18: CREATE DATABASE](https://www.postgresql.org/docs/18/sql-createdatabase.html)
- [PostgreSQL 18: CREATE INDEX (Building Indexes Concurrently)](https://www.postgresql.org/docs/18/sql-createindex.html)
