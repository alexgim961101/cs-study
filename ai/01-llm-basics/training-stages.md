# 사전 학습과 사후 학습

앞 노트까지 예시 질문이 토큰이 되고, 확률을 거쳐 답이 되는 과정을 따라왔습니다. 그런데 `서버 타임아웃 원인` 다음에 `네트워크`가 올 확률이 높다는 판단은 어디서 왔을까요? 또 모델은 질문을 이어 쓰지 않고 왜 답을 할까요? 두 가지 모두 학습에서 정해집니다.

> LLM은 대량의 글로 다음 토큰 예측을 배우는 사전 학습(pre-training)과, 지시를 따르고 사람이 선호하는 답을 내도록 다듬는 사후 학습(post-training)을 거쳐 만듭니다.

## 핵심

### 사전 학습은 다음 토큰 맞히기를 반복합니다

사전 학습은 웹 문서, 책, 코드처럼 정답 표시(레이블)가 없는 대량의 글을 씁니다. 글의 앞부분을 넣고 모델이 다음 토큰의 확률을 내면, 실제로 다음에 온 토큰이 정답입니다. 정답 토큰의 확률이 낮을수록 큰 숫자가 되는 손실(loss)을 계산하고, 손실이 줄어드는 방향으로 파라미터를 조금씩 고칩니다. 장애 회고 글에서 `타임아웃 원인` 다음에 `네트워크`가 자주 나왔다면, 그 확률이 높아지도록 파라미터가 바뀝니다.

이렇게 만든 base model은 입력을 문서의 앞부분으로 보고 그럴듯하게 이어 씁니다. 예시 질문을 넣으면 답 대신 비슷한 질문 목록을 이어 쓸 수도 있습니다. 또 학습 데이터에는 수집 기준일이 있어서, 그 뒤의 사실은 모릅니다.

### 사후 학습은 답하는 방식을 가르칩니다

SFT(supervised fine-tuning, 지도 미세 조정)는 모범 답변으로 지시를 따르는 형식을 가르칩니다. RLHF(reinforcement learning from human feedback, 사람 피드백 기반 강화 학습)는 답에 점수를 매기도록 따로 학습한 보상 모델을 만들고, 강화 학습으로 점수가 높은 답을 더 자주 내도록 파라미터를 고칩니다. DPO(direct preference optimization, 직접 선호 최적화)는 이 두 단계 없이, 사람이 더 낫다고 고른 답(선호 데이터)으로 직접 학습합니다.

| 방법 | 하는 일 |
|---|---|
| SFT | 사람이 쓴 지시와 모범 답변 쌍으로 같은 다음 토큰 예측을 학습 |
| 선호 학습 | 한 지시의 여러 답 중 사람이 더 낫다고 고른 데이터로 학습 |
| RLHF | 선호 데이터로 보상 모델을 만든 뒤 강화 학습으로 조정 |
| DPO | 보상 모델과 강화 학습 없이 선호 데이터로 직접 학습 |

RLHF와 SFT를 거친 1.3B 파라미터 모델의 답이 약 100배 큰 175B 사전 학습 모델의 답보다 사람 평가에서 더 선호된 결과가 있습니다. 모델 크기만큼 학습 목표도 행동을 좌우합니다.

### 실무에서 보이는 곳

API로 쓰는 대화형 모델은 사후 학습까지 거친 모델입니다. fine-tuning은 이미 학습한 모델을 내 데이터로 더 학습하는 일이고, SFT나 선호 학습 같은 사후 학습 방법을 씁니다.

모델 문서는 학습 데이터 기준일(training data cutoff)과 지식을 가장 믿을 만한 기준일(reliable knowledge cutoff)을 따로 적기도 합니다. 두 날짜가 다르면, 그 사이 시기의 지식은 덜 믿을 만하다는 뜻입니다.

사람의 선호를 따르도록 학습하면, 사실보다 사용자 의견에 맞춰 답하는 경향(sycophancy)이 생길 수 있습니다. "DB 문제 맞죠?"처럼 답을 정해 두고 물으면 근거 없이 동의할 수 있습니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2, numpy 2.5.5

[샘플링(temperature, top-p)](sampling.md)의 logit 5개에서, 학습 글의 정답 다음 토큰이 `네트워크`라고 가정합니다. 손실은 정답 확률의 `-log`입니다. `grad`는 logit을 어느 쪽으로 바꾸면 손실이 커지는지를 나타내므로, logit에서 빼면 손실이 줄어듭니다. 실제 학습은 logit이 아니라 파라미터를 고치지만, 손실이 줄어드는 방향으로 고친다는 점은 같습니다.

```python
import numpy as np

tokens = ["DB", "네트워크", "배포",
          "디스크", "고양이"]
logits = np.array(
    [2.0, 1.5, 0.5, 0.0, -1.5])

def probs(z):
    e = np.exp(z - z.max())
    return e / e.sum()

# 학습 글에서 실제로 다음에 온 토큰
answer = tokens.index("네트워크")
for step in range(4):
    p = probs(logits)
    pa = p[answer]
    loss = -np.log(pa)
    print(step, f"{pa:.3f} {loss:.3f}")
    # 손실이 줄어드는 방향으로 logit 조정
    grad = p.copy()
    grad[answer] -= 1
    logits -= grad
```

```text
0 0.304 1.191
1 0.559 0.582
2 0.706 0.349
3 0.784 0.243
```

각 줄은 조정 횟수, 정답 `네트워크`의 확률, 손실입니다. 조정할 때마다 정답 확률이 0.304에서 0.784로 오르고 손실은 줄어듭니다. 학습은 글에 자주 나온 다음 토큰의 확률을 높일 뿐, 그 글이 사실인지는 확인하지 않습니다.

## 다음 이야기

예시 질문에 모델이 "네트워크 지연입니다"라고 답해도, 그것은 학습 글에서 흔했던 답일 뿐 이 서버의 원인을 확인한 결과가 아닙니다. 모델은 왜 틀린 답을 자신 있게 낼까요? [환각이 생기는 이유](hallucination.md)에서 이어집니다.

## 관련 주제

- [프롬프트, RAG, fine-tuning 선택 기준](../08-adaptation-serving/prompt-rag-finetune.md)
- [데이터셋 구축](../08-adaptation-serving/dataset.md)

## 출처

- [Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) (Ouyang et al., 2022)
- [Direct Preference Optimization: Your Language Model is Secretly a Reward Model](https://arxiv.org/abs/2305.18290) (Rafailov et al., 2023)
- [Towards Understanding Sycophancy in Language Models](https://arxiv.org/abs/2310.13548) (Sharma et al., 2023)
- [Glossary: Pretraining, RLHF, Fine-tuning](https://platform.claude.com/docs/en/about-claude/glossary) (Claude API 문서)
- [Models overview](https://platform.claude.com/docs/en/models/overview) (Claude API 문서, knowledge cutoff 항목)
