# 추상화와 다형성

앞 노트에서 주문 상태는 `Order`가 지키게 되었습니다. 남은 문제는 결제 수단마다 처리가 다르다는 점입니다. 환불 기능까지 넣으면 결제 수단을 고르는 `if`가 함수마다 생깁니다.

```ts
type Kind = "card" | "point";

function pay(kind: Kind, won: number) {
  if (kind === "card") {
    return `카드 ${won}원 승인`;
  }
  return `포인트 ${won}점 차감`;
}
function refund(
  kind: Kind,
  won: number,
) {
  if (kind === "card") {
    return `카드 ${won}원 취소`;
  }
  return `포인트 ${won}점 복구`;
}
```

`Kind`는 `"card"`나 `"point"` 둘 중 하나만 받는 타입입니다. 계좌이체를 더하려면 `Kind`, `pay`, `refund`를 모두 고쳐야 하고, 정산이나 영수증 함수가 있다면 그곳도 고쳐야 합니다. 한 곳이라도 빠뜨리면 어떻게 될까요?

> 다형성(polymorphism)은 같은 메서드를 불러도 실제 객체에 따라 다른 코드가 실행되는 성질입니다. 추상화(abstraction)는 바깥에 필요한 동작만 드러내고 구현 세부를 감추는 일입니다.

## 핵심

### 분기를 빠뜨려도 오류가 나지 않습니다

계좌이체를 더하면서 `Kind`에 `"transfer"`를 넣고 `pay`만 고쳤다고 합시다. `refund`를 잊어도 타입 검사는 통과합니다. 그리고 `refund("transfer", 30000)`은 오류 없이 `포인트 30000점 복구`를 돌려줍니다. 마지막 `return`이 카드가 아닌 결제를 모두 포인트로 처리하기 때문입니다. 분기가 여러 함수에 흩어져 있으면 이런 실수를 찾기 어렵습니다.

### 결제 수단마다 객체를 만듭니다

결제 수단마다 클래스를 만들고, 모든 클래스에 같은 이름의 메서드 `pay`, `refund`를 둡니다.

```ts
type PaymentMethod = {
  pay(won: number): string;
  refund(won: number): string;
};

class Card {
  pay(won: number) {
    return `카드 ${won}원 승인`;
  }
  refund(won: number) {
    return `카드 ${won}원 취소`;
  }
}
// Point도 같은 모양으로 만듦
```

`PaymentMethod`는 "`pay`와 `refund` 메서드가 있는 객체"라는 약속을 적은 타입입니다. TypeScript에서는 이런 약속을 인터페이스로도 적고, [인터페이스](interface.md)에서 자세히 다룹니다.

결제를 처리하는 쪽은 이제 `m.pay(30000)`처럼 메서드만 부릅니다. `m`에 든 객체가 `Card`면 카드 승인이, `Point`면 포인트 차감이 실행됩니다. 부르는 코드는 하나인데 실제 객체에 따라 실행되는 코드가 달라지는 성질이 다형성입니다.

계좌이체를 더할 때는 `Transfer` 클래스 하나를 추가하면 되고, 결제와 환불을 부르는 코드는 고치지 않습니다. `Transfer`에 `refund`를 빠뜨리면, `Transfer` 객체를 `PaymentMethod` 자리에 넘기는 곳에서 타입 검사가 오류를 냅니다.

![checkout은 PaymentMethod 약속만 부름](images/payment-method.svg)

[인터랙티브: 결제 수단 하나 더하기](../../docs/sim/design-pattern/new-payment.html)

### 분기는 객체를 만드는 곳에 모입니다

다형성을 써도 `if`가 모두 사라지지는 않습니다. 사용자가 고른 결제 수단에 맞는 객체를 만드는 분기는 남습니다. 달라지는 점은 분기의 위치와 수입니다. 여러 함수에 흩어져 있던 분기가 아래처럼 객체를 만드는 한곳으로 모입니다.

```ts
function create(
  kind: string,
): PaymentMethod {
  if (kind === "card") {
    return new Card();
  }
  if (kind === "point") {
    return new Point();
  }
  throw new Error(kind);
}
```

### 추상화: 결제사 연동의 세부를 감춥니다

실제 `Card.pay` 안에서는 카드사가 제공하는 라이브러리(SDK)를 불러 요청 형식을 맞추고 인증 정보를 넣습니다. 결제를 처리하는 쪽은 이런 세부를 모르고 `pay(won)`만 압니다. 이렇게 필요한 동작만 드러내는 것이 추상화입니다. 추상화가 없으면 주문 코드가 SDK의 호출 방식에 직접 묶입니다. 그러면 SDK를 바꾸거나, 테스트에서 실제 결제 대신 가짜 객체를 쓰기 어렵습니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0 (`node 파일.ts`)

위 `PaymentMethod`, `Card`와 같은 모양으로 만든 `Point` 아래에 다음 코드를 붙여 실행합니다.

```ts
class Transfer {
  pay(won: number) {
    return `계좌이체 ${won}원 요청`;
  }
  refund(won: number) {
    return `계좌이체 ${won}원 반환`;
  }
}

function checkout(m: PaymentMethod) {
  console.log(m.pay(30000));
}
checkout(new Card());
checkout(new Point());
checkout(new Transfer());
```

```text
카드 30000원 승인
포인트 30000점 차감
계좌이체 30000원 요청
```

`checkout` 코드는 하나인데 넘긴 객체에 따라 결과가 세 가지로 나옵니다. 계좌이체를 더하면서 `checkout`은 고치지 않았습니다.

## 다음 이야기

이제 `Card`, `Point`, `Transfer`에는 결제 금액이 0보다 큰지 확인하고 결제 기록을 남기는 공통 코드가 필요합니다. 세 클래스에 같은 코드를 복사하면 규칙이 바뀔 때 세 곳을 고쳐야 합니다. 공통 코드를 물려받는 방법인 상속은 [상속과 취약한 기반 클래스](inheritance.md)에서 이어집니다.

## 관련 주제

- [팩토리 메서드](../03-creational/factory-method.md)
- [개방 폐쇄 원칙(OCP)](../02-principles/ocp.md)

## 출처

- [Gamma 외, Design Patterns: Elements of Reusable Object-Oriented Software (Addison-Wesley)](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610)
- [Martin Fowler, Refactoring 카탈로그: Replace Conditional with Polymorphism](https://refactoring.com/catalog/replaceConditionalWithPolymorphism.html)
- [TypeScript Handbook: Object Types](https://www.typescriptlang.org/docs/handbook/2/objects.html)
