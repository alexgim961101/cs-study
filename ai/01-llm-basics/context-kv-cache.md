# context window와 KV cache

> context window는 모델이 한 요청에서 다룰 수 있는 토큰의 최대 개수이고, KV cache는 이미 처리한 토큰의 Key와 Value를 저장해 다시 계산하지 않게 하는 메모리입니다.

## 핵심

### context window

- 시스템 프롬프트, 대화 기록, 도구 정의와 결과, 모델의 출력까지 모두 한도에 들어갑니다.
- API는 보통 상태를 두지 않습니다. 매 요청에 이전 대화를 다시 보내므로 턴이 쌓일수록 입력 토큰과 비용이 늘어납니다.
- API는 입력만으로 한도를 넘는 요청을 오류로 거절합니다.
- 한도 안이어도 길수록 좋지 않습니다. 토큰이 늘면 정보를 찾아 쓰는 정확도가 떨어지고, 긴 입력의 중간에 있는 정보는 덜 활용되는 경향이 있습니다.

### KV cache와 두 단계

![프롬프트를 prefill로 한 번에 처리한 뒤 decode에서 토큰을 하나씩 만드는 흐름](images/context-kv-cache.svg)

- 새 토큰은 앞 토큰 전체의 Key와 Value를 참고합니다. 이를 저장해 두면 다시 계산하지 않아도 됩니다.
- prefill은 프롬프트 전체를 병렬로 처리하고 KV cache를 채웁니다. 입력이 길수록 첫 토큰이 늦게 나옵니다.
- decode는 토큰을 하나씩 만들며 매번 KV cache를 읽고 새 항목을 붙입니다. GPU 연산보다 메모리 대역폭이 병목이 되기 쉽습니다.

### 운영에서 보이는 곳

- KV cache 크기는 `2(K, V) x 층 수 x KV 헤드 수 x 헤드 차원 x 원소 바이트 x 토큰 수 x 동시 요청 수`입니다.
- 긴 요청이 몰리면 GPU 메모리가 먼저 차서 동시에 처리할 요청 수가 줄어듭니다.
- Query 헤드 여러 개가 KV 헤드를 나눠 쓰는 구조(GQA, MQA)는 KV cache를 줄입니다.

## 직접 확인하기

실행 환경: macOS, Python 3.12. PagedAttention 논문의 13B 모델 예시로 계산합니다. 층 40개, hidden 5120(KV 헤드 수 x 헤드 차원), FP16입니다.

```python
layers, hidden, fp16 = 40, 5120, 2
per_token = 2 * layers * hidden * fp16   # 2는 K와 V
print(per_token / 1024, "KiB/token")
for seq in [4_096, 32_768]:
    print(seq, per_token * seq / 2**30, "GiB")
```

```text
800.0 KiB/token
4096 3.125 GiB
32768 25.0 GiB
```

- 이 구조에서 32K 토큰 요청 하나는 KV cache로만 25GiB를 씁니다.

## 관련 주제

- [트랜스포머와 어텐션 개요](transformer.md)
- [컨텍스트 관리와 compaction](../02-prompt-context/context-budget.md)
- [prompt caching](../02-prompt-context/prompt-caching.md)
- [배칭과 추론 처리량](../08-adaptation-serving/batching.md)

## 출처

- [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) (Claude API 문서)
- [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) (Kwon et al., 2023)
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) (Liu et al., 2023)
- [GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245) (Ainslie et al., 2023)
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (Anthropic, 2025)
