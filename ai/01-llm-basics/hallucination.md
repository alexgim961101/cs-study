# 환각이 생기는 이유

> 환각(hallucination)은 모델이 사실이나 주어진 입력과 맞지 않는 내용을 그럴듯하고 자신 있게 만들어 내는 현상입니다.

## 핵심

### 두 종류

- 사실성 환각은 실제 세계의 사실과 다른 내용입니다. 예를 들어 없는 라이브러리 함수를 지어냅니다.
- 충실성 환각은 사용자가 준 지시나 문서와 다른 내용입니다. 예를 들어 요약에 원문에 없는 수치를 넣습니다.

### 왜 생기는가

- 모델은 사실을 조회하지 않고, 학습한 분포에서 그럴듯한 다음 토큰을 만듭니다. 그럴듯함과 참은 다릅니다.
- 철자처럼 규칙이 있는 패턴은 규모가 커지면 오류가 사라지지만, 학습 데이터에 한 번만 나온 사실은 패턴으로 맞힐 수 없습니다. 이런 사실의 비율이 사전 학습 직후 환각률의 하한이 된다는 분석이 있고, 데이터에 오류가 없어도 마찬가지입니다.
- 많은 평가가 정답률만 셉니다. "모르겠다"는 0점이고 추측은 가끔 맞으므로, 이런 평가에 맞춰 다듬은 모델은 모를 때도 추측하는 쪽으로 기웁니다.
- 사용자 의견에 맞춰 답하는 경향(sycophancy) 때문에 질문의 틀린 전제를 그대로 받아들이기도 합니다.
- 학습 데이터 기준일 뒤의 사실은 모릅니다. 근거 문서가 없거나 검색이 엉뚱한 문서를 가져와도 모델은 빈칸을 그럴듯하게 채울 수 있습니다.

### 운영에서 줄이는 방법

- 근거 문서를 컨텍스트에 넣고, 그 문서만 쓰라고 지시합니다.
- 근거가 없으면 모른다고 답해도 된다고 명시합니다.
- 주장마다 원문 인용을 달게 하고, 인용을 찾지 못한 주장은 지웁니다.
- 같은 질문을 여러 번 실행해 답이 엇갈리면 환각을 의심합니다.
- 환각 비율은 정답이 있는 평가 세트로 배포 전후에 측정합니다.

**이 방법들은 환각을 줄일 뿐 없애지 못합니다. 중요한 결정에 쓰는 출력은 코드 검증이나 사람 검토를 거칩니다.**

## 관련 주제

- [사전 학습과 사후 학습](training-stages.md)
- [샘플링(temperature, top-p)](sampling.md)
- [RAG 실패 분석](../03-rag/rag-failures.md)
- [error analysis와 trace 리뷰](../05-evals/error-analysis.md)

## 출처

- [Why Language Models Hallucinate](https://arxiv.org/abs/2509.04664) (Kalai et al., 2025)
- [Why language models hallucinate](https://openai.com/index/why-language-models-hallucinate/) (OpenAI, 2025)
- [A Survey on Hallucination in Large Language Models](https://arxiv.org/abs/2311.05232) (Huang et al., 2023)
- [Reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations) (Claude API 문서)
