# 상속과 취약한 기반 클래스

앞 노트에서 결제 수단마다 클래스를 만들었습니다. 이제 `Card`, `Point`, `Transfer` 모두 결제 전에 금액이 0보다 큰지 확인하고 결제 기록을 남겨야 합니다. 같은 코드를 세 클래스에 복사하지 않으려면 어떻게 해야 할까요? 가장 먼저 떠오르는 방법은 공통 코드를 부모 클래스에 두고 물려받는 것입니다.

> 상속(inheritance)은 새 클래스가 기존 클래스의 필드와 메서드를 물려받아 재사용하고 확장하는 방법입니다.

## 핵심

### 공통 코드를 부모 클래스에 둡니다

```ts
class BasePayment {
  pay(won: number) {
    if (won <= 0) {
      throw new Error("금액 오류");
    }
    console.log(`[기록] ${won}`);
    return this.charge(won);
  }
  charge(won: number) {
    return `${won}`;
  }
}
class Card extends BasePayment {
  charge(won: number) {
    return `카드 ${won}원 승인`;
  }
}
```

| 용어 | 뜻 |
|---|---|
| 부모 클래스 | 필드와 메서드를 물려주는 클래스. `BasePayment` |
| 자식 클래스 | `extends`로 물려받는 클래스. `Card` |
| 재정의(override) | 자식이 부모의 메서드를 같은 이름으로 다시 만듦. `Card`의 `charge` |
| `super` | 자식 안에서 부모의 생성자나 메서드를 부르는 문법 |

`Card`에는 `pay`가 없지만 부모에게서 물려받았으므로 `new Card().pay(30000)`을 부를 수 있습니다. 부모의 `pay` 안에서 부르는 `this.charge`는 실제 객체인 `Card`의 `charge`입니다. 앞 노트의 다형성이 여기서도 쓰입니다. `console.log(new Card().pay(30000))`을 실행하면 `pay` 안에서 출력한 `[기록] 30000`이 먼저 나오고, `pay`가 돌려준 `카드 30000원 승인`이 그다음에 나옵니다. 금액 확인과 기록 코드는 부모 한곳에만 있습니다.

### 자식은 부모의 내부에 기댑니다

상속은 편하지만 자식이 부모의 내부 구현을 알고 그에 맞춰 만들어집니다. 위 `Card`는 부모의 `pay`가 내부에서 `charge`를 부른다는 사실에 기댑니다. 『Design Patterns』(GoF)는 부모의 내부가 자식에게 보이는 이런 재사용을 화이트박스 재사용(white-box reuse)이라고 부릅니다. 그리고 Snyder(1986)를 인용해 "상속은 캡슐화를 깬다"고 설명합니다.

그래서 부모를 고치면 자식이 조용히 깨질 수 있습니다. 부모의 변경은 안전해 보였는데 자식이 잘못 동작하는 문제를 취약한 기반 클래스(fragile base class) 문제라고 합니다. 예를 들어 부모가 `pay` 안에서 `charge`를 부르는 방식을 바꾸면, 코드를 고치지 않은 `Card`의 결과가 달라집니다.

상속 관계는 `Card extends BasePayment`처럼 클래스를 선언할 때 정해집니다. 부모를 바꾸려면 클래스 선언을 고쳐야 하고, 객체마다 다른 부모를 고를 수 없습니다.

### 부모 하나의 변경이 모든 자식에게 번집니다

서버 코드에서는 로깅, 캐시, 권한 검사를 모두 넣은 `BaseService`를 모든 서비스가 상속하는 구조가 흔합니다. 부모 하나를 고치면 모든 서비스의 동작이 함께 바뀌고, 캐시가 필요 없는 서비스도 캐시 코드를 물려받습니다.

결제 코드도 같습니다. 카드 결제에만 사기 거래 검사를 넣으려고 `BasePayment`의 `pay`에 검사 코드를 넣으면, 포인트와 계좌이체 결제도 검사를 받습니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0 (`node 파일.ts`)

JavaScript의 `Set`은 값을 중복 없이 모아 두는 내장 클래스입니다. 아래 코드는 `Set`을 상속하고 `add`를 재정의해, 값을 넣은 횟수를 `addCount`에 셉니다. `new CountingSet([1, 2, 3])`은 1, 2, 3을 초깃값으로 넣습니다.

```ts
class CountingSet<T> extends Set<T> {
  addCount = 0;
  add(value: T): this {
    this.addCount++;
    return super.add(value);
  }
}
const s = new CountingSet([1, 2, 3]);
s.add(4);
console.log(s.size, s.addCount);
```

```text
4 1
```

값은 4개(`size`)인데 횟수는 1입니다. ECMAScript 명세에 따라 `Set` 생성자는 초깃값을 넣을 때 재정의한 `add`를 부릅니다. 이 호출은 부모 생성자 안에서 일어나므로, 자식 필드 `addCount`가 만들어지기 전입니다. 부모 생성자가 끝난 뒤 `addCount = 0`이 값을 덮어쓰고, 마지막 `s.add(4)`만 세어집니다. 자식이 올바르게 동작하려면 부모 생성자가 내부에서 무엇을 부르는지까지 알아야 합니다.

## 다음 이야기

상속하면 자식이 부모의 내부에 기대고, 부모의 변경이 모든 자식에게 번집니다. 부모의 내부를 몰라도 공통 코드를 재사용하는 방법은 없을까요? [합성과 위임](composition.md)에서 이어집니다.

## 관련 주제

- [리스코프 치환 원칙(LSP)](../02-principles/lsp.md)

## 출처

- [Gamma 외, Design Patterns: Elements of Reusable Object-Oriented Software (Addison-Wesley)](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610)
- [Alan Snyder, Encapsulation and Inheritance in Object-Oriented Programming Languages, OOPSLA 1986](https://doi.org/10.1145/28697.28702)
- [ECMAScript Language Specification: Set 생성자](https://tc39.es/ecma262/multipage/keyed-collections.html#sec-set-iterable)
- [MDN: Public class fields](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Public_class_fields)
- [TypeScript Handbook: Classes (extends, override)](https://www.typescriptlang.org/docs/handbook/2/classes.html)
