# AI 시대, 개발자여 아키텍트로 오라!

| 항목 | 내용 |
|---|---|
| 종류 | 강의 (8개 섹션, 59편) |
| 저자 | 코딩하는기술사 |
| 판과 확인일 | 2026-12-25에 목차 확인 |
| 링크 | [인프런 강의 소개](https://www.inflearn.com/course/in-the-age-of-ai-dev) |

## 반영표

경로는 `architecture/` 기준입니다. 상태는 `대기`, `반영`, `제외` 중 하나입니다. `제외`에는 이유를 함께 적습니다. 반영할 곳은 강의 제목만 보고 정했으므로, 강의를 본 뒤 고칩니다.

### 섹션 1. 소프트웨어 아키텍처 개요

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| 소프트웨어 아키텍처 정의 | `01-overview/architecture-definition.md` | 반영 |
| 아키텍처와 설계의 차이점 | `01-overview/architecture-vs-design.md` | 대기 |
| 건축과 소프트웨어 | `01-overview/architect-role.md` | 대기 |
| 아키텍트의 역할과 책임 | `01-overview/architect-role.md` | 대기 |
| 한국 SW회사의 아키텍트 현실 | `01-overview/architect-role.md` | 대기 |

### 섹션 2. 아키텍처와 품질

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| 품질 요구사항 | `02-quality/quality-requirements.md` | 대기 |
| ISO/IEC 25010 품질모델 | `02-quality/quality-model.md` | 대기 |
| 요구사항에 없는 품질 찾기 | `02-quality/quality-discovery.md` | 대기 |
| 품질 목표 설정 방법 | `02-quality/quality-goal.md` | 대기 |
| 품질 시나리오 | `02-quality/quality-scenario.md` | 대기 |
| 트레이드오프 | `02-quality/tradeoff.md` | 대기 |

### 섹션 3. 아키텍처 설계의 접근법과 원칙

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| 아키텍처 설계의 언어 | `03-design/design-vocabulary.md` | 대기 |
| 아키텍처 드라이버 | `02-quality/architecture-drivers.md` | 대기 |
| 아키텍처 전술 | `04-tactics/tactics-overview.md` | 대기 |
| 모듈성 | `03-design/modularity.md` | 대기 |
| 컴포넌트 분할의 기준 | `03-design/component-partitioning.md` | 대기 |
| 도메인 주도 설계(DDD) | `../design-pattern/06-architecture/ddd-basics.md` | 대기 |
| 인터페이스 설계의 핵심 | `03-design/interface-design.md` | 대기 |
| 횡단관심사란 | `03-design/cross-cutting.md` | 대기 |

### 섹션 4. 아키텍처 스타일과 패턴

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| 아키텍처 스타일 ① 모놀리식 계열 | `05-style/monolithic-styles.md` | 대기 |
| 아키텍처 스타일 ② 분산 계열과 선택 기준 | `05-style/distributed-styles.md`, `05-style/style-selection.md` | 대기 |
| 아키텍처 패턴이란? | `05-style/style-vs-pattern.md` | 대기 |
| 아키텍처 패턴 지도 | `05-style/pattern-map.md` | 대기 |
| CQRS 패턴 | `../design-pattern/07-distributed/cqrs-event-sourcing.md` | 대기 |
| Saga 패턴 (1987 논문) | `../design-pattern/07-distributed/saga.md` | 대기 |
| Saga 패턴 (Chris Richardson) | `../design-pattern/07-distributed/saga.md` | 대기 |
| API Gateway 패턴 | `../design-pattern/07-distributed/api-gateway-bff.md` | 대기 |
| Circuit Breaker 패턴 | `../design-pattern/08-resilience/circuit-breaker.md` | 대기 |
| 이벤트 소싱 패턴 | `../design-pattern/07-distributed/cqrs-event-sourcing.md` | 대기 |
| Strangler Fig 패턴 | `07-evaluation/legacy-migration.md` | 대기 |
| 헥사고날 아키텍처 | `../design-pattern/06-architecture/hexagonal-clean.md` | 대기 |
| Queue-Based Load Leveling 패턴 | `04-tactics/performance-tactics.md` | 대기 |

### 섹션 5. 아키텍처 문서화와 평가

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| 4+1 View Model | `06-documentation/view-model.md` | 대기 |
| C4 Model | `06-documentation/c4-model.md` | 대기 |
| ADR | `06-documentation/adr.md` | 대기 |
| arc42 | `06-documentation/arc42.md` | 대기 |
| 아키텍처 평가하기(ATAM) | `07-evaluation/atam.md` | 대기 |
| 아키텍처 리뷰, 가볍게 하는 방법 | `07-evaluation/lightweight-review.md` | 대기 |

### 섹션 6. 실전 설계 훈련

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| 대규모 트래픽을 만나면 제일 먼저 할 일 | `09-case/traffic-first-steps.md` | 대기 |
| 분산의 유형 | `05-style/distributed-styles.md` | 대기 |
| 횡단관심사 설계 | `03-design/cross-cutting.md` | 대기 |
| 고객 요구에서 설계로 가는 접근법 | `09-case/requirements-to-design.md` | 대기 |
| 선착순 예매 좌석 선점과 만료 설계 | `09-case/limited-stock.md` | 대기 |
| 결제 정합성과 장애 복구 설계 | `09-case/payment-consistency.md` | 대기 |
| Transactional Outbox 패턴 | `../design-pattern/07-distributed/outbox.md` | 대기 |
| B2B API 인증·인가 설계 | `09-case/partner-api-auth.md` | 대기 |
| 대용량 게임 로그 시스템 | `09-case/log-pipeline.md` | 대기 |
| Redis는 왜 싱글 스레드를 선택했을까? | `09-case/redis-design.md` | 대기 |
| Kafka는 왜 이렇게 설계됐을까? | `09-case/kafka-design.md` | 대기 |

### 섹션 7. 운영을 고려한 아키텍처 설계

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| SLI·SLO·Error Budget | `08-operation/slo-error-budget.md` | 대기 |
| 모니터링 1: Four Golden Signals | `08-operation/monitoring-signals.md` | 대기 |
| 모니터링 2: USE와 RED | `08-operation/monitoring-signals.md` | 대기 |
| 모니터링 3: 비교와 적용 | `08-operation/monitoring-signals.md` | 대기 |
| 무중단 배포 아키텍처 | `08-operation/zero-downtime-deployment.md` | 대기 |

### 섹션 8. 아키텍트 성장과 리더십

| 단위 | 반영할 곳 | 상태 |
|---|---|---|
| 아키텍처 결정을 설득하는 법 | `10-organization/persuasion.md` | 대기 |
| 갈등을 다루는 아키텍트의 전략 | `10-organization/conflict.md` | 대기 |
| 시니어 개발자는 무엇이 다른가? | `10-organization/architect-growth.md` | 대기 |
| 아키텍트 성장 로드맵 4단계 | `10-organization/architect-growth.md` | 대기 |
| AI가 코드를 짜는 시대 | `10-organization/architect-growth.md` | 대기 |

## 다른 자료와 다른 점

아직 없습니다.
