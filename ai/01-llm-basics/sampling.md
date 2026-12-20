# 샘플링(temperature, top-p)

앞 노트에서 트랜스포머의 마지막 층은 어휘 전체 토큰마다 점수(logit)를 냈습니다. 예시 질문 뒤에 답을 쓰는 중이라면 `DB`, `네트워크` 같은 토큰은 점수가 높고 `고양이`는 낮습니다. 설명을 위해 이 노트에서는 단어 하나를 토큰 하나로 봅니다. 이 점수에서 실제로 출력할 토큰 하나는 어떻게 고를까요?

> 샘플링(sampling)은 모델이 낸 다음 토큰 확률에서 실제로 출력할 토큰 하나를 고르는 규칙입니다. temperature와 top-p는 이 규칙을 조절하는 sampling 설정값입니다.

## 핵심

### 점수를 확률로 바꾸고, 그 확률로 뽑습니다

softmax는 점수 목록을 합이 1인 확률로 바꿉니다. 점수가 높은 토큰일수록 확률이 큽니다. 늘 확률 1위만 고르는 방식을 greedy decoding이라고 하는데, 이렇게 하면 밋밋하고 같은 말을 반복하는 글이 나오기 쉽습니다. 그래서 확률에 따라 무작위로 뽑되, 확률이 아주 낮은 후보는 미리 잘라 냅니다.

### temperature는 확률을 뾰족하게 또는 평평하게 만듭니다

temperature T는 softmax 전에 logit을 T로 나누는 값입니다. T가 1보다 작으면 점수 차이가 커져 1위 토큰에 확률이 몰리고(뾰족한 분포), T가 1보다 크면 차이가 줄어 하위 토큰의 확률이 커집니다(평평한 분포). T가 0에 가까워지면 greedy decoding과 같아집니다. T는 확률의 크기만 바꾸고, 순위는 바꾸지 않습니다.

### top-k와 top-p는 뽑을 후보를 자릅니다

top-k는 확률 상위 k개만 남깁니다. top-p(nucleus sampling)는 확률이 높은 순서로 더해 누적 확률이 p 이상이 되는 가장 작은 후보 묶음만 남깁니다. 분포가 뾰족하면 후보가 적게 남고, 평평하면 많이 남습니다. 남은 후보의 확률을 합이 1이 되게 다시 나눈 뒤 하나를 뽑습니다.

[인터랙티브: 다음 토큰 고르기](../../docs/sim/ai/sampling.html)

### 실무에서 보이는 곳

분류나 추출처럼 정답이 정해진 작업에는 낮은 T가, 아이디어를 여러 개 내는 작업에는 높은 T가 어울립니다.

T가 0이어도 결과가 매번 같다는 보장은 없습니다. 서버는 여러 요청을 묶어 한 번에 계산하는데, 이 묶음을 배치(batch)라고 합니다. 서버 부하에 따라 배치 크기가 바뀌면 계산 순서가 달라져 수치 결과가 아주 조금 달라질 수 있습니다. 토큰 하나가 달라지면 그 뒤 문장 전체가 달라질 수 있습니다. 그래서 같은 요청을 다시 보내도 답이 다를 수 있다고 가정하고, 품질 평가는 여러 번 실행한 결과로 봅니다.

제공사에 따라 최신 모델이나 API 버전은 sampling 설정값을 받지 않거나 기본값만 허용하고, 다른 값을 보내면 오류를 냅니다(2026-12 확인). 이때는 프롬프트로 출력을 조절합니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2, numpy 2.5.5

예시 질문의 답을 쓰는 중이라고 가정하고, 후보 토큰 5개의 logit을 직접 정했습니다. `softmax(z, t)`는 logit을 T로 나눈 뒤 확률로 바꿉니다. 가장 큰 값을 먼저 빼면 지수 계산이 넘치지 않고, 결과 확률은 같습니다. `top_p(probs, p)`는 확률 `probs`를 높은 순서로 정렬해(`argsort`) 누적합(`cumsum`)을 구합니다. `searchsorted`는 정렬된 누적합에서 누적 확률이 처음으로 `p` 이상이 되는 위치를 찾고, 그 위치까지의 후보를 남깁니다.

```python
import numpy as np

tokens = ["DB", "네트워크", "배포",
          "디스크", "고양이"]
logits = np.array(
    [2.0, 1.5, 0.5, 0.0, -1.5])

def softmax(z, t):
    e = np.exp((z - z.max()) / t)
    return e / e.sum()

def top_p(probs, p):
    order = np.argsort(-probs)
    cum = np.cumsum(probs[order])
    k = np.searchsorted(cum, p) + 1
    keep = order[:k]
    return [tokens[i] for i in keep]

for t in [0.2, 1.0, 2.0]:
    probs = softmax(logits, t)
    print(f"T={t}", probs.round(3))
    print("  ", top_p(probs, 0.9))
```

```text
T=0.2 [0.924 0.076 0.001 0.    0.   ]
   ['DB']
T=1.0 [0.501 0.304 0.112 0.068 0.015]
   ['DB', '네트워크', '배포']
T=2.0 [0.358 0.279 0.169 0.132 0.062]
   ['DB', '네트워크', '배포', '디스크']
```

확률은 `tokens` 순서대로 나옵니다. 어느 T에서도 순위는 `DB`, `네트워크`, `배포` 순서로 같고, T가 커질수록 하위 토큰의 확률이 커집니다. 같은 top-p 0.9라도 T가 0.2면 `DB` 하나만, T가 2.0이면 네 개가 남습니다. 이 확률은 모델이 정한 것이므로, `DB`가 뽑혀도 실제 원인이 DB라는 뜻은 아닙니다.

## 다음 이야기

고른 토큰은 입력 끝에 붙고, 모델은 늘어난 입력 전체로 다음 토큰을 다시 계산합니다. 대화가 이어지면 지난 질문과 답도 입력에 들어갑니다. 입력은 얼마나 길어질 수 있을까요? [context window](context-window.md)에서 이어집니다.

## 관련 주제

- [pass@k와 pass^k](../05-evals/pass-k.md)

## 출처

- [The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751) (Holtzman et al., 2020)
- [Glossary: Temperature](https://platform.claude.com/docs/en/about-claude/glossary) (Claude API 문서)
- [Defeating Nondeterminism in LLM Inference](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/) (Thinking Machines, 2025)
- [Model deprecations: API parameter deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations) (Claude API 문서)
