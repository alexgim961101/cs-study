# 추상 클래스

앞 노트의 인터페이스는 메서드의 모양만 정하고 코드는 담지 않습니다. 그런데 결제 수단마다 금액을 확인한 뒤 결제하는 흐름은 같습니다. 이 흐름을 결제 수단마다 다시 쓰지 않고, 약속과 함께 물려줄 수는 없을까요?

> 추상 클래스(abstract class)는 메서드의 약속에 공통 코드를 더한 클래스입니다. 몸체 없는 메서드가 있어서 직접 객체를 만들 수 없고, 자식 클래스가 그 메서드를 구현해 씁니다.

## 핵심

### 공통 흐름과 추상 메서드를 함께 정합니다

```ts
abstract class Payment {
  pay(won: number) {
    if (won <= 0) {
      throw new Error("금액 오류");
    }
    return this.charge(won);
  }
  abstract charge(won: number): string;
}
class Card extends Payment {
  charge(won: number) {
    return `카드 ${won}원 승인`;
  }
}
```

`abstract`를 붙인, 몸체 없는 메서드를 추상 메서드라고 합니다. 위 `charge`가 추상 메서드이고, 자식 클래스가 반드시 구현해야 합니다. 금액 확인 같은 공통 흐름은 부모의 `pay`에 두고, 결제 수단마다 다른 부분만 자식이 `charge`로 구현합니다. 추상 메서드가 있으므로 `new Payment()`처럼 추상 클래스로 직접 객체를 만들 수는 없습니다.

### 인터페이스와 무엇이 다른가

| 구분 | 인터페이스 | 추상 클래스 |
|---|---|---|
| 구현 코드 | 없음 | 둘 수 있음 |
| 필드 | 모양만 선언 | 값과 상태를 가짐 |
| 한 클래스에서 | 여러 개 `implements` | 하나만 `extends` |
| 실행 중에 | 지워져 없음 | 클래스로 남음 |

추상 클래스는 실행 중에도 클래스로 남으므로 `instanceof Payment`로 확인할 수 있습니다. 인터페이스는 그럴 수 없습니다.

### 어떻게 고르나

모듈 사이의 경계에 두는 약속은 인터페이스로 정합니다. 여러 구현이 같은 처리 흐름과 공통 코드를 나누어 쓰면 추상 클래스를 씁니다. 다만 추상 클래스도 상속이므로 [상속과 취약한 기반 클래스](inheritance.md)의 위험을 함께 따집니다.

Erich Gamma는 인터페이스는 부모 클래스를 고를 자유를 주고, 추상 클래스는 나중에 메서드를 더할 자유를 준다고 설명합니다. 클래스는 부모를 하나만 가질 수 있으므로, 추상 클래스를 상속하면 다른 부모를 고를 수 없습니다. 반대로 추상 클래스에는 구현이 있는 메서드를 더해도 자식을 고치지 않아도 됩니다. 인터페이스에 필수 메서드를 더하면 모든 구현 클래스를 고쳐야 합니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0, TypeScript 5.9.3

`abstract`도 타입 검사 단계의 규칙입니다. 위 `Payment`와 `Card` 아래에 다음 코드를 붙여 `pay.ts`로 저장하고, 추상 클래스로 직접 객체를 만들어 봅니다.

```ts
console.log(new Card().pay(30000));
const p = new Payment();
console.log(p.pay(100));
```

먼저 `tsc`로 검사합니다. `cut`으로 오류 위치와 번호만 남깁니다.

```sh
npx -p typescript@5.9 tsc \
  --noEmit pay.ts | cut -d: -f1,2
```

```text
pay.ts(16,11): error TS2511
```

16번째 줄 `new Payment()`에서 추상 클래스로는 객체를 만들 수 없다는 `TS2511` 오류가 납니다. 이번에는 타입 검사 없이 `node`로 실행합니다. 오류 출력에는 파일 위치와 호출 경로도 나오므로, `grep`으로 결과 줄과 오류 이름 줄만 남기고 `fold`로 휴대폰 너비에 맞게 줄을 나눕니다.

```sh
node pay.ts 2>&1 |
  grep -E '승인|Error' | fold -s -w 30
```

```text
카드 30000원 승인
TypeError: this.charge is not
a function
```

| 실행 방법 | 결과 |
|---|---|
| `tsc`로 검사 | 16번째 줄에서 `TS2511` 오류 |
| `node`로 실행 | `new Payment()`는 성공하고, `p.pay(100)`에서 `TypeError` |

Node가 타입 문법을 지우면 `abstract`도 사라져 `Payment`는 일반 클래스가 됩니다. 그래서 `new Payment()`는 성공하고, 구현이 없는 `charge`를 부르는 순간 오류가 납니다. Node로 바로 실행하는 프로젝트도 `tsc` 검사를 따로 실행해야 합니다.

## 다음 이야기

주문 상태는 `Order`에 숨기고, 결제 수단마다 클래스를 만들고, 기록은 `Logger`에 맡겼습니다. 결제 수단 클래스와 이를 부르는 코드 사이는 인터페이스와 추상 클래스로 이었습니다. 이렇게 나눈 결과가 좋은지는 어떻게 판단할까요? [결합도와 응집도](coupling-cohesion.md)에서 이어집니다.

## 관련 주제

- [템플릿 메서드 패턴](../05-behavioral/template-method.md)

## 출처

- [TypeScript Handbook: Classes (abstract)](https://www.typescriptlang.org/docs/handbook/2/classes.html)
- [Node.js: Modules: TypeScript](https://nodejs.org/api/typescript.html)
- [Bill Venners, Design Principles from Design Patterns: A Conversation with Erich Gamma, Part III (2005)](https://www.artima.com/articles/design-principles-from-design-patterns)
