# AI

실력 향상을 위한 공부 기록입니다. LLM 애플리케이션과 에이전트를 만들고 평가하고 운영하는 방법을 정리합니다.

학습 사이트: https://alexgim961101.github.io/AI/ (노트와 문제를 휴대폰에서 읽고 풀 수 있습니다. 홈 화면에 추가하면 오프라인에서도 열립니다.)

## 구성

| 구성 | 위치 | 설명 |
|---|---|---|
| 학습 노트 | 장 폴더의 `*.md` | 소주제 하나를 파일 하나에 정리합니다. |
| 질문 | 장 폴더의 `questions.md` | 개념을 말로 설명하는 연습용 질문입니다. 답변은 펼쳐서 확인합니다. |
| 학습 사이트 | `docs/` | 노트, 질문, 개념 확인 문제를 한 화면에서 이어서 봅니다. 기록은 브라우저에 저장됩니다. |
| 프로젝트 | [`projects/`](projects/) | 직접 만들고 평가한 프로젝트입니다. 평가 방법과 결과를 함께 남깁니다. |

## 목차

| 부 | 장 | 소주제 | 정리 완료 |
|---|---|---|---|
| 기초 개념 | [01. LLM 기초](01-llm-basics/) | 7 | 7 / 7 |
|  | [02. 프롬프트와 컨텍스트 엔지니어링](02-prompt-context/) | 6 | 0 / 6 |
|  | [03. 검색과 RAG](03-rag/) | 8 | 0 / 8 |
| 에이전트 | [04. Tool Use와 에이전트](04-agent/) | 8 | 0 / 8 |
| 품질과 안전 | [05. 평가](05-evals/) | 7 | 0 / 7 |
|  | [06. 보안과 안전](06-security/) | 6 | 0 / 6 |
| 운영과 인프라 | [07. 운영](07-llmops/) | 7 | 0 / 7 |
|  | [08. 모델 적응과 서빙](08-adaptation-serving/) | 6 | 0 / 6 |
| 도구 | [09. 프로토콜과 SDK](09-protocols-sdk/) | 5 | 0 / 5 |
| 응용 설계 | [10. 문제 정의와 솔루션 설계](10-solution-design/) | 5 | 0 / 5 |
|  | [11. LLM 시스템 설계](11-system-design/) | 5 | 0 / 5 |

전체 소주제는 70개입니다. 장 폴더의 README에서 소주제 목록과 진행 상태를 볼 수 있습니다.

## 참고 자료

- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (Anthropic, 2024-12)
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (Anthropic, 2025-09)
- [Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (Anthropic, 2025-09)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (Anthropic, 2026-01)
- [Introducing Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval) (Anthropic, 2024-09)
- [Model Context Protocol Specification](https://modelcontextprotocol.io/specification/latest)
- [A practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/) (OpenAI)
- [AI Engineering](https://github.com/chiphuyen/aie-book) (Chip Huyen, O'Reilly, 2025)
- [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/), [AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/) (Hamel Husain)
- [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/)
- [The lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (Simon Willison, 2025-06)
