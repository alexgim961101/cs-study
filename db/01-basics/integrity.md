# 무결성 제약 조건

앞 노트에서 외래키는 없는 회원의 주문을 거부했습니다. 주문 금액이 0원이거나 같은 이메일로 두 번 가입하는 일도 막아야 합니다. 이런 규칙은 프로그램에서 확인하면 충분할까요, DB에 선언해야 할까요?

> 무결성 제약 조건은 데이터가 항상 지켜야 하는 규칙을 테이블 구조(스키마)에 선언한 것입니다. DBMS는 규칙을 어기는 INSERT, UPDATE, DELETE를 거부합니다.

## 핵심

### 제약 조건의 종류

| 종류 | 규칙 | SQL |
|---|---|---|
| 개체 무결성 | 기본키는 NULL이 아니고 유일함 | `PRIMARY KEY` |
| 참조 무결성 | 외래키 값은 부모 키에 있거나 NULL | `FOREIGN KEY` |
| 도메인 무결성 | 값이 타입과 허용 범위 안에 있음 | 타입, `NOT NULL`, `CHECK` |

`UNIQUE`는 기본키가 아닌 후보키의 유일성을 지킵니다. `CHECK`는 행마다 조건을 확인하는 제약이고, 주문 금액이라면 `CHECK (amount > 0)`처럼 씁니다.

[인터랙티브: 이 주문을 저장할 수 있을까](../../docs/sim/db/constraint-check.html)

### 프로그램의 확인만으로는 부족한 이유

DB에 쓰는 것은 웹 서버만이 아닙니다. 배치, 다른 서비스, 사람이 직접 실행한 SQL은 웹 서버의 확인 코드를 거치지 않습니다. 제약 조건을 DB에 선언하면 어떤 경로로 쓰든 같은 규칙이 적용됩니다.

동시에 들어온 요청도 문제입니다. 가입 API가 같은 이메일이 있는지 조회하고, 없으면 INSERT한다고 해 봅니다. 두 요청이 거의 동시에 오면 둘 다 조회에서 "없음"을 보고 각자 INSERT합니다. 조회와 INSERT 사이에 다른 요청이 끼어들 수 있기 때문입니다. `email`에 `UNIQUE` 제약이 있으면 두 번째 INSERT가 오류로 실패해서 중복이 남지 않습니다.

### 제약 조건이 있어도 통과하는 값

- `CHECK`는 조건이 거짓일 때만 거부합니다. 값이 NULL이면 결과가 UNKNOWN이라 통과하므로 `NOT NULL`을 함께 선언합니다.
- MySQL은 8.0.16부터 `CHECK`를 검사합니다. 그 전 버전은 `CHECK`를 문법으로만 받고 무시했습니다.
- MySQL에서 strict 모드(잘못된 값을 오류로 거부하는 모드)를 끄면, 잘못된 값을 열에 맞게 고쳐 넣고 경고만 남깁니다. 서버 동작을 정하는 설정 `sql_mode`의 8.4 기본값에는 strict 모드인 `STRICT_TRANS_TABLES`가 들어 있습니다.
- MySQL에서 `foreign_key_checks=0`으로 외래키 검사를 끈 동안 들어간 행은, 검사를 다시 켜도 확인하지 않습니다.

## DB에서 확인하기

실행 환경: PostgreSQL 18.7 (Docker `postgres:18`)

이 실습은 `member`의 `id`, `email`, `name` 열을 쓰고, `email`에 `UNIQUE`를 선언했습니다. psql 세션 A와 B가 같은 이메일로 거의 동시에 가입하는 상황을 만듭니다. 세션 A는 아래 순서로 실행하고, 세션 B는 1초 늦게 시작해 마지막 INSERT 값만 `(2, 'kim@example.com', 'kim2')`로 바꿉니다.

```sql
BEGIN;
-- 같은 이메일이 있는지 조회
SELECT count(*) FROM member
 WHERE email = 'kim@example.com';
-- 2초 뒤, 없으면 가입
INSERT INTO member
VALUES (1, 'kim@example.com', 'kim');
COMMIT;
```

세션 B의 출력입니다.

```text
BEGIN
 count 
-------
     0
(1 row)

ERROR:  duplicate key value violates unique constraint "member_email_key"
DETAIL:  Key (email)=(kim@example.com) already exists.
ROLLBACK
```

세션 A의 조회 결과도 0이었습니다. 두 세션 모두 "없음"을 보고 INSERT했지만, 세션 A만 성공했습니다. 세션 B가 INSERT할 때는 A가 이미 COMMIT한 뒤라서, B의 INSERT는 `UNIQUE` 제약에 막혔습니다. PostgreSQL에서는 오류가 난 트랜잭션은 COMMIT해도 취소되므로 마지막 줄이 `ROLLBACK`입니다. MySQL은 실패한 문장만 취소하고, COMMIT하면 같은 트랜잭션의 나머지 변경은 반영합니다.

A가 아직 COMMIT하지 않았을 때도 따로 확인했습니다. 세션 A가 INSERT한 뒤 3초 동안 COMMIT하지 않게 하고, 1초 뒤 세션 B에서 같은 이메일을 INSERT했습니다. B는 A의 결과를 기다렸고, 명령마다 걸린 시간을 보여 주는 psql의 `\timing`이 1889.469 ms를 보여 준 뒤 같은 오류가 났습니다. 어느 쪽이든 중복 행은 남지 않습니다.

`CHECK`와 NULL은 위 인터랙티브 화면에서 PostgreSQL의 실제 오류 메시지로 볼 수 있습니다.

## 다음 이야기

참조 무결성 덕분에 주문은 항상 있는 회원을 가리킵니다. 그렇다면 탈퇴한 회원을 지울 때, 그 회원의 주문과 장바구니와 리뷰는 어떻게 될까요? [참조 동작](referential-actions.md)에서 이어집니다.

## 관련 주제

- [이상 현상](../03-modeling/anomaly.md)
- [동시성 이상 현상](../07-transaction/anomalies.md)

## 출처

- [PostgreSQL 18: Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [MySQL 8.4: CHECK Constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html)
- [MySQL 8.0: CHECK Constraints](https://dev.mysql.com/doc/refman/8.0/en/create-table-check-constraints.html)
- [MySQL 8.4: Server SQL Modes](https://dev.mysql.com/doc/refman/8.4/en/sql-mode.html)
- [MySQL 8.4: FOREIGN KEY Constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html)
- [Database System Concepts 7th Ed. 4장 슬라이드](https://www.db-book.com/slides-dir/PDF-dir/ch4.pdf)
