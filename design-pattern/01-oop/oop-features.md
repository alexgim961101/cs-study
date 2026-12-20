# 객체지향의 특징과 캡슐화

쇼핑몰의 주문 결제 코드는 처음에는 짧습니다. 그런데 결제 수단이 늘고 결제 규칙이 바뀔 때마다 여러 파일을 함께 고치게 됩니다. 이 장은 아래 결제 코드 하나를 일곱 노트에 걸쳐 고쳐 가면서, 요구사항이 바뀔 때 고칠 코드를 줄이는 방법을 따라갑니다.

![01장 이야기 지도](images/chapter-map.svg)

아래 코드에서 주문 데이터(`Order`)와 결제 함수(`pay`)는 따로 있습니다. `pay`는 결제 수단 이름(`kind`)에 따라 다른 처리를 하고, 주문 상태(`status`)를 결제 완료(`"PAID"`)로 바꿉니다.

```ts
type Order = {
  total: number;
  status: string;
};

function pay(
  order: Order,
  kind: string,
) {
  if (kind === "card") {
    // 카드사에 승인 요청
  } else if (kind === "point") {
    // 포인트 차감
  }
  order.status = "PAID";
}
```

> 객체지향 프로그래밍(object-oriented programming)은 데이터와 그 데이터를 다루는 함수를 객체 하나로 묶고, 객체끼리 서로의 함수를 불러 협력하게 하는 프로그래밍 방식입니다.

## 핵심

### 주문 상태는 아무 곳에서나 바뀝니다

위 코드에서는 누구나 `order.status = "PAID"` 한 줄로 주문을 결제 완료로 만들 수 있습니다. 실제 서버 코드에서는 이런 대입이 여러 파일에 흩어지기 쉽습니다. 그러면 결제 금액을 확인하지 않고 상태를 바꾸는 코드가 생겨도, 어디서 바꿨는지 찾기 어렵습니다.

객체지향에서는 데이터와 그 데이터를 다루는 함수를 클래스 하나에 함께 둡니다.

| 용어 | 뜻 |
|---|---|
| 클래스 | 객체를 만드는 틀. 어떤 데이터와 함수를 가질지 정함 |
| 객체(인스턴스) | 클래스로 만든 값 하나. `new Order(30000)`의 결과 |
| 필드 | 객체가 가진 데이터. 아래 코드의 `total`, `#status` |
| 메서드 | 객체에 속한 함수. `order.pay(30000)`처럼 부름 |
| 생성자 | `new`로 객체를 만들 때 실행되는 메서드 `constructor`. 필드의 처음 값을 정함 |

### 캡슐화: 상태를 바꾸는 길을 하나로 줄입니다

```ts
class Order {
  total: number;
  #status = "PENDING";

  constructor(total: number) {
    this.total = total;
  }
  get status() {
    return this.#status;
  }
  pay(amount: number) {
    if (amount !== this.total) {
      throw new Error("금액이 다릅니다");
    }
    this.#status = "PAID";
  }
}
```

이름 앞에 `#`을 붙인 필드는 클래스 밖에서 읽거나 바꿀 수 없습니다. `get`을 붙인 메서드(getter)는 `order.status`처럼 괄호 없이 읽습니다. 바깥 코드는 getter로 상태를 읽기만 하고, 상태를 바꾸려면 `pay(amount)`를 불러야 합니다. `pay`는 결제 금액이 주문 금액과 같을 때만 상태를 바꿉니다.

이렇게 상태를 숨기고, 상태를 바꾸는 길을 메서드로 제한하는 것을 캡슐화(encapsulation)라고 합니다. 금액 확인 규칙이 `pay` 한곳에 모이므로, 상태가 이상해지면 `pay`만 보면 됩니다.

필드마다 값을 바꾸는 메서드(setter, 예: `setStatus()`)를 열어 두는 것은 캡슐화가 아닙니다. 대입이 setter 호출로 바뀔 뿐이고, 금액 확인은 여전히 부르는 쪽에 흩어집니다. Martin Fowler는 이를 "객체에 데이터를 물어서 처리하지 말고, 할 일을 객체에 시키라(Tell, Don't Ask)"로 설명합니다.

