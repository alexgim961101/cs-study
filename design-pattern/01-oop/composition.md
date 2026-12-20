# 합성과 위임

앞 노트에서 상속은 자식이 부모의 내부에 기대게 만들고, 부모의 변경이 모든 자식에게 번진다는 것을 보았습니다. 결제 기록 같은 공통 코드를 부모에게 물려받지 않고, 그 일을 하는 객체에 맡기면 어떨까요?

> 합성(composition)은 다른 객체를 필드로 두고 그 객체에 일을 맡겨 기능을 재사용하는 방법입니다. 받은 일을 다른 객체에 넘기는 것을 위임(delegation)이라고 합니다.

## 핵심

### 기록을 맡을 객체를 받습니다

```ts
type Logger = {
  log(msg: string): void;
};

class Card {
  #logger: Logger;
  constructor(logger: Logger) {
    this.#logger = logger;
  }
  pay(won: number) {
    this.#logger.log(`카드 ${won}`);
    return `카드 ${won}원 승인`;
  }
}
```

`Card`는 생성자로 기록을 맡을 객체(`logger`)를 받아 필드에 두고, 결제할 때 그 객체의 `log`를 부릅니다. 기록을 어떻게 남기는지는 `logger`가 정하고, `Card`는 `log`라는 공개 메서드만 압니다.

GoF는 상대의 내부를 모른 채 공개된 메서드로만 협력하는 이런 재사용을 블랙박스 재사용(black-box reuse)이라고 부릅니다. 상대의 내부 구현이 바뀌어도 `log`의 모양이 같으면 `Card`는 영향을 받지 않습니다. 그래서 GoF는 "클래스 상속보다 객체 합성을 우선하라"는 원칙을 제시합니다.

### 실행 중에 다른 객체로 바꿀 수 있습니다

상속 관계는 선언할 때 정해지지만, 합성은 객체를 만들 때 넘기는 값만 바꾸면 됩니다. 운영에서는 화면에 출력하는 `logger`를 넘기고, 테스트에서는 기록을 배열에 모아 두는 가짜 `logger`를 넘길 수 있습니다. 아래 "코드로 확인하기"에서 두 가지를 실행합니다.

### 일부에만 필요한 기능을 더하기 쉽습니다

카드 결제에만 사기 거래 검사를 넣는 경우를 보겠습니다. 상속 구조에서는 부모 `BasePayment`에 넣으면 모든 결제가 검사를 받습니다. 합성 구조에서는 `Card`가 검사 객체(`Guard`)를 하나 더 받으면 되고, `Point`와 `Transfer`는 그대로입니다.

서버의 `BaseService`도 같습니다. 합성으로 바꾸면 서비스마다 필요한 협력 객체(로깅, 캐시, 권한 검사)만 받습니다.

![상속과 합성의 구조](images/inherit-compose.svg)

[인터랙티브: 공통 코드 바꾸기](../../docs/sim/design-pattern/shared-code.html)

### 상속이 맞는 경우도 있습니다

자식이 실제로 부모의 한 종류(is-a 관계)이고, 부모가 상속을 염두에 두고 설계된 경우입니다. 부모가 재정의해도 되는 메서드와 그 메서드를 부르는 시점을 문서로 정해 두었다면 자식이 부모의 내부를 추측하지 않아도 됩니다. 반대로 코드 몇 줄을 재사용하려는 목적이라면 합성이 낫습니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0 (`node 파일.ts`)

위 `Card` 아래에 다음 코드를 붙여 실행합니다. `toScreen`은 화면에 출력하고, `toMemory`는 배열 `lines`에 모아 둡니다.

```ts
const toScreen = {
  log: (m: string) => console.log(m),
};
const lines: string[] = [];
const toMemory = {
  log: (m: string) => lines.push(m),
};

const card = new Card(toScreen);
console.log(card.pay(100));
new Card(toMemory).pay(200);
console.log(lines);
```

```text
카드 100
카드 100원 승인
[ '카드 200' ]
```

`Card` 코드는 그대로인데, 넘긴 객체에 따라 기록이 화면에 나오거나 배열에 쌓입니다.

앞 노트의 `CountingSet`도 합성으로 만들 수 있습니다. `Set`을 상속하지 않고 `#set` 필드에 두면, 생성자는 자기 `add`로 초깃값을 넣습니다.

```ts
class CountingSet<T> {
  #set = new Set<T>();
  addCount = 0;
  constructor(init: T[]) {
    for (const v of init) this.add(v);
  }
  add(value: T): this {
    this.addCount++;
    this.#set.add(value);
    return this;
  }
  get size() {
    return this.#set.size;
  }
}
const s = new CountingSet([1, 2, 3]);
s.add(4);
console.log(s.size, s.addCount);
```

```text
4 4
```

상속 버전의 `4 1`과 달리 `add`를 부른 4번이 모두 세어집니다. `CountingSet`은 `Set`의 공개 메서드 `add`와 `size`만 쓰므로, `Set` 생성자가 내부에서 무엇을 부르는지 알 필요가 없습니다.

## 다음 이야기

합성에서 `Card`는 `Logger`라는 약속만 알고, 실제로 어떤 객체가 기록하는지는 모릅니다. 지금까지 이런 약속을 `type`으로 적었습니다. TypeScript가 이런 약속을 적으라고 따로 만든 문법은 [인터페이스](interface.md)에서 이어집니다.

## 관련 주제

- [DI와 IoC](../02-principles/di-ioc.md)
- [데코레이터 패턴](../04-structural/decorator.md)

## 출처

- [Gamma 외, Design Patterns: Elements of Reusable Object-Oriented Software (Addison-Wesley)](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610)
- [Bill Venners, Design Principles from Design Patterns: A Conversation with Erich Gamma, Part III (2005)](https://www.artima.com/articles/design-principles-from-design-patterns)
- [Martin Fowler, DesignedInheritance](https://martinfowler.com/bliki/DesignedInheritance.html)
- [MDN: Classes (constructor)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/constructor)
