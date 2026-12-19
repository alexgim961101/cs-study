# 샘플링(temperature, top-p)

> 샘플링은 모델이 낸 다음 토큰 확률 분포에서 실제로 출력할 토큰 하나를 고르는 규칙입니다.

## 핵심

### 확률 분포 다듬기

- 모델은 어휘 전체에 점수(logit)를 내고, softmax로 확률로 바꿉니다.
- temperature T는 softmax 전에 logit을 T로 나눕니다. T가 1보다 작으면 분포가 뾰족해지고, 크면 평평해집니다.
- T가 0에 가까우면 확률 1위 토큰만 고르는 greedy decoding과 같아집니다.
- T는 확률의 크기만 바꾸고 순위는 바꾸지 않습니다.

### 후보 자르기

- top-k는 확률 상위 k개만 남깁니다.
- top-p(nucleus sampling)는 확률이 높은 순서로 더해 누적 확률이 p 이상이 되는 가장 작은 집합만 남깁니다. 분포가 뾰족하면 후보가 적고, 평평하면 많습니다.
- 남은 후보의 확률을 합이 1이 되게 다시 나눈 뒤 하나를 뽑습니다.
- 늘 1위만 고르면 밋밋하고 반복되는 글이 나오기 쉽습니다. 그래서 확률이 낮은 꼬리만 잘라 내고 샘플링합니다.

### 운영에서 보이는 곳

- 분류와 추출처럼 답이 정해진 작업은 낮은 T, 아이디어 생성은 높은 T가 어울립니다.
- T가 0이어도 완전히 결정적이지 않습니다. 서버 부하에 따라 배치 크기가 바뀌면 수치 계산 결과가 미세하게 달라질 수 있습니다. 한 토큰이 달라지면 그 뒤 문장도 크게 달라질 수 있습니다.
- 그래서 재시도는 다른 답을 낼 수 있다고 가정하고, 평가는 여러 번 실행해서 봅니다.
- 제공사에 따라 최신 모델이나 API 버전은 sampling 파라미터를 받지 않거나 기본값만 허용하고, 그 밖의 요청은 오류로 거절합니다(2026-12 확인). 이때는 프롬프트로 출력을 조절합니다.

## 직접 확인하기

실행 환경: macOS, Python 3.12, numpy 2.5.5

```python
import numpy as np

tokens = ["DB", "네트워크", "배포", "디스크", "고양이"]
logits = np.array([2.0, 1.5, 0.5, 0.0, -1.5])

def softmax(z, t):
    e = np.exp((z - z.max()) / t)
    return e / e.sum()

def top_p(p, threshold):
    order = np.argsort(-p)
    cum = np.cumsum(p[order])
    k = np.searchsorted(cum, threshold) + 1
    return [tokens[i] for i in order[:k]]

for t in [0.2, 1.0, 2.0]:
    p = softmax(logits, t)
    print(f"T={t}", p.round(3), top_p(p, 0.9))
```

```text
T=0.2 [0.924 0.076 0.001 0.    0.   ] ['DB']
T=1.0 [0.501 0.304 0.112 0.068 0.015] ['DB', '네트워크', '배포']
T=2.0 [0.358 0.279 0.169 0.132 0.062] ['DB', '네트워크', '배포', '디스크']
```

- 어느 T에서도 순위는 같고, T가 커질수록 하위 토큰의 확률이 커집니다.
- 같은 top-p 0.9라도 T가 크면 남는 후보가 늘어납니다.

## 관련 주제

- [트랜스포머와 어텐션 개요](transformer.md)
- [환각이 생기는 이유](hallucination.md)
- [pass@k와 pass^k](../05-evals/pass-k.md)

## 출처

- [The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751) (Holtzman et al., 2020)
- [Glossary: Temperature](https://platform.claude.com/docs/en/about-claude/glossary) (Claude API 문서)
- [Defeating Nondeterminism in LLM Inference](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/) (Thinking Machines, 2025)
- [Model deprecations: API parameter deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations) (Claude API 문서)