### 객체지향의 네 가지 특징

교재는 객체지향의 특징을 흔히 네 가지로 정리합니다. 나머지 셋은 이 장의 다음 노트들에서 다룹니다.

| 특징 | 뜻 |
|---|---|
| 캡슐화 | 상태를 숨기고, 상태를 바꾸는 길을 메서드로 제한함 |
| 추상화 | 바깥에 필요한 동작만 드러내고 구현 세부를 감춤 |
| 상속 | 기존 클래스의 구현을 물려받아 확장함 |
| 다형성 | 같은 메서드를 불러도 실제 객체에 따라 다른 구현이 실행됨 |

Smalltalk 언어를 만든 Alan Kay는 다르게 정리했습니다. 그는 메시지 전달, 상태의 보호와 숨김, 늦은 바인딩을 핵심으로 꼽았습니다. 메시지 전달은 객체가 다른 객체의 메서드를 부르는 일이고, 늦은 바인딩은 어떤 코드를 실행할지 프로그램이 실행되는 중에 정하는 것입니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0 (`node 파일.ts`)

위 `Order` 클래스 아래에 다음 코드를 붙여 실행합니다. `try`로 감싼 코드에서 오류가 나면 `catch` 안의 코드가 실행됩니다.

```ts
const order = new Order(30000);
try {
  order.pay(100);
} catch (e) {
  console.log(String(e));
}
console.log(order.status);
order.pay(30000);
console.log(order.status);
```

```text
Error: 금액이 다릅니다
PENDING
PAID
```

금액이 틀린 결제는 실패하고 상태는 `PENDING`에 머뭅니다. 금액이 맞을 때만 `PAID`가 됩니다.

TypeScript에는 `#` 말고도 필드 앞에 `private`을 붙여 숨기는 방법이 있습니다. 그런데 `private`은 타입 검사 단계에서만 클래스 밖의 접근을 막습니다. Node는 타입 문법을 지우고 실행하므로, 실행 중에는 일반 필드와 같습니다. `JSON.stringify`는 객체를 JSON 문자열로 바꾸는 함수이고, 서버가 응답 본문이나 로그를 만들 때 자주 씁니다.

```ts
class Order {
  total = 30000;
  private cardNo = "1234-5678";
  #status = "PENDING";
}
const o = new Order();
console.log(JSON.stringify(o));
```

```text
{"total":30000,"cardNo":"1234-5678"}
```

`private` 필드인 카드 번호는 그대로 나오고, `#status`는 빠집니다. 응답이나 로그에 나가면 안 되는 값을 `private`으로만 숨기면 밖으로 새어 나갑니다. 실행 중에도 숨기려면 `#` 필드를 씁니다.

## 다음 이야기

캡슐화로 주문 상태는 지켰지만, 결제 수단에 따라 처리를 나누는 `if` 분기는 그대로입니다. 결제 수단이 하나 늘면 이 분기를 모두 찾아 고쳐야 합니다. 분기를 한곳으로 모으는 방법은 [추상화와 다형성](abstraction-polymorphism.md)에서 이어집니다.

## 관련 주제

- [DRY, KISS, YAGNI, 디미터 법칙](../02-principles/other-principles.md)

## 출처

- [TypeScript Handbook: Classes (Member Visibility)](https://www.typescriptlang.org/docs/handbook/2/classes.html)
- [MDN: Private elements](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_elements)
- [Alan Kay, Dr. Alan Kay on the Meaning of "Object-Oriented Programming" (2003)](https://userpage.fu-berlin.de/~ram/pub/pub_jf47ht81Ht/doc_kay_oop_en)
- [Martin Fowler, TellDontAsk](https://martinfowler.com/bliki/TellDontAsk.html)
- [Gamma 외, Design Patterns: Elements of Reusable Object-Oriented Software (Addison-Wesley)](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610)
