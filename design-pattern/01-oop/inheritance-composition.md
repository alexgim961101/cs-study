# 상속과 합성

> 상속은 부모 클래스의 구현을 물려받아 재사용하고, 합성은 다른 객체를 필드로 두고 일을 맡겨(위임) 재사용합니다.

## 핵심

### 상속이 만드는 문제

- 자식이 부모의 내부 구현에 기대게 됩니다. GoF는 이를 화이트박스 재사용(white-box reuse)이라 부르고, "상속은 캡슐화를 깬다"는 말을 Snyder(1986)를 출처로 달아 소개합니다.
- 부모를 고치면 자식이 조용히 깨질 수 있습니다. 이를 취약한 기반 클래스(fragile base class) 문제라고 합니다.
- 상속 관계는 클래스 선언에서 정해집니다. 실행 중에 다른 구현으로 바꿔 끼울 수 없습니다.

### 합성이 주는 것

- 공개된 메서드로만 협력하므로 내부 구현이 바뀌어도 영향이 적습니다. GoF는 이를 블랙박스 재사용(black-box reuse)이라 부릅니다.
- 협력 객체를 생성자로 받으면 실행 시점에 구현을 바꿀 수 있고, 테스트에서는 가짜 객체를 넣을 수 있습니다.
- GoF는 "클래스 상속보다 객체 합성을 우선하라"는 원칙을 제시합니다.

### 서버 코드에서

`BaseService`에 로깅, 캐시, 권한 검사를 모두 넣고 모든 서비스가 상속하는 구조가 흔합니다. 부모 하나를 고치면 모든 서비스의 동작이 함께 바뀌고, 캐시가 필요 없는 서비스도 캐시 코드를 물려받습니다. 합성으로 바꾸면 서비스마다 필요한 협력 객체만 받습니다.

상속이 맞는 경우도 있습니다. 실제로 is-a 관계이고, 부모가 확장을 염두에 두고 설계된 경우입니다.

## 코드로 확인하기

실행 환경: macOS, Node.js 24.21.0 (`node fragile.ts`)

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

ECMAScript 명세에 따라 `Set` 생성자는 초깃값을 넣을 때 재정의한 `add`를 호출합니다. 이 호출은 자식 필드가 만들어지기 전에 일어나고, `super()`가 끝난 뒤 `addCount = 0`이 값을 덮어씁니다. `Set`을 필드로 두고 생성자에서 자기 `add`로 초깃값을 넣는 합성 버전은 `4 4`를 출력합니다.

## 관련 주제

- [객체지향의 특징](oop-features.md)
- [인터페이스와 추상 클래스](interface-abstract.md)
- [결합도와 응집도](coupling-cohesion.md)

## 출처

- [Gamma 외, Design Patterns: Elements of Reusable Object-Oriented Software (Addison-Wesley)](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610)
- [Bill Venners, Design Principles from Design Patterns: A Conversation with Erich Gamma, Part III (2005)](https://www.artima.com/articles/design-principles-from-design-patterns)
- [Alan Snyder, Encapsulation and Inheritance in Object-Oriented Programming Languages, OOPSLA 1986](https://doi.org/10.1145/28697.28702)
- [ECMAScript Language Specification: Set 생성자](https://tc39.es/ecma262/multipage/keyed-collections.html#sec-set-iterable)
- [MDN: Public class fields](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Public_class_fields)
- [Martin Fowler, DesignedInheritance](https://martinfowler.com/bliki/DesignedInheritance.html)
