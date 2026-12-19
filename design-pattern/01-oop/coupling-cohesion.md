# 결합도와 응집도

> 결합도(coupling)는 모듈 사이의 의존 강도이고, 응집도(cohesion)는 한 모듈 안의 요소가 같은 목적으로 묶인 정도입니다.

## 핵심

### 왜 따지나

- Martin Fowler는 한 모듈을 고칠 때 다른 모듈도 고쳐야 한다면 결합이 있다고 설명합니다.
- 결합이 강하면 변경과 오류가 다른 모듈로 번집니다. 1974년 Stevens, Myers, Constantine은 이를 파급 효과(ripple effect)라고 불렀습니다.
- 목표는 낮은 결합도와 높은 응집도입니다. 관련된 요소를 한 모듈에 모으면 모듈 사이의 연결도 줄어듭니다.

### 연결 방식과 결합의 강도

- 데이터만 넘기는 연결이 가장 약합니다. 예: `calcFee(amount, grade)`
- 쓰지 않는 요소까지 넘기면 결합이 커집니다. `userId`만 필요한데 HTTP 요청 객체를 통째로 넘기면 배치 작업이나 메시지 컨슈머에서 재사용하기 어렵습니다.
- `send(user, true)`처럼 플래그로 상대의 내부 흐름을 정하면 제어 결합입니다. 기능별 함수로 나누면 플래그가 사라집니다.
- 전역 데이터를 공유하면 그 데이터를 쓰는 모든 모듈이 서로 묶입니다. 1974년 논문은 N개 요소를 모듈 M개가 공유하면 변경이 번지는 경로가 N × M × (M - 1)개라고 계산합니다.
- 다른 모듈의 내부 요소를 직접 참조하거나 고치는 연결이 가장 강합니다.

### 응집도

- 가장 높은 단계는 모든 요소가 기능 하나를 위해 모인 기능적 응집(functional)입니다.
- 가장 낮은 단계는 관계없는 코드를 모은 우연적 응집(coincidental)입니다. `utils.ts`, `CommonService`가 흔한 예입니다.
- Robert C. Martin은 같은 이유로 바뀌는 것은 모으고, 다른 이유로 바뀌는 것은 나누라고 표현합니다.

### 흔한 오해

결합을 없애는 것이 목표가 아닙니다. 모듈은 협력해야 하므로 의존의 수와 방향을 관리해야 합니다.

## 관련 주제

- [객체지향의 특징](oop-features.md)
- [인터페이스와 추상 클래스](interface-abstract.md)
- [단일 책임 원칙(SRP)](../02-principles/srp.md)
- [DRY, KISS, YAGNI, 디미터 법칙](../02-principles/other-principles.md)

## 출처

- [W. P. Stevens, G. J. Myers, L. L. Constantine, Structured Design, IBM Systems Journal 13(2), 1974](https://doi.org/10.1147/sj.132.0115)
- [Martin Fowler, Reducing Coupling, IEEE Software (2001)](https://martinfowler.com/ieeeSoftware/coupling.pdf)
- [Robert C. Martin, The Single Responsibility Principle (2014)](https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html)
