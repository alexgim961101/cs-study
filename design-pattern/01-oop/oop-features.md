# 객체지향의 특징

> 객체지향 프로그래밍은 상태와 그 상태를 다루는 동작을 객체로 묶고, 객체끼리 메시지를 보내 협력하게 하는 방식입니다.

## 핵심

### 네 가지 특징

- 캡슐화: 상태를 숨기고, 상태를 바꾸는 길을 메서드로 제한합니다.
- 추상화: 바깥에 필요한 동작만 드러내고 구현 세부를 감춥니다.
- 상속: 기존 클래스의 구현을 물려받아 확장합니다.
- 다형성: 같은 메서드를 호출해도 실제 객체에 따라 다른 구현이 실행됩니다.

이 네 가지는 교재에서 흔히 쓰는 정리입니다. Alan Kay는 메시지 전달, 상태의 보호와 숨김, 늦은 바인딩을 핵심으로 꼽았습니다.

### 없으면 서버 코드에서 생기는 문제

- 캡슐화가 없으면 `order.status = "PAID"` 같은 대입이 여러 파일에 흩어집니다. 금액 검증 없이 상태가 바뀌어도 어디서 바꿨는지 찾기 어렵습니다.
- 추상화가 없으면 비즈니스 로직이 외부 SDK의 호출 방식에 직접 묶입니다. SDK를 교체하거나 테스트에서 가짜로 바꾸기 어렵습니다.
- 다형성이 없으면 `if (method === "card")` 분기가 결제, 환불, 정산 코드에 반복됩니다. 결제 수단을 추가할 때마다 모든 분기를 찾아 고쳐야 합니다.

### 흔한 오해

- 모든 필드에 setter를 열면 대입 위치가 setter 호출로 바뀔 뿐입니다. 검증과 상태 변경은 `order.pay(amount)`처럼 의미 있는 메서드 안에 둡니다.
- TypeScript의 `private`은 타입 검사 단계에서만 접근을 막습니다. 실행 중에는 일반 프로퍼티이므로 `JSON.stringify`와 로그에 그대로 나옵니다.
- 실행 시점까지 숨기려면 JavaScript의 `#` 필드를 씁니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0 (`node private.ts`)

```ts
class User {
  private password = "p@ss";
  #token = "t0k";
  email = "a@x.io";
}
console.log(JSON.stringify(new User()));
```

```text
{"password":"p@ss","email":"a@x.io"}
```

`private` 필드는 응답 본문이나 로그로 새어 나가고, `#token`은 빠집니다.

## 관련 주제

- [상속과 합성](inheritance-composition.md)
- [인터페이스와 추상 클래스](interface-abstract.md)
- [결합도와 응집도](coupling-cohesion.md)

## 출처

- [TypeScript Handbook: Classes (Member Visibility)](https://www.typescriptlang.org/docs/handbook/2/classes.html)
- [MDN: Private elements](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_elements)
- [Alan Kay, Dr. Alan Kay on the Meaning of "Object-Oriented Programming" (2003)](https://userpage.fu-berlin.de/~ram/pub/pub_jf47ht81Ht/doc_kay_oop_en)
- [Martin Fowler, TellDontAsk](https://martinfowler.com/bliki/TellDontAsk.html)
- [Gamma 외, Design Patterns: Elements of Reusable Object-Oriented Software (Addison-Wesley)](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610)
