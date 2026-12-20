# NULL과 3값 논리

앞 노트에서 SQL 테이블이 관계형 모델의 릴레이션과 다른 점을 봤습니다. 다른 점이 하나 더 있습니다. 회원 등급을 아직 정하지 않은 회원이 있다면, 그 칸에는 무엇이 들어갈까요? 그리고 "VIP가 아닌 회원"을 찾으면 그 회원도 결과에 나올까요?

> NULL은 칸에 값이 없다는 표시입니다. 0이나 빈 문자열 같은 값이 아니라, 값을 모르거나 아직 정하지 않았다는 뜻입니다.

## 핵심

### NULL과 비교한 결과는 UNKNOWN입니다

SQL의 조건은 참(TRUE), 거짓(FALSE)에 UNKNOWN을 더한 세 가지 결과를 냅니다. 이것을 3값 논리라고 합니다. NULL은 값을 모른다는 뜻이므로, 등급이 NULL인 회원에게 `grade = 'vip'`가 참인지 거짓인지 정할 수 없습니다. 그래서 결과는 UNKNOWN입니다. `NULL = NULL`도 UNKNOWN입니다.

`WHERE`는 조건이 참인 행만 남기고, 거짓이나 UNKNOWN인 행은 버립니다. 그래서 등급이 NULL인 회원은 `grade = 'vip'`의 결과에도, `grade <> 'vip'`의 결과에도 나오지 않습니다. 두 조회의 행 수를 더해도 전체 회원 수보다 적습니다.

### NULL은 전용 연산자로 검사합니다

값이 NULL인지는 `= NULL`이 아니라 `IS NULL`로 검사합니다. NULL끼리도 같다고 보고 비교하려면 PostgreSQL에서는 `IS NOT DISTINCT FROM`을, MySQL에서는 `<=>`를 씁니다.

| 하고 싶은 일 | 쓰는 조건 |
|---|---|
| 등급이 NULL인 회원 찾기 | `grade IS NULL` |
| NULL도 포함해 VIP가 아닌 회원 찾기 | `grade <> 'vip' OR grade IS NULL` |
| 같은 일 (PostgreSQL) | `grade IS DISTINCT FROM 'vip'` |
| 같은 일 (MySQL) | `NOT (grade <=> 'vip')` |

집계 함수도 NULL을 따로 다룹니다. `count(*)`는 행의 수를 세고, `count(grade)`처럼 열을 적으면 NULL이 아닌 값만 셉니다.

### UNIQUE 열에는 NULL이 여러 개 들어갑니다

`UNIQUE`는 열 값이 겹치지 않게 하는 제약입니다. NULL끼리는 같다고 보지 않으므로, `UNIQUE` 열에도 NULL은 여러 개 들어갑니다. MySQL 8.4와 PostgreSQL 18이 모두 그렇습니다. PostgreSQL 18에서 `UNIQUE NULLS NOT DISTINCT`로 선언하면 NULL도 하나만 허용합니다. NULL 자체를 막으려면 `NOT NULL`을 선언합니다.

## DB에서 확인하기

실행 환경: MySQL 8.4.13 (Docker `mysql:8.4`)

이 실습은 `member`의 `id`, `grade` 열만 만듭니다. 등급이 각각 vip, NULL, basic인 회원 세 명을 넣고, `grade = 'vip'`의 결과를 열로 출력합니다. MySQL은 참을 1, 거짓을 0으로 보여 줍니다.

```sql
CREATE TABLE member (
  id int PRIMARY KEY,
  grade varchar(10));
INSERT INTO member VALUES
  (1, 'vip'), (2, NULL), (3, 'basic');
SELECT id, grade,
       grade = 'vip' AS is_vip
  FROM member;
SELECT id FROM member
 WHERE grade <> 'vip';
```

```text
+----+-------+--------+
| id | grade | is_vip |
+----+-------+--------+
|  1 | vip   |      1 |
|  2 | NULL  |   NULL |
|  3 | basic |      0 |
+----+-------+--------+
+----+
| id |
+----+
|  3 |
+----+
```

2번 회원의 `is_vip`는 1도 0도 아닌 NULL, 즉 UNKNOWN입니다. 그래서 `grade <> 'vip'`의 결과에는 3번 회원만 나오고 2번 회원은 빠집니다. 이어서 NULL끼리 비교해 봅니다.

```sql
SELECT NULL = NULL AS eq,
       NULL <=> NULL AS safe_eq,
       NULL IS NULL AS is_null;
```

```text
+------+---------+---------+
| eq   | safe_eq | is_null |
+------+---------+---------+
| NULL |       1 |       1 |
+------+---------+---------+
```

`=`로 비교한 `eq`는 NULL이라, NULL끼리도 같다는 결과가 나오지 않습니다. `<=>`와 `IS NULL`만 1(참)을 돌려줍니다.

## 다음 이야기

NULL은 값을 모른다는 뜻이라 행을 구별하는 데 쓸 수 없습니다. 이름이 같은 회원도 있습니다. 그렇다면 회원 한 명, 주문 한 건은 무엇으로 구별할까요? [기본키와 후보키](keys.md)에서 이어집니다.

## 관련 주제

- [서브쿼리와 집계](../02-sql/subquery-aggregate.md)

## 출처

- [PostgreSQL 18: Comparison Functions and Operators](https://www.postgresql.org/docs/18/functions-comparison.html)
- [PostgreSQL 18: Constraints (Unique Constraints)](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [MySQL 8.4: Working with NULL Values](https://dev.mysql.com/doc/refman/8.4/en/working-with-null.html)
- [MySQL 8.4: Comparison Functions and Operators](https://dev.mysql.com/doc/refman/8.4/en/comparison-operators.html)
