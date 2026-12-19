# 트랜스포머와 어텐션 개요

> 트랜스포머는 각 토큰이 다른 토큰을 얼마나 참고할지 어텐션으로 계산해 토큰 표현을 고쳐 나가는 신경망 구조입니다.

## 핵심

### 어텐션의 동작

- 토큰 벡터마다 가중치 행렬을 곱해 Query, Key, Value 세 벡터를 만듭니다.
- 내 Query와 각 토큰의 Key를 내적해 점수를 내고, softmax로 합이 1인 가중치로 바꿉니다.
- 이 가중치로 Value를 가중 평균해 새 표현을 만듭니다. 식은 `softmax(QKᵀ/√d_k)V`입니다.
- 헤드 여러 개(multi-head)가 서로 다른 관계를 나눠 봅니다. 이런 층을 여러 겹 쌓습니다.

### 텍스트를 생성하는 방식

- 어텐션 자체는 순서를 모르므로 위치 정보를 따로 넣습니다.
- 생성용 모델은 causal mask로 각 토큰이 자신과 앞쪽 토큰만 보게 합니다. 덕분에 학습할 때 모든 위치의 다음 토큰 예측을 한 번에 계산합니다.
- 마지막 층의 출력을 어휘 전체의 점수(logit)로 바꾸고 다음 토큰 하나를 고릅니다. 고른 토큰을 입력 끝에 붙여 이 과정을 반복합니다(autoregressive).

### 운영 관점

- 모든 토큰 쌍의 점수를 구하므로 층마다 계산량이 시퀀스 길이의 제곱에 비례합니다(`O(n²·d)`). 입력이 2배면 어텐션 점수 계산은 4배입니다.
- 입력 토큰은 한꺼번에 병렬로 계산할 수 있어, 순서대로 처리하는 RNN보다 학습과 프롬프트 처리가 빠릅니다.
- 출력 토큰은 하나씩 차례로 만들어야 합니다. 그래서 응답 시간은 출력 길이에 크게 좌우됩니다.

## 직접 확인하기

실행 환경: macOS, Python 3.12, numpy 2.5.5

```python
import numpy as np

rng = np.random.default_rng(0)
n, d = 4, 8                           # 토큰 4개, 차원 8
Q, K, V = (rng.normal(size=(n, d)) for _ in range(3))

s = Q @ K.T / np.sqrt(d)              # 모든 토큰 쌍의 점수, n x n
s[np.triu_indices(n, k=1)] = -np.inf  # 뒤쪽 토큰 가리기
w = np.exp(s - s.max(axis=1, keepdims=True))
w /= w.sum(axis=1, keepdims=True)     # 행마다 합이 1
print(w.round(2))
print((w @ V).shape)
```

```text
[[1.   0.   0.   0.  ]
 [0.83 0.17 0.   0.  ]
 [0.34 0.41 0.25 0.  ]
 [0.1  0.03 0.68 0.18]]
(4, 8)
```

- i번째 행은 i번째 토큰이 앞쪽 토큰에 준 가중치입니다. 대각선 위는 causal mask 때문에 0입니다.
- 점수 행렬이 n x n이므로 토큰 수가 늘면 점수 계산량은 제곱으로 늘어납니다.

## 관련 주제

- [임베딩](embedding.md)
- [샘플링(temperature, top-p)](sampling.md)
- [context window와 KV cache](context-kv-cache.md)

## 출처

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) (Vaswani et al., 2017)
- [Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) (Radford et al., 2019)
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (Anthropic, 2025)
