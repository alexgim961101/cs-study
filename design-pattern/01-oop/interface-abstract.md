# 인터페이스와 추상 클래스

> 인터페이스는 객체가 지켜야 할 메서드 형태(계약)만 정하고, 추상 클래스는 계약에 공통 구현과 상태를 더한, 직접 만들 수 없는 클래스입니다.

## 핵심

### 차이

| 구분 | 인터페이스 | 추상 클래스 |
|---|---|---|
| 구현 코드 | 없음 | 둘 수 있음 |
| 필드 | 형태만 선언 | 값과 상태 보유 |
| 한 클래스에서 | 여러 개 `implements` | 하나만 `extends` |
| 실행 시점 | 사라짐 | 클래스로 남음 |

### TypeScript에서 다른 점

- 타입 호환성을 구조로 판단합니다(structural typing). `implements`가 없어도 메서드 형태가 맞으면 인터페이스 타입에 대입할 수 있습니다.
- `implements`는 계약을 지키는지 선언한 곳에서 검사할 뿐이고, 클래스의 타입을 바꾸지 않습니다.
- 인터페이스는 실행 시점에 없으므로 `instanceof`로 검사할 수 없습니다. 판별용 필드나 타입 가드 함수를 씁니다.
- `abstract`도 타입 검사 단계의 규칙입니다. Node는 타입을 지우기만 하고 검사하지 않으므로 `tsc`를 따로 실행해야 합니다.

### 어떻게 고르나

- 저장소, 외부 API 클라이언트처럼 모듈 경계에 두는 계약은 인터페이스로 정합니다. 서비스가 구체 클래스에 직접 의존하면 테스트에 실제 DB가 필요하고, 구현을 바꿀 때 서비스도 고쳐야 합니다.
- 여러 구현이 같은 처리 흐름과 공통 코드를 공유하면 추상 클래스를 씁니다.
- Erich Gamma는 인터페이스는 부모 클래스를 고를 자유를, 추상 클래스는 나중에 메서드를 추가할 자유를 준다고 설명합니다. 인터페이스에 필수 메서드를 추가하면 모든 구현 클래스를 고쳐야 합니다.

## 코드로 확인하기

실행 환경: macOS, TypeScript 5.9.3, Node.js 24.21.0

```ts
interface Clock {
  now(): Date;
}
class SystemClock {
  now(): Date {
    return new Date();
  }
}
const clock: Clock = new SystemClock();
const value: unknown = clock;
console.log(value instanceof Clock);
```

`tsc`는 9번째 줄을 통과시키고, 11번째 줄에서 `TS2693`(`'Clock' only refers to a type, but is being used as a value here`) 오류를 냅니다. 타입 검사 없이 `node clock.ts`로 실행하면 인터페이스가 지워진 상태라 아래 오류가 납니다.

```text
ReferenceError: Clock is not defined
```

## 관련 주제

- [객체지향의 특징](oop-features.md)
- [상속과 합성](inheritance-composition.md)
- [의존 역전 원칙(DIP)](../02-principles/dip.md)

## 출처

- [TypeScript Handbook: Classes (implements, abstract)](https://www.typescriptlang.org/docs/handbook/2/classes.html)
- [TypeScript Handbook: Type Compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html)
- [Node.js: Modules: TypeScript](https://nodejs.org/api/typescript.html)
- [Bill Venners, Design Principles from Design Patterns: A Conversation with Erich Gamma, Part III (2005)](https://www.artima.com/articles/design-principles-from-design-patterns)
