// 01. 객체지향 기초 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("design-pattern", "oop", {
  topics: {
    "oop-features": "객체지향의 특징과 캡슐화",
    "abstraction-polymorphism": "추상화와 다형성",
    "inheritance": "상속과 취약한 기반 클래스",
    "composition": "합성과 위임",
    "interface": "인터페이스",
    "abstract-class": "추상 클래스",
    "coupling-cohesion": "결합도와 응집도",
  },
  questions: [
    // 객체지향의 특징과 캡슐화, 추상화와 다형성
    {
      id: "oop-001",
      topic: "abstraction-polymorphism",
      level: 1,
      type: "short",
      q: "`PaymentMethod` 타입 변수로 `pay()`를 호출했다. 변수에 든 객체가 `Card`면 카드 결제가, `Point`면 포인트 결제가 실행된다. 객체지향의 네 가지 특징 가운데, 같은 호출이 실제 객체에 따라 다른 구현을 실행하는 이 성질의 이름은?",
      answer: ["다형성", "polymorphism", "다형성(polymorphism)", "서브타입다형성", "subtypepolymorphism"],
      explain: "다형성입니다. 호출하는 쪽은 `PaymentMethod`의 `pay()`만 알고, 어떤 구현이 실행될지는 실행 시점의 객체가 정합니다. 상속은 구현을 물려받는 방법이고, 이 성질 자체를 부르는 이름은 아닙니다.",
    },
    {
      id: "oop-002",
      topic: "oop-features",
      level: 2,
      type: "choice",
      q: "운영 DB에서 결제 금액 검증 없이 `PAID`가 된 주문이 발견되었다. 코드를 검색하니 `order.status = \"PAID\"` 대입이 12개 파일에 있다. 재발을 막는 설계 변경으로 가장 알맞은 것은?",
      choices: [
        "모든 대입 위치 앞에 같은 금액 검증 코드를 복사해 넣는다",
        "`status`를 숨기고, 검증 후 상태를 바꾸는 `pay(amount)`만 연다",
        "`status`에 setter를 만들고 12개 파일이 setter를 호출하게 바꾼다",
        "`status` 타입을 `\"PENDING\" | \"PAID\"` 유니언 타입으로 좁힌다",
      ],
      answer: 1,
      explain: "캡슐화로 상태를 바꾸는 길을 `pay(amount)` 하나로 제한하면, 검증 규칙이 한곳에 모이고 다른 경로로 상태를 바꿀 수 없습니다. setter는 대입 위치를 setter 호출로 바꿀 뿐이라 검증을 건너뛰는 호출이 그대로 남습니다. 유니언 타입(`|`로 이은 값 가운데 하나만 받는 타입)은 값의 종류만 제한하고, 어떤 조건에서 `PAID`로 바꿀 수 있는지는 정하지 못합니다. 검증 코드를 복사하면 새 대입 위치가 생길 때 다시 빠뜨립니다.",
    },
    {
      id: "oop-003",
      topic: "oop-features",
      level: 3,
      type: "choice",
      q: "다음 코드를 Node.js 24로 실행했을 때 출력과 그 이유로 옳은 것은?",
      code: `class Cart {
  #items: string[] = [];
  get items(): string[] {
    return this.#items;
  }
  add(item: string): void {
    if (this.#items.length >= 3) {
      throw new Error("max 3");
    }
    this.#items.push(item);
  }
}

const cart = new Cart();
cart.add("a");
cart.items.push("b", "c", "d", "e");
console.log(cart.items.length);`,
      choices: [
        "`5`, getter가 내부 배열의 참조를 그대로 돌려주기 때문",
        "`1`, `#items`는 클래스 밖에서 바꿀 수 없기 때문",
        "`3`, `add`의 개수 검사가 `push`에도 적용되기 때문",
        "`TypeError`, `#` 필드를 밖에서 읽을 수 없기 때문",
      ],
      answer: 0,
      explain: "`#items` 필드 자체는 밖에서 접근할 수 없지만, getter가 반환한 배열은 내부와 같은 객체입니다. 바깥 코드가 그 배열에 `push`하면 `add`의 최대 개수 검사를 거치지 않고 내부 상태가 바뀝니다. 필드를 숨겨도 변경 가능한 내부 객체를 그대로 내보내면 캡슐화가 깨집니다. getter에서 `[...this.#items]` 같은 복사본을 돌려주거나, 반환 타입을 `readonly string[]`로 두어 타입 검사에서 막습니다.",
    },
    {
      id: "oop-004",
      topic: "oop-features",
      level: 3,
      type: "choice",
      q: "운영 로그에 `console.log(account)`로 남긴 계정 객체에 비밀번호 해시가 그대로 찍혔다. 해당 필드는 `private passwordHash: string`으로 선언되어 있다. 원인과 대책으로 옳은 것은?",
      choices: [
        "`console.log`는 접근 제한을 무시한다. 운영에서는 로그 레벨을 올린다",
        "Node의 타입 제거가 `private`을 무시했다. `tsc`로 빌드하면 숨겨진다",
        "`private`은 타입 검사 단계의 제약이다. `#` 필드나 로그용 객체로 바꾼다",
        "`private` 필드는 `JSON.stringify`에서만 빠진다. 로그를 JSON으로 남긴다",
      ],
      answer: 2,
      explain: "TypeScript의 `private`은 타입 검사에서만 접근을 막고, 실행 중에는 일반 프로퍼티입니다. 그래서 `console.log`와 `JSON.stringify` 모두 값을 그대로 보여 줍니다. TypeScript 컴파일러 `tsc`로 JavaScript 파일을 만들어도 `private` 필드는 일반 필드로 출력되므로 결과가 같습니다. 실행 시점에도 숨기려면 `#` 필드를 쓰거나, 로그와 응답에는 필요한 필드만 담은 객체를 따로 만듭니다.",
    },
    {
      id: "oop-005",
      topic: "abstraction-polymorphism",
      level: 2,
      type: "ox",
      q: "결제 수단별 `if` 분기를 `PaymentMethod` 인터페이스와 구현 클래스로 바꾸면, 어떤 구현을 쓸지 고르는 분기도 코드에서 완전히 사라진다.",
      answer: false,
      explain: "호출하는 쪽의 분기는 사라지지만, 요청에 맞는 구현 객체를 고르는 분기는 객체를 만드는 곳에 남습니다. 달라지는 점은 결제, 환불, 정산에 흩어져 있던 같은 분기가 객체를 만드는 한곳으로 모인다는 것입니다. 새 결제 수단을 추가할 때는 구현 클래스와 그 한곳만 고치면 됩니다.",
    },
    {
      id: "oop-006",
      topic: "abstraction-polymorphism",
      level: 2,
      type: "choice",
      q: "다음 코드의 출력으로 옳은 것은?",
      code: `class Exporter {
  run(): string {
    return \`\${this.header()} | body\`;
  }
  header(): string {
    return "plain";
  }
}
class CsvExporter extends Exporter {
  header(): string {
    return "csv";
  }
}

const e: Exporter = new CsvExporter();
console.log(e.run());`,
      choices: [
        "`plain | body`, 변수 타입이 `Exporter`이므로 부모 구현이 실행된다",
        "`plain | body`, `run`이 부모에 있으므로 부모의 `header`를 부른다",
        "`csv | body`, 실제 객체의 재정의한 `header`가 실행된다",
        "타입 오류, `Exporter` 타입 변수에는 자식 객체를 넣을 수 없다",
      ],
      answer: 2,
      explain: "메서드 호출은 변수의 선언 타입이 아니라 실행 중인 실제 객체를 기준으로 구현을 찾습니다. `run` 안의 `this.header()`도 `this`가 `CsvExporter` 객체이므로 재정의한 `header`를 부릅니다. 변수 타입 `Exporter`는 타입 검사에서 호출할 수 있는 메서드를 정할 뿐, 실행될 구현을 정하지 않습니다.",
    },

    // 상속과 취약한 기반 클래스, 합성과 위임
    {
      id: "oop-007",
      topic: "inheritance",
      level: 3,
      type: "choice",
      q: "쓰기 기록을 남기려고 `Map`을 상속했다. Node.js 24로 실행한 결과로 옳은 것은?",
      code: `class AuditedMap<K, V>
  extends Map<K, V> {
  writes: string[] = [];
  set(key: K, value: V): this {
    this.writes.push(String(key));
    return super.set(key, value);
  }
}

const m = new AuditedMap([
  ["a", 1],
  ["b", 2],
]);
m.set("c", 3);
console.log(m.size, m.writes.length);`,
      choices: [
        "`3 3`, 초깃값 2개와 `set` 1번이 모두 기록된다",
        "`3 1`, 초깃값은 기록되지 않고 `set` 1번만 기록된다",
        "`2 1`, 초깃값이 자식 필드 초기화 때 지워진다",
        "`TypeError`, 생성자가 부른 `set`에서 `writes`가 아직 없다",
      ],
      answer: 3,
      explain: "ECMAScript 명세의 `Map` 생성자는 초깃값을 넣을 때 `this`의 `set`을 꺼내 호출하므로, 재정의한 `set`이 실행됩니다. 자식 클래스의 필드는 `super()`가 끝난 뒤에 만들어지므로 이 시점의 `this.writes`는 `undefined`이고, `push`에서 `TypeError`가 납니다. 초깃값이 기록되지 않는다고 본 `3 1`은 생성자가 내부에서 `set`을 부른다는 사실을 모를 때 하는 예상입니다. 자식이 부모 생성자의 내부 동작에 기대는 상속의 위험을 보여 주는 예입니다.",
    },
    {
      id: "oop-008",
      topic: "composition",
      level: 2,
      type: "choice",
      q: "`ReportService`가 `StorageClient`를 상속해 `upload()`를 물려받아 쓴다. 테스트에서 실제 저장소를 호출하지 않고 `ReportService`를 검증하려 할 때 가장 알맞은 구조 변경은?",
      choices: [
        "업로드 객체를 생성자로 받아 필드에 두고 `upload` 호출을 위임한다",
        "`ReportService`에서 `upload()`를 재정의해 테스트 환경인지 검사한다",
        "`StorageClient`에 테스트 모드 플래그를 추가하고 자식이 확인하게 한다",
        "테스트용 `StorageClient` 자식 클래스를 `ReportService`의 부모로 바꾼다",
      ],
      answer: 0,
      explain: "합성으로 바꾸면 `ReportService`는 업로드 객체의 공개 메서드에만 의존하고, 테스트에서는 같은 형태의 가짜 객체를 생성자로 넣을 수 있습니다. 상속 관계는 클래스 선언에 고정되어 있어서, 부모를 바꾸려면 `ReportService`의 선언 자체를 고쳐야 합니다. 테스트 여부를 검사하는 코드나 플래그는 운영 코드에 테스트용 분기를 남깁니다.",
    },
    {
      id: "oop-009",
      topic: "inheritance",
      level: 2,
      type: "ox",
      q: "자식 클래스가 부모의 공개 메서드만 재정의하고 부모의 내부 필드에 접근하지 않았다면, 부모의 내부 구현이 바뀌어도 자식의 동작은 바뀌지 않는다.",
      answer: false,
      explain: "부모의 다른 메서드가 내부에서 재정의된 메서드를 부르는지는 공개 계약이 아니라 구현 세부입니다. 부모가 이 호출 방식을 바꾸면, 자식이 공개 메서드만 재정의했어도 결과가 달라집니다. 예를 들어 부모의 `addAll`이 내부에서 `add`를 부르다가 다음 버전에서 직접 저장하도록 바뀌면, `add`를 재정의해 개수를 세던 자식의 결과가 달라집니다. 이런 문제를 취약한 기반 클래스(fragile base class) 문제라고 합니다.",
    },
    {
      id: "oop-010",
      topic: "inheritance",
      level: 3,
      type: "choice",
      q: "모든 서비스가 상속하는 `BaseService`의 `execute()`에 조회 결과 캐시를 추가해 배포했다. 그 뒤 결제 서비스가 이미 취소된 주문을 결제 가능 상태로 읽는 장애가 났다. 이 장애가 보여 주는 상속의 문제로 가장 알맞은 것은?",
      choices: [
        "자식 클래스가 많아질수록 메서드 호출이 느려진다",
        "부모 한 곳의 변경이 그 기능이 필요 없는 자식에게도 전파된다",
        "자식 클래스가 부모의 `private` 필드를 직접 바꿀 수 있다",
        "자식은 부모 메서드를 재정의할 수 없어 기능을 끌 방법이 없다",
      ],
      answer: 1,
      explain: "상속하면 부모의 변경이 모든 자식에게 그대로 전달됩니다. 캐시가 필요 없는 결제 서비스도 캐시 로직을 물려받아 오래된 상태를 읽었습니다. 자식이 메서드를 재정의해 기능을 끌 수는 있지만, 부모가 바뀔 때마다 모든 자식을 검토해야 하는 구조 자체가 문제입니다. 합성으로 바꾸면 캐시가 필요한 서비스만 캐시 객체를 받습니다.",
    },
    {
      id: "oop-011",
      topic: "inheritance",
      level: 2,
      type: "choice",
      q: "다음 중 상속을 써도 무리가 적은 경우는?",
      choices: [
        "두 클래스는 is-a 관계가 아니지만 메서드 몇 개를 재사용하고 싶다",
        "설정값에 따라 실행 중에 다른 구현으로 바꿔 끼워야 한다",
        "이미 다른 클래스를 상속한 클래스에 두 번째 부모의 기능을 더하려 한다",
        "부모가 확장용으로 설계되어 재정의 지점과 호출 시점이 문서화되어 있다",
      ],
      answer: 3,
      explain: "자식이 실제로 부모의 한 종류이고 부모가 확장을 염두에 두고 설계되었다면, 상속의 위험이 작습니다. Josh Bloch는 이를 '상속을 위해 설계하고 문서화하라. 그렇지 않으면 상속을 금지하라'고 정리했습니다. 실행 중 구현 교체는 상속으로 할 수 없고, TypeScript 클래스는 `extends`로 부모를 하나만 가질 수 있습니다. 코드 재사용만이 목적이면 합성이 낫습니다.",
    },
    {
      id: "oop-012",
      topic: "composition",
      level: 1,
      type: "short",
      q: "GoF의 『Design Patterns』가 제시한 원칙 \"클래스 상속보다 객체 ○○을 우선하라\"에서 ○○에 들어갈 말은?",
      answer: ["합성", "composition", "객체합성", "objectcomposition", "컴포지션", "구성", "객체구성"],
      explain: "원문은 \"Favor object composition over class inheritance\"입니다. GoF는 상속을 부모의 내부가 자식에게 보이는 화이트박스 재사용, 합성을 공개 인터페이스로만 협력하는 블랙박스 재사용이라고 부릅니다. 위임(delegation)은 합성한 객체에 일을 넘기는 방식이고, 원칙의 이름에 들어간 말은 아닙니다.",
    },

    // 인터페이스, 추상 클래스
    {
      id: "oop-013",
      topic: "interface",
      level: 2,
      type: "ox",
      q: "`interface PaymentMethod { pay(won: number): string }`가 있다. `implements PaymentMethod`를 선언하지 않은 `Card` 클래스라도 `pay(won: number): string` 메서드가 있으면, `Card` 객체를 `PaymentMethod` 타입 변수에 대입할 수 있다.",
      answer: true,
      explain: "TypeScript는 이름이 아니라 멤버의 구조로 타입 호환성을 판단합니다(structural typing). Java나 C#처럼 이름으로 판단하는 언어에서는 같은 코드가 오류입니다. `implements`는 클래스가 계약을 지키는지 선언한 곳에서 검사해 줄 뿐, 대입 가능 여부를 정하지 않습니다. `PaymentMethod`의 멤버는 `pay` 하나이고 `Card`가 같은 모양의 `pay`를 가지므로 대입할 수 있습니다.",
    },
    {
      id: "oop-014",
      topic: "abstract-class",
      level: 3,
      type: "choice",
      q: "다음 코드를 타입 검사 없이 `node app.ts`로 실행했다(Node.js 24). 결과로 옳은 것은?",
      code: `abstract class Notifier {
  abstract send(to: string): void;
  notify(to: string): void {
    console.log(\`notify \${to}\`);
    this.send(to);
  }
}

const n = new Notifier();
n.notify("ops");`,
      choices: [
        "타입 제거 단계에서 `TS2511` 오류가 나서 실행이 시작되지 않는다",
        "`notify ops`를 출력한 뒤 `this.send is not a function` 오류가 난다",
        "`new Notifier()`에서 추상 클래스를 생성할 수 없다는 `TypeError`가 난다",
        "추상 메서드는 빈 함수로 바뀌므로 `notify ops`만 출력하고 끝난다",
      ],
      answer: 1,
      explain: "Node는 타입 문법을 지우기만 하고 타입 검사를 하지 않습니다. `abstract` 키워드와 추상 메서드 선언이 지워지면 `Notifier`는 일반 클래스가 되어 생성에 성공하고, 없는 `send`를 호출하는 시점에 `TypeError`가 납니다. `TS2511`(Cannot create an instance of an abstract class)은 `tsc`로 타입 검사를 할 때만 나옵니다. 그래서 Node로 바로 실행하는 프로젝트도 CI(코드를 올릴 때마다 자동으로 검사하고 빌드하는 과정)에서 `tsc --noEmit`을 따로 실행해야 합니다.",
    },
    {
      id: "oop-015",
      topic: "abstract-class",
      level: 2,
      type: "choice",
      q: "알림 발송 구현이 이메일, SMS, 푸시 세 가지다. 셋 모두 '수신 거부 확인, 템플릿 렌더링, 발송, 결과 기록' 순서가 같고 발송 단계만 다르다. 보기 가운데 가장 알맞은 설계는?",
      choices: [
        "인터페이스에 네 단계를 모두 선언하고 구현마다 네 단계를 따로 쓴다",
        "발송 방식마다 독립 클래스를 만들고 공통 단계는 각 클래스에 복사한다",
        "공통 순서와 단계를 추상 클래스에 두고 발송 단계만 추상 메서드로 둔다",
        "한 클래스가 `type` 인자를 받아 `switch`로 발송 방식을 나눈다",
      ],
      answer: 2,
      explain: "여러 구현이 같은 처리 흐름과 공통 코드를 공유하고 일부 단계만 다를 때는 추상 클래스가 알맞습니다. 공통 단계를 한 번만 쓰고, 달라지는 발송 단계만 자식이 구현합니다. 인터페이스만 쓰면 공통 단계를 구현마다 반복하게 되고, `switch` 방식은 발송 방식을 추가할 때마다 같은 클래스를 고쳐야 합니다. 이 구조는 05장에서 다루는 템플릿 메서드 패턴입니다. 보기에는 없지만, 발송 단계만 인터페이스로 분리해 공통 흐름을 가진 클래스가 생성자로 받는 합성 방식(전략 패턴)도 같은 중복을 없앱니다.",
    },
    {
      id: "oop-016",
      topic: "interface",
      level: 2,
      type: "ox",
      q: "여러 클래스가 `implements FileStore`로 구현한 인터페이스에 필수 메서드 `exists()`를 추가하면, `exists()`가 없는 구현 클래스마다 타입 오류가 난다.",
      answer: true,
      explain: "인터페이스는 구현을 담을 수 없으므로, 필수 메서드를 추가하면 모든 구현이 새 메서드를 직접 갖춰야 합니다(`TS2420`). 추상 클래스에 구현이 있는 메서드를 추가하면 자식은 그대로 물려받으므로 오류가 나지 않습니다. Erich Gamma는 이 차이를 두고, 인터페이스는 부모를 고를 자유를, 추상 클래스는 나중에 메서드를 추가할 자유를 준다고 설명합니다.",
    },

    // 결합도와 응집도
    {
      id: "oop-017",
      topic: "coupling-cohesion",
      level: 2,
      type: "short",
      q: "전역 설정 객체에 필드 10개가 있고, 모듈 4개가 이 객체를 함께 읽고 쓴다. 1974년 Structured Design 논문의 계산 방식으로, 변경과 오류가 번질 수 있는 경로는 몇 개인가?",
      answer: ["120", "120개", "120가지"],
      explain: "요소 N개를 모듈 M개가 공유하면 경로는 N × M × (M - 1)개이므로 10 × 4 × 3 = 120입니다. A가 B에 묶이는 것과 B가 A에 묶이는 것을 따로 세므로 모듈 순서쌍 M × (M - 1)을 씁니다. 논문은 모듈 3개가 변수 25개를 공유하면 경로가 150개라는 예를 듭니다. 모듈이 실제로 그 필드를 쓰는지와 상관없이 공유하는 모든 요소가 경로가 된다는 점이 전역 데이터의 문제입니다.",
    },
    {
      id: "oop-018",
      topic: "coupling-cohesion",
      level: 3,
      type: "choice",
      q: "할인 계산 함수 `calcDiscount(req)`가 HTTP 요청 객체를 받아 `req.user.grade`와 `req.body.amount`만 쓴다. 같은 계산을 메시지 컨슈머에서도 쓰려 한다. 이 함수는 같은 팀이 관리하므로 고칠 수 있다. 결합도 관점에서 가장 알맞은 판단은?",
      choices: [
        "요청 객체는 참조로 넘어가므로 결합이 없다. 그대로 재사용한다",
        "쓰는 필드가 두 개뿐이므로 결합은 이미 가장 약한 단계다",
        "컨슈머에서 메시지를 HTTP 요청 형태로 바꾸는 변환 코드를 만든다",
        "`grade`와 `amount`만 인자로 받게 바꿔 HTTP 계층과 분리한다",
      ],
      answer: 3,
      explain: "함수가 쓰는 값은 두 개인데 요청 객체 전체에 의존하므로, 요청 구조가 바뀌거나 HTTP가 아닌 곳에서 부를 때마다 영향을 받습니다. 필요한 값만 인자로 받으면 데이터만 넘기는 가장 약한 결합이 됩니다. 메시지를 가짜 요청 객체로 바꾸는 방법은 동작은 하지만, 할인 계산이 계속 HTTP 구조에 묶여 있습니다. 함수를 고칠 수 없는 외부 코드라면 이런 변환 계층이 차선책입니다. 이런 형태는 뒤에 나온 결합도 분류에서 스탬프 결합(stamp coupling)이라고 부르며, 1974년 Structured Design 논문도 작업과 관계없는 요소가 연결에 섞이면 결합이 불필요하게 커진다고 설명합니다.",
    },
    {
      id: "oop-019",
      topic: "coupling-cohesion",
      level: 3,
      type: "choice",
      q: "`sms`, `mail`은 다른 모듈에 선언된 발송 객체다. 결제 완료 알림을 보내는 다음 함수의 결합 형태와 개선 방향으로 옳은 것은?",
      code: `function notify(
  total: number,
  urgent: boolean,
  viaSms: boolean,
) {
  const text = \`\${total}원 결제\`;
  const msg = urgent
    ? \`[긴급] \${text}\`
    : text;
  if (viaSms) sms.send(msg);
  else mail.send(msg);
}

notify(30000, true, false);`,
      choices: [
        "제어 결합이다. 플래그 대신 목적별 함수로 나눠 호출자가 고르게 한다",
        "데이터 결합이다. 불리언도 값이므로 더 고칠 것이 없다",
        "내용 결합이다. 호출자가 함수 안의 지역 변수를 바꾸기 때문이다",
        "제어 결합이다. 플래그 두 개를 숫자 코드 하나로 합치면 해결된다",
      ],
      answer: 0,
      explain: "`urgent`, `viaSms`는 처리할 데이터가 아니라 함수 안의 실행 경로를 고르는 신호이므로 제어 결합입니다. 호출자가 함수 내부의 분기를 알아야 하고, 분기가 바뀌면 호출자도 영향을 받습니다. 플래그를 숫자 코드로 합쳐도 내부 흐름을 고르는 신호라는 점은 같습니다. 1974년 논문은 플래그로 묶인 기능을 기능별 모듈로 나누는 방법을 제시합니다.",
    },
    {
      id: "oop-020",
      topic: "coupling-cohesion",
      level: 2,
      type: "ox",
      q: "잘 설계된 시스템이라면 모듈 사이의 결합을 0으로 만드는 것이 목표이다.",
      answer: false,
      explain: "모듈이 협력하려면 서로 호출하거나 데이터를 주고받아야 하므로 결합을 없앨 수 없습니다. Martin Fowler는 모듈 사이의 결합을 금지하면 모든 것을 큰 모듈 하나에 넣게 되고, 결합이 그 안에 숨을 뿐이라고 설명합니다. 목표는 결합의 수를 줄이고, 의존 방향을 정리하고, 순환 의존을 피하는 것입니다.",
    },
    {
      id: "oop-021",
      topic: "coupling-cohesion",
      level: 2,
      type: "choice",
      q: "`bootstrap.ts`에 로그 설정 초기화, 메트릭 서버 시작, 크론 작업 등록, 임시 디렉터리 정리가 들어 있다. 네 작업은 서로 데이터를 주고받지 않고, 서버가 시작할 때 함께 실행된다는 점만 같다. 1974년 Structured Design 논문의 분류로 이 모듈의 응집 형태는?",
      choices: [
        "기능적 응집(functional)",
        "순차적 응집(sequential)",
        "시간적 응집(temporal)",
        "우연적 응집(coincidental)",
      ],
      answer: 2,
      explain: "같은 시점에 실행된다는 이유로 묶인 모듈은 시간적 응집입니다. 1974년 논문은 초기화(initialization), 정리(clean-up) 모듈을 대표 예로 듭니다. 한 작업의 출력이 다음 작업의 입력이 되면 순차적 응집인데, 이 네 작업은 데이터를 주고받지 않습니다. 실행 시점이라는 공통점이 있으므로, 아무 관계가 없는 우연적 응집보다 높은 단계로 봅니다.",
    },
    {
      id: "oop-022",
      topic: "coupling-cohesion",
      level: 3,
      type: "choice",
      q: "주문 서비스와 정산 서비스가 같은 `orders` 테이블을 직접 읽고 쓴다. 주문 팀이 `amount` 컬럼 이름을 `total_amount`로 바꿔 배포하자 정산 배치가 실패했다. 구조적 원인과 개선 방향으로 가장 알맞은 것은?",
      choices: [
        "공통 결합이다. 테이블 소유 서비스를 하나로 두고 API로 제공한다",
        "정산 배치의 응집도가 낮다. 정산 배치를 기능별로 더 잘게 나눈다",
        "제어 결합이다. 정산 배치가 컬럼 이름을 플래그로 받게 바꾼다",
        "배포 순서 문제다. 앞으로 정산 서비스를 항상 먼저 배포한다",
      ],
      answer: 0,
      explain: "두 서비스가 같은 테이블을 직접 쓰면 테이블이 전역 데이터 역할을 하는 공통 결합이 되어, 한쪽의 스키마 변경이 다른 쪽을 바로 깨뜨립니다. 테이블을 한 서비스가 소유하고 다른 서비스는 그 서비스의 API나 이벤트로 데이터를 받으면, 내부 컬럼을 바꿔도 공개한 계약만 지키면 됩니다. 정산 서비스를 먼저 배포하면 아직 없는 `total_amount`를 읽게 되므로 순서로는 해결되지 않습니다. 서비스별 데이터 소유는 07장의 Database per Service에서 다룹니다.",
    },
    {
      id: "oop-023",
      topic: "coupling-cohesion",
      level: 1,
      type: "short",
      q: "관계없는 함수들을 `utils.ts` 한 파일에 모아 둔 모듈처럼, 요소 사이에 의미 있는 관계가 없는 가장 낮은 단계의 응집 이름은?",
      answer: ["우연적응집", "우연적", "우연응집", "우연적응집도", "coincidental", "coincidentalcohesion", "coincidentalbinding", "우연적응집(coincidental)"],
      explain: "우연적 응집(coincidental cohesion)입니다. 1974년 논문은 응집도를 binding이라고 부르고, 이미 작성한 프로그램을 나중에 모듈로 쪼개거나 중복 코드를 한곳에 모을 때 이런 모듈이 생긴다고 설명합니다. 한 호출자를 위해 고치면 다른 호출자가 깨지기 쉽습니다. 가장 높은 단계는 모든 요소가 기능 하나를 위해 모인 기능적 응집입니다.",
    },
    // 추가 문제: 객체지향의 특징과 캡슐화
    {
      id: "oop-024",
      topic: "oop-features",
      level: 2,
      type: "choice",
      q: "결제 처리 코드가 `if (order.status === \"PENDING\" && order.total === amount) order.markPaid()`처럼 주문의 상태를 꺼내 바깥에서 판단한 뒤 상태를 바꾼다. 같은 판단이 여러 파일에 있다. Tell Don't Ask 관점에서 가장 알맞은 개선은?",
      choices: [
        "`status`와 `total`에 getter를 더해 읽는 코드를 명확히 한다",
        "판단 코드를 `PaymentValidator` 유틸 함수 하나로 옮긴다",
        "`markPaid`를 `private`으로 바꿔 바깥 호출을 막는다",
        "`order.pay(amount)`가 상태 확인과 변경을 함께 하게 한다",
      ],
      answer: 3,
      explain: "Tell Don't Ask는 객체에 데이터를 물어 바깥에서 판단하지 말고, 객체에 할 일을 말하라는 원칙입니다. `pay(amount)`가 상태와 금액을 확인하고 상태를 바꾸면 규칙이 `Order` 한곳에 모입니다. getter를 더하거나 유틸 함수로 옮기면 판단은 여전히 `Order` 바깥에 있어서, 유틸을 거치지 않는 코드가 생기면 같은 문제가 생깁니다. `markPaid`만 막으면 결제 완료로 바꿀 방법 자체가 사라집니다.",
    },
    {
      id: "oop-025",
      topic: "oop-features",
      level: 1,
      type: "short",
      q: "Alan Kay는 자신이 말한 객체지향의 핵심으로 세 가지를 꼽았다. 상태를 보호하고 숨기는 것, 늦은 바인딩, 그리고 객체끼리 무엇을 주고받는 것인가? (한 단어)",
      answer: ["메시지", "메시징", "messaging", "message", "메시지전달", "메세지", "메세징"],
      explain: "메시지(messaging)입니다. Alan Kay는 2003년 이메일에서 객체지향을 메시지 주고받기, 상태의 보호와 숨김, 늦은 바인딩으로 설명했습니다. 객체가 서로의 내부를 직접 바꾸지 않고 메시지(메서드 호출)로만 협력한다는 생각이 캡슐화와 이어집니다. 상속은 그가 꼽은 세 가지에 들어 있지 않습니다.",
    },

    // 추가 문제: 추상화와 다형성
    {
      id: "oop-026",
      topic: "abstraction-polymorphism",
      level: 3,
      type: "choice",
      q: "계좌이체를 더하면서 `Kind`에 `\"transfer\"`를 넣었지만 `refund`는 고치지 않았다. 이 코드를 `tsc --noEmit --strict`로 검사하고 `node`로 실행한 결과로 옳은 것은?",
      code: `type Kind =
  | "card"
  | "point"
  | "transfer";
function refund(
  kind: Kind,
  won: number,
) {
  if (kind === "card") {
    return \`카드 \${won}원 취소\`;
  }
  return \`포인트 \${won}점 복구\`;
}
console.log(refund("transfer", 30000));`,
      choices: [
        "`tsc`가 `transfer` 분기가 없다는 오류를 낸다",
        "`tsc`는 통과하고 `포인트 30000점 복구`가 출력된다",
        "`tsc`는 통과하고 실행 중 `TypeError`가 난다",
        "`tsc`는 통과하고 `undefined`가 출력된다",
      ],
      answer: 1,
      explain: "`tsc`는 TypeScript의 타입 검사기이고, `--noEmit`은 파일을 만들지 않고 검사만 하는 옵션, `--strict`는 엄격한 검사를 모두 켜는 옵션입니다. 마지막 `return`이 카드가 아닌 모든 결제를 포인트로 처리하므로, 계좌이체 환불이 오류 없이 포인트 복구로 처리됩니다. 모든 경로가 문자열을 돌려주므로 `tsc`도 오류를 내지 않고, `undefined`도 나오지 않습니다. 분기가 여러 함수에 흩어져 있으면 이렇게 빠뜨린 곳을 검사도 실행도 알려 주지 않습니다. 결제 수단마다 클래스를 두면 빠뜨린 메서드를 타입 검사가 찾습니다.",
    },
    {
      id: "oop-027",
      topic: "abstraction-polymorphism",
      level: 2,
      type: "ox",
      q: "`type PaymentMethod = { pay(won: number): string; refund(won: number): string }`가 있다. 새 `Transfer` 클래스에 `implements`를 쓰지 않고 `refund`도 빠뜨렸다면, `Transfer` 객체를 `PaymentMethod` 자리에 넘기는 곳에서 `tsc`가 오류를 낸다.",
      answer: true,
      explain: "맞습니다. `tsc`는 TypeScript의 타입 검사기입니다. `implements`가 없으면 클래스 선언에서는 검사하지 않지만, `checkout(new Transfer())`나 `PaymentMethod`를 돌려주는 `create()`처럼 그 타입 자리에 넘기는 곳에서 모양을 비교합니다. `refund`가 없으므로 `Property 'refund' is missing` 오류가 납니다. `implements`를 쓰면 같은 오류를 클래스 선언에서 더 일찍 볼 수 있습니다.",
    },

    // 추가 문제: 상속과 취약한 기반 클래스
    {
      id: "oop-028",
      topic: "inheritance",
      level: 3,
      type: "choice",
      q: "부모 생성자가 자식이 재정의한 메서드를 부른다. Node.js 24로 실행한 결과와 이유로 옳은 것은?",
      code: `class Base {
  constructor() {
    this.init();
  }
  init() {}
}
class Card extends Base {
  fee = 100;
  init() {
    console.log(this.fee);
  }
}
new Card();`,
      choices: [
        "`100`, 자식 필드는 객체를 만들 때 가장 먼저 초기화된다",
        "출력 없음, 부모 생성자는 부모의 `init`만 부른다",
        "`TypeError`, 생성 중인 객체의 메서드는 부를 수 없다",
        "`undefined`, 부모 생성자가 자식 필드 초기화보다 먼저 실행된다",
      ],
      answer: 3,
      explain: "자식 클래스의 필드는 부모 생성자가 끝난 뒤에 초기화됩니다. 부모 생성자의 `this.init()`은 실제 객체인 `Card`의 `init`을 부르지만, 그 시점에는 `fee`가 아직 없어서 `undefined`가 나옵니다. `Set`을 상속한 `CountingSet`의 횟수가 1로 나온 것과 같은 이유입니다. 자식은 부모가 언제 어떤 메서드를 부르는지까지 알아야 하므로, 부모의 내부에 기대게 됩니다.",
    },

    // 추가 문제: 합성과 위임
    {
      id: "oop-029",
      topic: "composition",
      level: 2,
      type: "choice",
      q: "`Card`는 생성자로 받은 `Logger`를 `#logger` 필드에 두고 결제할 때 `log`를 부른다. 테스트에서 결제 기록 내용을 확인하려 할 때 가장 알맞은 방법은?",
      choices: [
        "`Card`를 상속한 테스트용 클래스에서 `pay`를 재정의한다",
        "기록을 배열에 모으는 가짜 `Logger`를 생성자로 넘긴다",
        "`console.log`를 전역에서 바꿔치기한 뒤 출력을 비교한다",
        "테스트 코드에서 `card.#logger`를 직접 다른 객체로 바꾼다",
      ],
      answer: 1,
      explain: "합성에서는 객체를 만들 때 넘기는 값만 바꾸면 됩니다. 배열에 기록을 모으는 가짜 `Logger`를 넘기면 `Card` 코드를 고치지 않고 기록을 확인할 수 있습니다. `pay`를 재정의하면 테스트하려던 코드 대신 테스트용 코드를 검사하게 됩니다. `console.log`를 전역에서 바꾸면 다른 테스트에 영향을 줄 수 있고, `#` 필드는 클래스 밖에서 접근할 수 없습니다.",
    },
    {
      id: "oop-030",
      topic: "composition",
      level: 3,
      type: "choice",
      q: "다음 코드를 `tsc --noEmit --strict`로 검사하고 Node.js 24로 실행한 결과로 옳은 것은?",
      code: `type Logger = {
  log(msg: string): void;
};
class Card {
  #logger: Logger;
  constructor(logger: Logger) {
    this.#logger = logger;
  }
  pay(won: number) {
    this.#logger.log(\`카드 \${won}\`);
    return \`카드 \${won}원 승인\`;
  }
}
const lines: string[] = [];
const card = new Card({
  log: (m) => lines.push(m),
});
card.pay(100);
card.pay(200);
console.log(lines.length, lines[1]);`,
      choices: [
        "`2 카드 200`, `log`에 넘긴 글이 배열에 쌓인다",
        "`2 카드 200원 승인`, `pay`의 반환값이 기록된다",
        "타입 오류, `push`는 숫자를 돌려주므로 `void`와 맞지 않는다",
        "`0 undefined`, `#logger` 안에서는 바깥 배열을 바꿀 수 없다",
      ],
      answer: 0,
      explain: "`Card`는 `log`에 `카드 금액` 글만 넘기므로 배열에는 `카드 100`, `카드 200`이 쌓입니다. `pay`의 반환값은 기록과 관계없습니다. 반환 타입이 `void`인 자리에는 값을 돌려주는 함수도 넘길 수 있어서 타입 검사기 `tsc`는 통과합니다. 넘긴 함수는 바깥의 `lines`를 그대로 참조하므로 `#` 필드에 담겨도 배열을 바꿀 수 있습니다.",
    },
    {
      id: "oop-031",
      topic: "composition",
      level: 1,
      type: "short",
      q: "GoF는 상속처럼 부모의 내부가 자식에게 보이는 재사용을 화이트박스 재사용이라고 부른다. 합성처럼 상대의 내부를 모른 채 공개된 메서드로만 협력하는 재사용은 무엇이라고 부르는가?",
      answer: ["블랙박스재사용", "블랙박스", "black-boxreuse", "blackboxreuse", "black-box", "blackbox"],
      explain: "블랙박스 재사용(black-box reuse)입니다. 합성에서 `Card`는 `Logger`의 `log`라는 공개 메서드만 알기 때문에, `Logger`의 내부 구현이 바뀌어도 `log`의 모양이 같으면 영향을 받지 않습니다. 화이트박스 재사용인 상속은 자식이 부모의 내부에 기대므로 취약한 기반 클래스 문제가 생깁니다.",
    },

    // 추가 문제: 인터페이스
    {
      id: "oop-032",
      topic: "interface",
      level: 3,
      type: "choice",
      q: "다음 코드를 타입 검사 없이 `node app.ts`로 실행했다(Node.js 24). 결과로 옳은 것은?",
      code: `interface PaymentMethod {
  pay(won: number): string;
}
class Card implements PaymentMethod {
  pay(won: number) {
    return \`카드 \${won}원 승인\`;
  }
}
const m: PaymentMethod = new Card();
const ok = m instanceof PaymentMethod;
console.log(ok);`,
      choices: [
        "`true`, `Card`가 `implements`로 약속을 지켰기 때문",
        "`false`, 객체를 만든 클래스가 `PaymentMethod`가 아니기 때문",
        "`ReferenceError`, 인터페이스는 실행 전에 지워져 이름이 없기 때문",
        "`TypeError`, 인터페이스는 생성자가 아니기 때문",
      ],
      answer: 2,
      explain: "Node는 타입 문법을 지우고 실행하므로 `interface` 선언도 사라집니다. 실행 중에는 `PaymentMethod`라는 이름이 없어서 `ReferenceError: PaymentMethod is not defined`가 납니다. `implements`도 함께 지워지므로 실행 결과에 영향을 주지 않습니다. `tsc`로 검사하면 같은 줄에서 `TS2693` 오류가 납니다. 실행 중에 확인하려면 판별 필드나 타입 가드를 씁니다.",
    },

    // 추가 문제: 추상 클래스
    {
      id: "oop-033",
      topic: "abstract-class",
      level: 2,
      type: "ox",
      q: "추상 클래스 `Payment`를 `Card`와 `Point`가 상속한다. `Payment`에 구현 코드가 있는 메서드 `receipt()`를 새로 더하면, `Card`와 `Point`에도 `receipt()`를 구현해야 타입 검사를 통과한다.",
      answer: false,
      explain: "구현 코드가 있는 메서드는 자식이 그대로 물려받으므로 `Card`와 `Point`를 고치지 않아도 됩니다. 자식이 반드시 채워야 하는 것은 `abstract`를 붙인 메서드뿐입니다. Erich Gamma가 추상 클래스는 나중에 메서드를 더할 자유를 준다고 설명한 이유입니다. 반대로 인터페이스에 필수 메서드를 더하면 모든 구현 클래스에서 오류가 납니다.",
    },
  ],
});
