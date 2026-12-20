# 01. 데이터베이스 기초 질문

개념을 말로 설명하는 연습용 질문입니다. 답변은 펼쳐서 확인합니다. 작성 형식은 [templates/questions.md](../templates/questions.md)를 따릅니다.

## Q1. 데이터를 DBMS 없이 파일에 직접 저장하면 어떤 문제가 생기는지 설명해 주세요.

관련 노트: [DBMS를 쓰는 이유](why-dbms.md), [SQL과 데이터 독립성](data-independence.md)

<details>
<summary>핵심 답변</summary>

- DBMS는 여러 프로그램이 함께 쓰는 데이터의 저장, 조회, 동시 변경, 장애 복구, 권한을 한곳에서 관리합니다.
- 파일로 관리하면 같은 정보가 여러 파일에 중복되고, 규칙이 프로그램마다 따로 구현됩니다.
- 이체 도중 프로세스가 죽으면 일부만 반영되고, 두 프로세스가 같은 값을 덮어쓰면 한쪽 변경이 사라집니다.
- 예를 들어 서버 두 대가 같은 JSON 파일에서 잔액 100을 읽고 각자 50을 빼서 쓰면, 결과는 0이 아니라 50입니다.

</details>

### Q1-1. 물리적 데이터 독립성이 무엇이고, 실무에서 어디서 체감하나요?

<details>
<summary>답변</summary>

- 저장 구조가 바뀌어도 애플리케이션 코드는 바꾸지 않아도 되는 성질입니다.
- SQL은 무엇을 원하는지만 쓰고, 접근 경로는 옵티마이저가 고르기 때문에 가능합니다.
- 인덱스를 추가하면 같은 SQL의 실행 계획이 전체 스캔에서 인덱스 스캔으로 바뀔 수 있습니다. 애플리케이션은 배포하지 않아도 됩니다.
- 다만 옵티마이저는 통계로 조건에 맞는 행 수를 예상하고 더 쌀 것으로 보이는 방법을 고릅니다. PostgreSQL 18에서 20만 행 중 99%가 `done`인 `status` 열에 인덱스를 만들었더니, `status = 'done'`은 Seq Scan, 1%인 `lost`는 Index Scan을 골랐습니다.

</details>

### Q1-2. 반대로 DBMS를 쓰지 않는 편이 나은 경우는 언제인가요?

<details>
<summary>답변</summary>

- 갱신과 조인(여러 테이블의 행을 열 값으로 이어 붙이는 조회)이 거의 없고, 동시 수정이나 제약 검사가 필요 없는 데이터입니다.
- 예를 들어 쓰기만 하는 대량 로그 보관에서는 DBMS의 파싱, 락, 로그 쓰기가 비용만 됩니다.
- 이런 데이터는 파일이나 객체 스토리지에 두고, 필요할 때 분석 도구로 읽는 편이 낫습니다.

</details>

## Q2. 관계형 모델의 릴레이션과 실제 SQL 테이블은 어떻게 다른지 설명해 주세요.

관련 노트: [관계형 모델](relational-model.md), [NULL과 3값 논리](null.md)

<details>
<summary>핵심 답변</summary>

- 릴레이션은 튜플의 집합입니다. 튜플 순서가 없고, 같은 튜플이 두 번 나오지 않습니다.
- SQL 테이블은 키가 없으면 같은 행을 여러 번 저장할 수 있고, NULL이 있습니다.
- `ORDER BY`가 없으면 행 순서는 정해지지 않습니다. PostgreSQL에서는 UPDATE 한 번으로 조회 순서가 바뀌는 것을 볼 수 있습니다.
- 그래서 순서가 필요하면 `ORDER BY`를, 중복을 막으려면 PK나 UNIQUE를 명시합니다.

</details>

### Q2-1. NULL이 있는 열을 `WHERE` 조건에 쓰면 어떤 일이 생기나요?

