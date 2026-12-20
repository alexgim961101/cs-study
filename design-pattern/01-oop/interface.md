# 인터페이스

앞 노트에서 `Card`는 `Logger`라는 약속만 알고, 실제로 어떤 객체가 기록하는지는 몰랐습니다. 지금까지 이런 약속을 `type`으로 적었습니다. TypeScript에는 객체 사이의 약속을 적으라고 따로 만든 문법이 있습니다.

> 인터페이스(interface)는 객체가 갖춰야 할 메서드의 모양만 정한 약속(계약)입니다. 인터페이스에는 메서드의 구현 코드가 없습니다.

## 핵심

### 인터페이스는 메서드의 모양만 정합니다

```ts
interface PaymentMethod {
  pay(won: number): string;
  refund(won: number): string;
}

class Card implements PaymentMethod {
  pay(won: number) {
    return `카드 ${won}원 승인`;
  }
  refund(won: number) {
    return `카드 ${won}원 취소`;
  }
}
```

`PaymentMethod`는 `pay`와 `refund`의 이름, 인자, 반환 타입만 정합니다. 실제로 무엇을 하는지는 `Card` 같은 클래스가 정합니다. 한 클래스는 인터페이스를 여러 개 구현할 수 있습니다.

`implements PaymentMethod`는 `Card`가 계약을 지키는지 선언한 곳에서 검사해 달라는 표시입니다. `Card`에서 `refund`를 빠뜨리면 타입 검사가 이 클래스에서 오류를 냅니다. 검사만 요청할 뿐 `Card`의 타입을 바꾸지는 않으므로, `implements`를 지워도 `Card` 객체는 그대로 `PaymentMethod` 자리에 넘길 수 있습니다. 그 이유는 다음 절에서 봅니다. 그래서 인터페이스에 필수 메서드를 나중에 더하면, 그 인터페이스를 구현한 모든 클래스에서 오류가 나고 모두 고쳐야 합니다.

### 이름이 아니라 모양을 봅니다

TypeScript는 이름이 아니라 모양으로 타입이 맞는지 판단합니다. 이를 구조적 타이핑(structural typing)이라고 합니다. `implements`를 쓰지 않은 객체도 `pay`와 `refund`를 갖추면 `PaymentMethod` 자리에 넘길 수 있습니다. 테스트에서 아래처럼 객체 하나로 가짜 결제 수단을 바로 만들 수 있는 이유입니다. `checkout`은 [추상화와 다형성](abstraction-polymorphism.md)에서 만든 결제 함수입니다.

```ts
const fake = {
  pay(won: number) {
    return `가짜 ${won}`;
  },
  refund(won: number) {
    return `가짜 ${won}`;
  },
};
// 타입 검사 통과, "가짜 30000" 출력
checkout(fake);
```

### 모듈 사이의 경계에 둡니다

모듈은 파일이나 클래스처럼 코드를 나눈 단위입니다. 저장소(데이터를 저장하고 꺼내는 객체)나 외부 API 클라이언트처럼 모듈 사이의 경계에 두는 약속은 인터페이스로 정합니다. 주문 서비스가 `MysqlOrderRepository` 같은 실제 구현 클래스에 직접 기대면, 테스트에도 실제 DB가 필요하고 저장 방식을 바꿀 때 서비스도 고쳐야 합니다. 서비스가 인터페이스에만 기대면 구현을 바꾸거나 테스트용 가짜로 바꾸기 쉽습니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0, TypeScript 5.9.3

`tsc`는 TypeScript의 타입 검사기이고, `--noEmit`을 붙이면 파일을 만들지 않고 검사만 합니다. Node는 타입 문법을 지우기만 하고 검사하지 않습니다. 아래 `check.ts`는 객체가 인터페이스를 따르는지 `instanceof`로 확인하려고 합니다. `instanceof`는 객체가 어떤 클래스로 만들어졌는지 실행 중에 확인하는 연산자입니다.

```ts
interface PaymentMethod {
  pay(won: number): string;
}
class Card {
  pay(won: number) {
    return `카드 ${won}원 승인`;
  }
}
const m: PaymentMethod = new Card();
const ok = m instanceof PaymentMethod;
console.log(ok);
```

먼저 `tsc`로 검사합니다. `cut`으로 오류 위치와 번호만 남깁니다.

```sh
npx -p typescript@5.9 tsc \
  --noEmit check.ts | cut -d: -f1,2
```

```text
check.ts(10,25): error TS2693
```

9번째 줄은 통과합니다. `Card`에 `implements`가 없어도 모양이 맞기 때문입니다. 10번째 줄의 `TS2693`은 타입일 뿐인 `PaymentMethod`를 값처럼 썼다는 오류입니다. 이번에는 타입 검사 없이 `node`로 실행합니다. 오류 출력에는 파일 위치와 호출 경로도 나오므로, `grep`으로 오류 이름이 있는 줄만 남기고 `fold`로 휴대폰 너비에 맞게 줄을 나눕니다.

```sh
node check.ts 2>&1 | grep Error |
  fold -s -w 30
```

```text
ReferenceError: PaymentMethod
is not defined
```

| 실행 방법 | 결과 |
|---|---|
| `tsc`로 검사 | 10번째 줄에서 `TS2693` 오류 |
| `node`로 실행 | 10번째 줄에서 `ReferenceError`로 멈춤 |

인터페이스는 실행 전에 지워지므로 실행 중에는 이름조차 없습니다. 실행 중에 확인하려면 `kind` 같은 판별 필드를 두거나, 필요한 메서드가 있는지 확인하는 함수(타입 가드)를 씁니다.

## 다음 이야기

인터페이스는 모양만 정하고 코드는 담지 않습니다. 그런데 결제 수단마다 금액 확인처럼 똑같이 거쳐야 하는 흐름이 있다면, 그 흐름까지 약속과 함께 물려줄 수 없을까요? [추상 클래스](abstract-class.md)에서 이어집니다.

## 관련 주제

- [의존 역전 원칙(DIP)](../02-principles/dip.md)
- [인터페이스 분리 원칙(ISP)](../02-principles/isp.md)

## 출처

- [TypeScript Handbook: Object Types (Interfaces)](https://www.typescriptlang.org/docs/handbook/2/objects.html)
- [TypeScript Handbook: Classes (implements)](https://www.typescriptlang.org/docs/handbook/2/classes.html)
- [TypeScript Handbook: Type Compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html)
- [Node.js: Modules: TypeScript](https://nodejs.org/api/typescript.html)
