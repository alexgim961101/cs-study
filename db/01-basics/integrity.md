# 무결성 제약 조건

> 무결성 제약 조건은 데이터가 항상 지켜야 하는 규칙을 스키마에 선언한 것입니다. DBMS는 규칙을 어기는 INSERT, UPDATE, DELETE를 거부합니다.

## 핵심

### 종류

| 종류 | 규칙 | SQL |
|---|---|---|
| 개체 무결성 | PK는 NULL이 아니고 유일 | `PRIMARY KEY` |
| 참조 무결성 | FK 값은 부모 키에 있거나 NULL | `FOREIGN KEY` |
| 도메인 무결성 | 값이 타입과 허용 범위 안에 있음 | 타입, `NOT NULL`, `CHECK` |

`UNIQUE`는 PK가 아닌 후보키의 유일성을 지킵니다.

### 참조 동작

부모 행을 지우거나 부모 키를 바꿀 때 자식 행을 어떻게 할지 정합니다.

- `NO ACTION`(기본값), `RESTRICT`: 참조하는 자식 행이 있으면 거부
- `CASCADE`: 자식 행도 함께 삭제하거나 변경
- `SET NULL`: 자식 행의 FK 값을 NULL로 변경

PostgreSQL에서 `DEFERRABLE`로 선언한 `NO ACTION` 제약은 검사를 트랜잭션 끝으로 미룰 수 있습니다. `RESTRICT`는 미룰 수 없습니다. MySQL InnoDB에서는 둘 다 즉시 거부합니다.

### 흔한 오해

- `CHECK`는 조건이 거짓일 때만 거부합니다. 값이 NULL이면 결과가 UNKNOWN이라 통과하므로 `NOT NULL`을 함께 씁니다.
- MySQL 8.0.16 이전 버전은 `CHECK`를 파싱만 하고 무시했습니다.
- MySQL에서 strict 모드(8.4 기본값의 `STRICT_TRANS_TABLES`)를 끄면, 잘못된 값을 열에 맞게 조정해 넣고 경고만 남깁니다.
- MySQL에서 `foreign_key_checks=0` 동안 들어간 행은 다시 켜도 검사하지 않습니다.

### 애플리케이션 검사만으로 부족한 이유

배치, 다른 서비스, 수동 쿼리는 애플리케이션 검사를 거치지 않습니다. 또 "조회해서 없으면 INSERT"하는 검사는 동시 요청 두 개가 모두 통과할 수 있습니다. `UNIQUE` 제약이 있으면 두 번째 INSERT는 오류로 실패합니다.

## DB에서 확인하기

실행 환경: MySQL 8.4.13, PostgreSQL 18.7(Docker)

```sql
CREATE TABLE product (id int PRIMARY KEY, price int CHECK (price > 0));
INSERT INTO product VALUES (1, NULL);  -- 두 DBMS 모두 성공
INSERT INTO product VALUES (2, 0);
-- MySQL: Check constraint 'product_chk_1' is violated.
-- PostgreSQL: new row for relation "product" violates
--             check constraint "product_price_check"
```

## 관련 주제

- [키(기본키, 후보키, 외래키)](keys.md)
- [관계형 모델](relational-model.md)
- [이상 현상](../03-modeling/anomaly.md)
- [동시성 이상 현상](../07-transaction/anomalies.md)

## 출처

- [PostgreSQL 18: Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [MySQL 8.4: FOREIGN KEY Constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html)
- [MySQL 8.4: CHECK Constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html)
- [MySQL 8.0: CHECK Constraints](https://dev.mysql.com/doc/refman/8.0/en/create-table-check-constraints.html)
- [MySQL 8.4: Server SQL Modes](https://dev.mysql.com/doc/refman/8.4/en/sql-mode.html)
- [Database System Concepts 7th Ed. 4장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch4.pdf)
