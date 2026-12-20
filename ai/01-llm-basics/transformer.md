# 트랜스포머 층과 다음 토큰 점수

앞 노트에서 어텐션으로 각 토큰 벡터에 앞 토큰들의 정보를 섞었습니다. 그런데 어텐션은 토큰끼리 정보를 섞는 단계일 뿐입니다. 섞은 정보를 토큰마다 다시 계산하는 단계와, 벡터를 다음 토큰의 점수로 바꾸는 단계가 더 필요합니다. 예시 질문의 벡터 13개에서 다음 토큰의 점수는 어떻게 나올까요?

> 트랜스포머(transformer)는 지금 대부분의 LLM이 쓰는 신경망 구조입니다. 어텐션과 피드포워드 신경망으로 된 층을 여러 겹 쌓아 토큰 벡터를 고쳐 나가고, 마지막 층의 벡터로 다음 토큰의 점수를 냅니다.

## 핵심

### 층 하나는 어텐션과 피드포워드 신경망으로 이루어집니다

층 하나에서는 먼저 어텐션이 토큰끼리 정보를 섞습니다. 어텐션은 헤드(head)라는 묶음 여러 개로 나뉘어 서로 다른 관계를 따로 봅니다(multi-head). 이어서 피드포워드 신경망(feed-forward network)이 각 토큰 벡터를 따로 계산합니다. 피드포워드 신경망은 벡터에 파라미터 행렬을 곱하고, 음수를 0으로 바꾸는 함수를 거친 뒤, 다시 행렬을 곱하는 계산입니다. 모든 토큰에 같은 파라미터를 쓰지만, 이 단계에서는 토큰끼리 정보를 주고받지 않습니다.

모델은 이런 층을 여러 겹 쌓습니다. 예를 들어 GPT-2는 크기에 따라 층을 12개에서 48개까지 쌓았습니다. 층을 지날수록 각 토큰 벡터에 문맥 정보가 더 쌓입니다.

### 마지막 층에서 다음 토큰의 점수가 나옵니다

마지막 층을 거친 벡터 가운데 마지막 토큰의 벡터에 출력 행렬을 곱하면, 어휘 전체 토큰마다 점수가 하나씩 나옵니다. 이 점수를 logit이라고 합니다. logit에서 다음 토큰 하나를 고르고, 고른 토큰을 입력 끝에 붙여 반복합니다. 앞에서 만든 출력을 다시 입력으로 쓰는 이 방식을 자기회귀(autoregressive) 생성이라고 합니다.

### 실무에서 보이는 곳

입력 토큰은 한꺼번에 병렬로 계산할 수 있습니다. 그래서 토큰을 하나씩 차례로 처리하던 이전 구조(RNN)보다 학습과 프롬프트 처리가 빠릅니다. 반면 출력 토큰은 앞 토큰이 나와야 만들 수 있어서 하나씩 차례로 만듭니다. 그래서 응답 시간은 출력 길이에 크게 좌우됩니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2, numpy 2.5.5

`ffn()`은 피드포워드 신경망이고, `np.maximum(0, ...)`이 음수를 0으로 바꿉니다. `W_out`은 출력 행렬입니다. 파라미터는 난수라서 값에는 뜻이 없고, 모양과 계산 방식만 봅니다. `np.allclose()`는 두 배열의 값이 거의 같은지 확인합니다.

```python
import numpy as np

rng = np.random.default_rng(0)
# 토큰 4개, 벡터 차원 8, 어휘 5개
n, d, V = 4, 8, 5
x = rng.normal(size=(n, d))
W1 = rng.normal(size=(d, 32))
W2 = rng.normal(size=(32, d))

def ffn(v):
    h = np.maximum(0, v @ W1)
    return h @ W2

out = ffn(x)
print(out.shape)
# 첫 토큰만 넣어도 결과가 같은지
print(np.allclose(ffn(x[:1]), out[:1]))

# 마지막 토큰 벡터 -> 어휘별 점수
W_out = rng.normal(size=(d, V))
logits = out[-1] @ W_out
print(logits.shape)
```

```text
(4, 8)
True
(5,)
```

`(4, 8)`은 토큰 4개가 각각 8차원 벡터를 받았다는 뜻입니다. 첫 토큰만 넣어 계산해도 첫 행이 같으므로(`True`), 피드포워드 신경망은 다른 토큰을 보지 않습니다. `(5,)`는 마지막 토큰 벡터 하나에서 어휘 5개마다 점수가 하나씩 나왔다는 뜻입니다. 실제 모델에서는 어휘 크기만큼, 예를 들어 약 20만 개가 나옵니다.

## 다음 이야기

마지막 층은 어휘 전체 토큰에 logit을 냅니다. 이 가운데 실제로 출력할 토큰 하나는 어떻게 고를까요? [샘플링(temperature, top-p)](sampling.md)에서 이어집니다.

## 출처

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) 3.1절 Encoder and Decoder Stacks, 3.3절 Position-wise Feed-Forward Networks (Vaswani et al., 2017)
- [Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) 2.3절 Model, 표 2 (Radford et al., 2019)
