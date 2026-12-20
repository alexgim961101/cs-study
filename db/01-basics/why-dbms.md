# DBMS를 쓰는 이유

쇼핑몰에서 회원이 주문 버튼을 누르면 주문 한 건이 저장됩니다. 이 장은 그 주문이 사라지거나 틀어지지 않게 저장되기까지 필요한 것을 아홉 노트로 나눠 따라갑니다.

![01장 이야기 지도](images/chapter-map.svg)

가장 단순한 방법은 주문을 파일에 한 줄씩 적는 것입니다. 아래는 주문 파일 `orders.csv`이고, 열은 차례로 주문 번호, 회원 번호, 금액입니다. 서비스가 작을 때는 이것으로 충분해 보입니다. 그런데 서버가 여러 대로 늘고 주문이 몰리면 무엇이 문제가 될까요?

```text
1,42,15000
2,7,8000
```

> DBMS(Database Management System)는 여러 프로그램이 함께 쓰는 데이터를 저장하고, 조회, 동시 변경, 장애 복구, 권한을 한곳에서 관리하는 소프트웨어입니다. MySQL과 PostgreSQL이 DBMS입니다.

## 핵심

### 파일에 직접 저장하면 생기는 문제

주문 파일을 웹 서버, 정산 배치, 관리자 도구가 함께 쓴다고 해 봅니다. 프로그램마다 파일을 읽고 쓰는 코드를 따로 두면 아래 문제가 생깁니다. 표의 무결성(integrity)은 데이터가 정해 둔 규칙을 지키는 성질이고, 원자성(atomicity)은 여러 변경이 전부 반영되거나 전부 취소되는 성질입니다.

| 문제 | 주문 파일에서 생기는 일 |
|---|---|
| 중복과 불일치 | 회원 이름을 주문 파일과 회원 파일에 함께 적으면, 한쪽만 고쳐 두 값이 달라짐 |
| 접근의 어려움 | "회원 42의 주문"처럼 조건이 바뀔 때마다 파일을 읽고 찾는 코드를 새로 짬 |
| 무결성 | "금액은 0보다 큼" 같은 규칙을 프로그램마다 따로 구현하다 하나가 빠짐 |
| 원자성 | 주문을 적고 재고를 줄이는 도중 프로그램이 죽으면 주문만 남음 |
| 동시 접근 | 두 서버가 재고 10을 함께 읽고 각자 9로 쓰면, 주문은 둘인데 재고는 하나만 줄어듦 |
| 보안 | 파일 권한으로는 "금액 열만 못 보게" 같은 제어가 어려움 |

### DBMS가 대신 맡는 일

DBMS를 쓰면 프로그램은 파일을 직접 다루지 않고, DBMS에 저장과 조회를 요청합니다. 이 요청은 SQL이라는 언어로 적습니다. 데이터를 한곳에서 관리하므로 위 문제를 DBMS가 대신 해결합니다.

규칙은 데이터의 구조를 정의할 때 함께 선언합니다. 이렇게 선언한 규칙을 제약 조건이라고 하고, 어떤 프로그램이 쓰든 DBMS가 같은 규칙으로 검사합니다. 함께 반영해야 하는 변경은 트랜잭션(transaction)으로 묶습니다. 트랜잭션은 전부 반영하거나 전부 취소하는 작업 단위입니다. DBMS는 트랜잭션으로 원자성, 동시 변경 제어, 장애 복구를 제공합니다. 트랜잭션은 07장, 장애 복구는 09장에서 다룹니다.

### DBMS가 맞지 않는 경우

DBMS는 요청마다 SQL을 해석하고, 동시 변경을 막는 락(lock)을 걸고, 장애 복구용 로그를 씁니다. 수정이 거의 없고 여러 데이터를 엮어 조회하지도 않는 데이터에는 이 비용만 남습니다. 예를 들어 한 번 쓰고 고치지 않는 대량 접근 로그는 파일이나 객체 스토리지에 두는 편이 낫습니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7 (Docker `postgres:18`)

이 장의 실습은 아래 테이블(행과 열로 된 표)을 씁니다. 괄호 안은 열 이름이고, 노트마다 실습에 필요한 열만 만듭니다.

```text
member(id, email, name, grade)
orders(id, member_id, amount)
order_item(order_id, line_no,
           product_id)
product(id, stock)
cart(member_id, product_id)
review(id, member_id)
```

이 노트의 실습은 `product`의 `id`, `stock`만 씁니다. 재고가 10개인 상품 1번을 두 사람이 동시에 주문하는 상황을 만듭니다. psql은 PostgreSQL에 SQL을 보내는 터미널 프로그램이고, 세션은 DBMS와 맺은 연결 하나입니다. psql 세션 A와 B를 열고 아래 순서로 실행합니다. `BEGIN`은 트랜잭션을 시작하고, `COMMIT`은 그 변경을 확정합니다.

```sql
-- 세션 A: 재고를 1 줄이고 확정은 미룸
BEGIN;
UPDATE product SET stock = stock - 1
 WHERE id = 1;
-- 세션 B: 같은 상품의 재고를 1 줄임
UPDATE product SET stock = stock - 1
 WHERE id = 1;
```

세션 B의 UPDATE는 끝나지 않고 멈춥니다. 이때 세 번째 세션에서 두 세션의 상태를 봅니다. `pg_stat_activity`는 세션마다 지금 하는 일을 보여 주는 PostgreSQL의 시스템 뷰입니다. psql의 `\x`는 결과를 행마다 세로로 보여 주는 설정입니다.

```sql
\x
SELECT state, wait_event_type,
       wait_event
  FROM pg_stat_activity
 WHERE query LIKE 'UPDATE product%';
```

```text
Expanded display is on.
-[ RECORD 1 ]---+--------------------
state           | idle in transaction
wait_event_type | Client
wait_event      | ClientRead
-[ RECORD 2 ]---+--------------------
state           | active
wait_event_type | Lock
wait_event      | transactionid
```

첫 번째 행(RECORD 1)은 세션 A입니다. UPDATE를 마치고 트랜잭션을 연 채 다음 명령을 기다립니다. 두 번째 행은 세션 B입니다. A의 트랜잭션이 끝나기를 기다리며 락에 막혀 있습니다(`Lock`). 세션 A에서 `COMMIT`을 실행하면 B의 UPDATE가 이어서 끝나고, 재고를 조회하면 아래처럼 8입니다.

```text
 stock 
-------
     8
(1 row)
```

DBMS가 같은 행의 변경을 차례로 처리해서 두 주문이 모두 재고에 반영되었습니다.

## 다음 이야기

DBMS를 쓰면 프로그램은 파일을 직접 읽지 않고 DBMS에 요청합니다. 그렇다면 프로그램은 원하는 주문을 어떻게 요청하고, DBMS는 그 주문을 어떻게 찾을까요? [SQL과 데이터 독립성](data-independence.md)에서 이어집니다.

## 관련 주제

- [트랜잭션과 ACID](../07-transaction/acid.md)
- [RDB와 NoSQL 선택 기준](../12-nosql-cache/rdb-vs-nosql.md)

## 출처

- [Database System Concepts 7th Ed. 1장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch1.pdf)
- [CMU 15-445 Fall 2024, Lecture #01 노트](https://15445.courses.cs.cmu.edu/fall2024/notes/01-relationalmodel.pdf)
- [PostgreSQL 18: The Cumulative Statistics System (pg_stat_activity)](https://www.postgresql.org/docs/18/monitoring-stats.html)
