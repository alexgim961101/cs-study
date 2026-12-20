// 과목과 장 목록입니다. 장을 추가하면 과목 README의 목차도 함께 고칩니다.
// 과목 id는 repo의 과목 폴더 이름, 장 폴더는 <과목 id>/<no>-<장 id>/입니다.
// 과목의 sims에 등록한 인터랙티브 화면은 첫 화면을 열 때 서비스 워커가 오프라인용으로 미리 받아 둡니다.
QUIZ.configure({
  repoUrl: "https://github.com/alexgim961101/cs-study",
  subjects: [
    {
      id: "os",
      short: "OS",
      title: "운영체제",
      chapters: [
        { id: "overview", no: "01", title: "운영체제 개요", part: "기초" },
        { id: "process", no: "02", title: "프로세스", part: "CPU" },
        { id: "thread", no: "03", title: "스레드", part: "CPU" },
        { id: "scheduling", no: "04", title: "CPU 스케줄링", part: "CPU" },
        { id: "synchronization", no: "05", title: "동기화", part: "동시성" },
        { id: "deadlock", no: "06", title: "교착 상태", part: "동시성" },
        { id: "memory", no: "07", title: "메모리 관리", part: "메모리" },
        { id: "virtual-memory", no: "08", title: "가상 메모리", part: "메모리" },
        { id: "linux-memory", no: "09", title: "Linux 메모리", part: "메모리" },
        { id: "file-system", no: "10", title: "파일 시스템", part: "저장장치" },
        { id: "storage", no: "11", title: "I/O와 저장장치", part: "저장장치" },
        { id: "io-model", no: "12", title: "I/O 모델", part: "저장장치" },
        { id: "boot-service", no: "13", title: "부팅과 서비스", part: "Linux 운영" },
        { id: "container", no: "14", title: "가상화와 컨테이너", part: "Linux 운영" },
        { id: "performance", no: "15", title: "성능 분석", part: "Linux 운영" },
      ],
      // 인터랙티브 화면: { id, title, path: "sim/<과목 id>/<이름>.html", chapter: "<장 id>" }
      sims: [
        { id: "file-descriptor", title: "fd 1은 어디로 가나", path: "sim/os/file-descriptor.html", chapter: "overview" },
        { id: "time-sharing", title: "CPU 하나를 나눠 쓰기", path: "sim/os/time-sharing.html", chapter: "overview" },
        { id: "kernel-structure", title: "커널 안에 무엇을 둘까", path: "sim/os/kernel-structure.html", chapter: "overview" },
        { id: "privilege", title: "이 명령을 실행할 수 있을까", path: "sim/os/privilege.html", chapter: "overview" },
        { id: "interrupt", title: "무엇이 CPU를 멈추나", path: "sim/os/interrupt.html", chapter: "overview" },
        { id: "system-call", title: "write() 따라가기", path: "sim/os/system-call.html", chapter: "overview" },
        { id: "stdio-buffer", title: "printf와 write의 출력 순서", path: "sim/os/stdio-buffer.html", chapter: "overview" },
        { id: "program-execution", title: "./hello가 실행되기까지", path: "sim/os/program-execution.html", chapter: "overview" },
      ],
    },
    {
      id: "network",
      short: "NET",
      title: "네트워크",
      chapters: [
        { id: "basics", no: "01", title: "네트워크 기초", part: "기초" },
        { id: "link", no: "02", title: "링크 계층과 LAN", part: "하위 계층" },
        { id: "ip", no: "03", title: "IP와 라우팅", part: "하위 계층" },
        { id: "transport", no: "04", title: "TCP와 UDP", part: "전송 계층" },
        { id: "socket", no: "05", title: "소켓과 연결 관리", part: "전송 계층" },
        { id: "dns", no: "06", title: "DNS", part: "애플리케이션 계층" },
        { id: "http", no: "07", title: "HTTP", part: "애플리케이션 계층" },
        { id: "security", no: "08", title: "TLS와 웹 보안", part: "애플리케이션 계층" },
        { id: "lb-proxy", no: "09", title: "로드 밸런싱과 프록시", part: "인프라" },
        { id: "linux-net", no: "10", title: "Linux 네트워크", part: "인프라" },
        { id: "container-cloud-net", no: "11", title: "컨테이너와 클라우드 네트워크", part: "인프라" },
        { id: "troubleshooting", no: "12", title: "네트워크 문제 해결", part: "인프라" },
      ],
      // 인터랙티브 화면: { id, title, path: "sim/<과목 id>/<이름>.html", chapter: "<장 id>" }
      sims: [
        { id: "encapsulation", title: "헤더가 붙고 벗겨지는 순서", path: "sim/network/encapsulation.html", chapter: "basics" },
        { id: "router-hop", title: "라우터를 지나는 프레임", path: "sim/network/router-hop.html", chapter: "basics" },
      ],
    },
    {
      id: "db",
      short: "DB",
      title: "데이터베이스",
      chapters: [
        { id: "basics", no: "01", title: "데이터베이스 기초", part: "기초" },
        { id: "sql", no: "02", title: "SQL", part: "기초" },
        { id: "modeling", no: "03", title: "데이터 모델링", part: "기초" },
        { id: "storage", no: "04", title: "저장 구조", part: "내부 구조" },
        { id: "index", no: "05", title: "인덱스", part: "내부 구조" },
        { id: "query", no: "06", title: "쿼리 처리와 최적화", part: "내부 구조" },
        { id: "transaction", no: "07", title: "트랜잭션", part: "트랜잭션" },
        { id: "lock", no: "08", title: "락", part: "트랜잭션" },
        { id: "recovery", no: "09", title: "로그와 회복", part: "트랜잭션" },
        { id: "replication", no: "10", title: "복제와 확장", part: "확장과 분산" },
        { id: "distributed", no: "11", title: "분산 데이터", part: "확장과 분산" },
        { id: "nosql-cache", no: "12", title: "NoSQL과 캐시", part: "실무" },
        { id: "operation", no: "13", title: "운영", part: "실무" },
      ],
      // 인터랙티브 화면: { id, title, path: "sim/<과목 id>/<이름>.html", chapter: "<장 id>" }
      sims: [
        { id: "constraint-check", title: "이 주문을 저장할 수 있을까", path: "sim/db/constraint-check.html", chapter: "basics" },
        { id: "ddl-rollback", title: "ROLLBACK은 어디까지 되돌리나", path: "sim/db/ddl-rollback.html", chapter: "basics" },
      ],
    },
    {
      id: "design-pattern",
      short: "DP",
      title: "디자인 패턴",
      chapters: [
        { id: "oop", no: "01", title: "객체지향 기초", part: "기초" },
        { id: "principles", no: "02", title: "설계 원칙", part: "기초" },
        { id: "creational", no: "03", title: "생성 패턴", part: "GoF 패턴" },
        { id: "structural", no: "04", title: "구조 패턴", part: "GoF 패턴" },
        { id: "behavioral", no: "05", title: "행위 패턴", part: "GoF 패턴" },
        { id: "architecture", no: "06", title: "아키텍처 패턴", part: "아키텍처" },
        { id: "distributed", no: "07", title: "분산 시스템 패턴", part: "아키텍처" },
        { id: "resilience", no: "08", title: "안정성 패턴", part: "아키텍처" },
        { id: "refactoring", no: "09", title: "코드 스멜과 리팩토링", part: "실무" },
      ],
      // 인터랙티브 화면: { id, title, path: "sim/<과목 id>/<이름>.html", chapter: "<장 id>" }
      sims: [
        { id: "new-payment", title: "결제 수단 하나 더하기", path: "sim/design-pattern/new-payment.html", chapter: "oop" },
        { id: "shared-code", title: "공통 코드 바꾸기", path: "sim/design-pattern/shared-code.html", chapter: "oop" },
      ],
    },
    {
      id: "ai",
      short: "AI",
      title: "AI 엔지니어링",
      chapters: [
        { id: "llm-basics", no: "01", title: "LLM 기초", part: "기초 개념" },
        { id: "prompt-context", no: "02", title: "프롬프트와 컨텍스트 엔지니어링", part: "기초 개념" },
        { id: "rag", no: "03", title: "검색과 RAG", part: "기초 개념" },
        { id: "agent", no: "04", title: "Tool Use와 에이전트", part: "에이전트" },
        { id: "evals", no: "05", title: "평가", part: "품질과 안전" },
        { id: "security", no: "06", title: "보안과 안전", part: "품질과 안전" },
        { id: "llmops", no: "07", title: "운영", part: "운영과 인프라" },
        { id: "adaptation-serving", no: "08", title: "모델 적응과 서빙", part: "운영과 인프라" },
        { id: "protocols-sdk", no: "09", title: "프로토콜과 SDK", part: "도구" },
        { id: "solution-design", no: "10", title: "문제 정의와 솔루션 설계", part: "응용 설계" },
        { id: "system-design", no: "11", title: "LLM 시스템 설계", part: "응용 설계" },
      ],
      // 인터랙티브 화면: { id, title, path: "sim/<과목 id>/<이름>.html", chapter: "<장 id>" }
      sims: [
        { id: "sampling", title: "다음 토큰 고르기", path: "sim/ai/sampling.html", chapter: "llm-basics" },
        { id: "kv-cache", title: "KV cache로 다시 계산 줄이기", path: "sim/ai/kv-cache.html", chapter: "llm-basics" },
      ],
    },
  ],
});