<details>
<summary>답변</summary>

- NULL과 비교한 결과는 UNKNOWN이고, `WHERE`는 참인 행만 남깁니다.
- 그래서 `dept = 'a'`의 결과 수와 `dept <> 'a'`의 결과 수를 더해도 전체 행 수보다 적을 수 있습니다.
- NULL은 `IS NULL`로 검사합니다. NULL끼리 같다고 보는 비교는 PostgreSQL의 `IS NOT DISTINCT FROM`, MySQL의 `<=>`입니다.
- `COUNT(dept)`처럼 열을 지정한 집계도 NULL을 세지 않습니다.

</details>

## Q3. 슈퍼키, 후보키, 기본키, 대체키의 관계를 예를 들어 설명해 주세요.

관련 노트: [기본키와 후보키](keys.md)

<details>
<summary>핵심 답변</summary>

- 슈퍼키는 행을 유일하게 식별하는 열 집합이고, 후보키는 그중 열을 더 뺄 수 없는 최소 집합입니다.
- 기본키는 후보키 중 대표로 고른 하나이고, 나머지 후보키가 대체키입니다.
- 회원 테이블에서 `{id, name}`은 슈퍼키이지만 `name`을 빼도 유일하므로 후보키가 아닙니다. `{id}`와 `{email}`이 후보키입니다.
- `id`를 기본키로 고르면 `email`은 대체키가 되고, `UNIQUE NOT NULL`로 선언합니다.

</details>

### Q3-1. 후보키가 여러 개일 때 기본키는 어떤 기준으로 고르나요?

<details>
<summary>답변</summary>

- 값이 바뀌지 않고, 항상 있고, 짧은 키를 고릅니다.
- 기본키 값이 바뀌면 그 값을 참조하는 외래키를 모두 함께 고쳐야 하기 때문입니다.
- 이메일은 사용자가 바꿀 수 있으므로, 보통 대리키(업무 의미 없이 행을 구별하려고 붙인 번호) `id`를 기본키로 두고 `email`에는 UNIQUE를 겁니다.

</details>

## Q4. 외래키를 걸면 어떤 비용이 생기고, MySQL과 PostgreSQL은 어떻게 다른지 설명해 주세요.

관련 노트: [외래키](foreign-key.md)

<details>
<summary>핵심 답변</summary>

- 외래키는 자식 열 값이 부모 테이블의 키에 있어야 한다는 제약입니다.
- 자식 행을 넣거나 바꿀 때는 부모 키를 찾고, 부모 행을 지우거나 키를 바꿀 때는 참조하는 자식 행을 찾습니다.
- MySQL InnoDB는 FK 열에 인덱스가 없으면 자동으로 만들지만, PostgreSQL은 만들지 않습니다.
- PostgreSQL에서 FK 열 인덱스가 없으면 부모 행 하나를 지울 때 자식 테이블을 전체 스캔합니다. 주문 50만 건에서 주문이 없는 회원 한 명을 지운 실험에서, 외래키 검사 시간이 17.764ms에서 인덱스 생성 후 0.165ms로 줄었습니다.

</details>

### Q4-1. 운영 중인 PostgreSQL에서 부모 테이블 DELETE가 느리면 무엇을 확인하나요?

<details>
<summary>답변</summary>

- `EXPLAIN ANALYZE`로 DELETE를 실행해 `Trigger for constraint ...: time=` 줄을 봅니다. 이 시간이 크면 FK 검사가 원인입니다.
- `\d <자식 테이블>`로 FK 열에 인덱스가 있는지 확인합니다.
- `EXPLAIN ANALYZE`는 DELETE를 실제로 실행하므로 `BEGIN`과 `ROLLBACK` 사이에서 실행합니다.

</details>

### Q4-2. 외래키를 아예 쓰지 않기로 하는 팀도 있습니다. 그 선택의 장단점은 무엇인가요?

<details>
<summary>답변</summary>

