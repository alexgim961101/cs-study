# 사전 학습과 사후 학습

> LLM은 대량의 텍스트로 다음 토큰 예측을 배우는 사전 학습과, 지시를 따르고 사람이 선호하는 답을 내도록 다듬는 사후 학습을 거쳐 만듭니다.

## 핵심

### 사전 학습(pre-training)

- 레이블이 없는 대량의 텍스트에서 앞 문맥으로 다음 토큰을 예측하도록 학습합니다.
- 결과물인 base model은 입력을 문서의 앞부분으로 보고 그럴듯하게 이어 씁니다. 질문에 답하거나 지시를 따르는 데는 서툽니다.
- 학습 데이터에는 수집 기준일이 있어, 그 뒤의 사실은 모릅니다. 모델 문서는 지식이 가장 믿을 만한 기준일을 학습 데이터 기준일과 따로 적기도 합니다.

### 사후 학습(post-training)

- SFT(supervised fine-tuning)는 사람이 쓴 지시와 모범 답변 쌍으로, 지시를 따르는 형식을 가르칩니다.
- 선호 학습은 한 지시에 대한 여러 답 중 사람이 더 낫다고 고른 데이터로 학습합니다.
- RLHF는 선호 데이터로 보상 모델을 만든 뒤 강화 학습으로 모델을 조정합니다. DPO는 보상 모델과 강화 학습 없이 선호 데이터로 직접 학습합니다.
- 사후 학습을 거친 작은 모델의 답이 약 100배 큰 사전 학습 모델의 답보다 사람 평가에서 더 선호된 결과가 있습니다. 모델 크기만큼 학습 목표가 행동을 좌우합니다.

### 실무에서 보이는 곳

- API로 쓰는 대화형 모델은 사후 학습까지 거친 모델입니다.
- fine-tuning은 이미 학습한 모델을 내 데이터로 더 학습하는 일입니다. SFT나 선호 학습 같은 사후 학습 방법을 씁니다.
- 사람의 선호를 따르도록 학습하면, 사실보다 사용자 의견에 맞춰 답하는 경향(sycophancy)이 생길 수 있습니다.

## 관련 주제

- [환각이 생기는 이유](hallucination.md)
- [프롬프트, RAG, fine-tuning 선택 기준](../08-adaptation-serving/prompt-rag-finetune.md)
- [데이터셋 구축](../08-adaptation-serving/dataset.md)

## 출처

- [Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) (Ouyang et al., 2022)
- [Direct Preference Optimization: Your Language Model is Secretly a Reward Model](https://arxiv.org/abs/2305.18290) (Rafailov et al., 2023)
- [Towards Understanding Sycophancy in Language Models](https://arxiv.org/abs/2310.13548) (Sharma et al., 2023)
- [Glossary: Pretraining, RLHF, Fine-tuning](https://platform.claude.com/docs/en/about-claude/glossary) (Claude API 문서)
- [Models overview](https://platform.claude.com/docs/en/models/overview) (Claude API 문서, knowledge cutoff 항목)
