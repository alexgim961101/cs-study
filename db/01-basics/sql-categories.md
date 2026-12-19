# DDL, DML, DCL

> SQL 문을 하는 일에 따라 나눈 분류입니다. DDL은 구조를 정의하고, DML은 데이터를 조회하고 바꾸며, DCL은 권한을 다룹니다.

## 핵심

### 분류

| 분류 | 대표 문장 | 대상 |
|---|---|---|
| DDL | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` | 테이블, 인덱스 같은 객체 |
| DML | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | 행 |
| DCL | `GRANT`, `REVOKE` | 권한 |
| TCL | `COMMIT`, `ROLLBACK`, `SAVEPOINT` | 트랜잭션 |

분류 방식은 자료마다 조금씩 다릅니다. `SELECT`를 DQL로 따로 떼기도 합니다. MySQL 매뉴얼은 `TRUNCATE TABLE`을 DML이 아닌 DDL로 분류하고, `GRANT`는 계정 관리 문장(Account Management Statements)으로 분류합니다.

### 트랜잭션 안에서 실행한 DDL

- MySQL 8.4에서 대부분의 DDL과 계정, 권한 문장(`CREATE USER`, `GRANT` 등)은 실행 전에 열린 트랜잭션을 커밋합니다(implicit commit). 그 뒤에 `ROLLBACK`해도 앞의 DML은 되돌아가지 않습니다.
- MySQL 8.4는 InnoDB 테이블의 `CREATE`, `ALTER`, `DROP`, `TRUNCATE`를 atomic DDL로 처리합니다. 문장 하나는 서버가 중간에 멈춰도 전부 반영되거나 전부 취소됩니다. 그래도 다른 문장과 한 트랜잭션으로 묶을 수는 없습니다.
- PostgreSQL 18에서는 `CREATE TABLE`, `TRUNCATE`, `GRANT`도 트랜잭션 안에서 실행하고 롤백할 수 있습니다. 다만 `CREATE DATABASE`, `CREATE INDEX CONCURRENTLY`처럼 트랜잭션 블록 안에서 실행할 수 없는 문장이 있습니다.

### 실무에서 보이는 곳

- MySQL에서는 마이그레이션 도구가 여러 DDL을 한 트랜잭션으로 묶어도, 중간에 실패하면 앞의 DDL은 이미 반영되어 있습니다. 실패한 지점부터 다시 실행해도 되게 마이그레이션을 작성합니다.
- 애플리케이션 계정에는 필요한 DML 권한만 주고, DDL 권한은 배포용 계정에 둡니다.

## DB에서 확인하기

실행 환경: MySQL 8.4.13, PostgreSQL 18.7(Docker). `acct`에 1행이 있는 상태에서 실행했습니다.

```sql
START TRANSACTION;  -- PostgreSQL에서는 BEGIN으로 실행
INSERT INTO acct VALUES (2, 50);
CREATE TABLE audit (id int);
ROLLBACK;
SELECT count(*) FROM acct;
-- MySQL: 2 (CREATE TABLE 직전에 INSERT가 커밋됨, audit도 남음)
-- PostgreSQL: 1 (INSERT와 CREATE TABLE이 모두 취소됨)
```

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
- [Database System Concepts 7th Ed. 1장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch1.pdf)