- 장점은 쓰기마다 하는 참조 검사가 없어지고, 테이블을 서로 다른 DB 서버로 나눌 때 제약에 묶이지 않는 점입니다.
- 단점은 부모 없는 자식 행, 즉 고아 행이 생길 수 있고, 정합성(데이터끼리 서로 어긋나지 않는 상태)을 애플리케이션이 모두 책임져야 하는 점입니다.
- 배치나 수동 쿼리는 애플리케이션 검사를 거치지 않으므로, 고아 행을 찾는 점검 쿼리를 정기적으로 실행합니다.

</details>

## Q5. 무결성 규칙을 애플리케이션 검증만이 아니라 DB 제약 조건으로도 선언해야 하는 이유를 설명해 주세요.

관련 노트: [무결성 제약 조건](integrity.md)

<details>
<summary>핵심 답변</summary>

- 무결성 제약 조건은 개체 무결성(PK), 참조 무결성(FK), 도메인 무결성(타입, NOT NULL, CHECK)으로 나눕니다.
- DB에 선언하면 배치, 다른 서비스, 수동 쿼리까지 모든 경로가 같은 규칙을 따릅니다.
- 애플리케이션의 "조회해서 없으면 INSERT" 검사는 동시 요청 두 개가 모두 통과할 수 있습니다.
- 이메일 열에 UNIQUE가 있으면 두 번째 INSERT가 중복 키 오류로 실패하므로 중복이 남지 않습니다.

</details>

### Q5-1. 제약 조건을 걸었는데도 잘못된 데이터가 들어가는 경우는 어떤 것이 있나요?

<details>
<summary>답변</summary>

- `CHECK`는 조건이 거짓일 때만 거부하므로, NULL 값은 통과합니다.
- MySQL에서 strict 모드를 끄면 범위를 넘는 값이 가까운 값으로 바뀌어 들어가고 경고만 남습니다.
- MySQL에서 `foreign_key_checks=0`으로 적재한 행은 설정을 다시 켜도 검사하지 않습니다.
- MySQL 8.0.16 이전 버전은 `CHECK`를 무시했으므로, 오래된 서버에서 옮긴 데이터는 따로 점검합니다.

</details>

## Q6. 부모 행을 지울 때 자식 행을 어떻게 처리할지, 참조 동작을 어떤 기준으로 고르는지 설명해 주세요.

관련 노트: [참조 동작](referential-actions.md)

<details>
<summary>핵심 답변</summary>

- 참조 동작은 부모 행을 지우거나 부모 키를 바꿀 때 자식 행을 어떻게 처리할지 외래키에 정해 두는 규칙입니다. `ON DELETE`, `ON UPDATE` 뒤에 적습니다.
- 기본값 `NO ACTION`과 `RESTRICT`는 자식 행이 있으면 거부하고, `CASCADE`는 자식 행도 지우고, `SET NULL`은 외래키 값만 NULL로 바꿉니다.
- 자식 데이터가 부모 없이도 의미가 있는지로 고릅니다. 주문은 정산과 환불에 필요하므로 거부, 장바구니는 `CASCADE`, 리뷰는 작성자만 비우는 `SET NULL`이 맞습니다.
- `SET NULL`을 쓰려면 외래키 열이 NULL을 허용해야 하고, 그 열을 읽는 코드는 작성자가 없는 경우를 처리해야 합니다.

</details>

### Q6-1. `ON DELETE CASCADE`는 언제 쓰고, 언제 피하나요?

<details>
<summary>답변</summary>

- 자식 행이 부모 없이는 의미가 없을 때 씁니다. 예를 들어 주문을 지우면 주문 상세도 지우고, 회원을 지우면 장바구니도 지웁니다.
- 회원과 주문처럼 서로 독립된 대상이면 `RESTRICT`나 `NO ACTION`으로 두고, 지울 때 명시적으로 처리합니다.
- CASCADE를 쓰면 DELETE 한 번이 여러 테이블의 많은 행을 지울 수 있어, 실수했을 때 피해 범위가 커집니다.

</details>

### Q6-2. `NO ACTION`과 `RESTRICT`는 무엇이 다른가요?

<details>
<summary>답변</summary>

- 둘 다 자식 행이 있으면 부모 행 삭제를 거부합니다. 차이는 검사를 트랜잭션 끝으로 미룰 수 있느냐입니다.
- PostgreSQL에서 외래키를 `DEFERRABLE INITIALLY DEFERRED`로 선언하면 `NO ACTION` 검사를 COMMIT까지 미룹니다. `RESTRICT`는 미룰 수 없어 DELETE하는 순간 거부합니다.
- `DEFERRABLE INITIALLY IMMEDIATE`로 선언해 두면 평소에는 바로 검사하고, 필요한 트랜잭션에서만 `SET CONSTRAINTS <제약 이름> DEFERRED`로 미룹니다. 부모 행을 지웠다가 다시 넣는 작업처럼 중간에 규칙이 잠시 깨지는 작업에 씁니다.
- MySQL InnoDB는 `DEFERRABLE`을 지원하지 않으므로 `NO ACTION`도 `RESTRICT`처럼 바로 검사합니다.

</details>

## Q7. DDL, DML, DCL을 구분하고, 트랜잭션 안에서 DDL을 실행하면 MySQL과 PostgreSQL이 어떻게 다른지 설명해 주세요.

관련 노트: [DDL, DML, DCL](sql-categories.md)

<details>
<summary>핵심 답변</summary>

- DDL은 테이블 같은 객체를 정의하고(`CREATE`, `ALTER`, `DROP`), DML은 행을 다루고(`SELECT`, `INSERT`, `UPDATE`, `DELETE`), DCL은 권한을 다룹니다(`GRANT`, `REVOKE`).
- MySQL 8.4에서 DDL과 `GRANT` 같은 계정 문장은 열린 트랜잭션을 먼저 커밋합니다. 그 뒤 `ROLLBACK`해도 앞의 DML은 남습니다.
- PostgreSQL 18은 `CREATE TABLE`, `TRUNCATE`, `GRANT`도 트랜잭션 안에서 롤백할 수 있습니다. `CREATE DATABASE`, `CREATE INDEX CONCURRENTLY`는 트랜잭션 블록 안에서 실행할 수 없습니다.
- 그래서 MySQL 마이그레이션은 중간에 실패해도 다시 실행할 수 있게 작성합니다.

</details>

### Q7-1. MySQL에서 `TRUNCATE TABLE`과 `DELETE`는 어떻게 다른가요?

<details>
<summary>답변</summary>

- `DELETE`는 DML이라 `WHERE`로 범위를 정할 수 있고, 트랜잭션 안에서 롤백할 수 있습니다.
- `TRUNCATE TABLE`은 DDL로 분류되고 암묵적 커밋을 일으키므로 롤백할 수 없습니다.
- `TRUNCATE TABLE`은 `AUTO_INCREMENT`를 처음 값으로 되돌리고, ON DELETE 트리거(행을 지울 때 DBMS가 자동으로 실행하도록 등록한 함수)를 실행하지 않습니다. 다른 테이블의 FK가 참조하는 InnoDB 테이블에서는 실패합니다.

</details>

### Q7-2. 운영 DB의 계정 권한은 어떻게 나누나요?

<details>
<summary>답변</summary>

- 애플리케이션 계정에는 자기 스키마의 DML 권한만 줍니다.
- 테이블 변경은 배포용 계정이 하고, 분석이나 조회용 계정은 `SELECT`만 받습니다.
- 권한은 `GRANT`와 `REVOKE`로 바꾸고, MySQL은 `SHOW GRANTS FOR <계정>`, PostgreSQL은 `\dp <테이블>`로 확인합니다.

</details>
