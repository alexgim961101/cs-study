# KV cache와 prefill, decode

앞 노트에서 모델은 토큰 하나를 만들 때마다 늘어난 입력 전체를 다시 봐야 한다고 했습니다. 예시 질문 13토큰 뒤에 답을 100토큰 쓴다면, 마지막 토큰을 만들 때는 앞 112토큰을 봐야 합니다. 그런데 앞 토큰들의 계산 결과는 토큰이 하나 늘어도 바뀌지 않습니다.

> KV cache는 이미 처리한 토큰의 Key와 Value를 GPU 메모리에 저장해 두고, 다음 토큰을 만들 때 다시 계산하지 않고 꺼내 쓰는 공간입니다.

## 핵심

### 새 토큰은 앞 토큰 전체의 Key와 Value를 참고합니다

[어텐션](attention.md)에서 어텐션은 이 토큰의 Query를 앞 토큰들의 Key와 비교하고, 그 가중치로 Value를 섞는다고 했습니다. causal mask 때문에 앞 토큰은 뒤 토큰을 보지 않으므로, 앞 토큰의 Key와 Value는 뒤에 토큰이 붙어도 그대로입니다. 그래서 한 번 계산한 Key와 Value를 층마다 저장해 두면, 새 토큰은 자기 몫만 계산하면 됩니다.

### 생성은 prefill과 decode 두 단계로 나뉩니다

![prefill로 프롬프트 전체를 한꺼번에 계산하고, decode로 토큰을 하나씩 만들며, 두 단계 모두 KV cache를 쓰는 흐름](images/prefill-decode.svg)

prefill은 프롬프트 전체를 한꺼번에 병렬로 계산해 KV cache를 채우고 첫 토큰을 만드는 단계입니다. 입력이 길수록 첫 토큰이 늦게 나옵니다. 요청을 보낸 뒤 첫 토큰이 나오기까지의 시간을 TTFT(time to first token)라고 합니다.

decode는 토큰을 하나씩 만드는 단계입니다. 토큰마다 KV cache 전체를 읽고, 새 토큰의 Key와 Value를 덧붙입니다. 계산량은 적지만 매번 큰 KV cache와 모델 파라미터를 메모리에서 읽어야 해서, GPU의 연산 속도보다 메모리 대역폭(1초에 메모리에서 읽을 수 있는 데이터 양)이 속도를 정하기 쉽습니다.

[인터랙티브: KV cache로 다시 계산 줄이기](../../docs/sim/ai/kv-cache.html)

### 실무에서 보이는 곳

KV cache 크기는 2(K와 V) x 층 수 x KV 헤드 수 x 헤드 차원 x 숫자 하나의 바이트 수 x 토큰 수 x 동시 요청 수입니다. KV 헤드 수는 Key와 Value를 만드는 헤드의 개수이고, 헤드 차원은 헤드 하나가 쓰는 벡터의 차원입니다. 토큰 수와 동시 요청 수에 비례하므로, 긴 요청이 몰리면 GPU 메모리가 먼저 차서 동시에 처리할 수 있는 요청 수가 줄어듭니다. LLM을 GPU에서 실행해 요청을 처리하는 서버 프로그램(서빙 엔진)은 이 메모리를 잘게 나눠 관리해 낭비를 줄입니다. 모델 구조에서는 Query 헤드 여러 개가 KV 헤드 하나를 나눠 쓰게 해(GQA, MQA) KV 헤드 수를 줄입니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2

앞 부분은 프롬프트 4토큰 뒤에 새 토큰 3개를 만들 때, Key와 Value를 새로 계산하는 토큰 수를 셉니다. 뒷부분은 PagedAttention 논문(KV cache 메모리를 작은 블록으로 나눠 관리하는 방법을 제안한 논문)이 예로 든 OPT-13B 모델로 KV cache 크기를 계산합니다. 13B는 파라미터가 130억 개라는 뜻이고, 이 모델은 층 40개, hidden 5120, 최대 2,048토큰입니다. hidden은 KV 헤드 수 x 헤드 차원이고, FP16은 숫자 하나를 2바이트로 저장하는 형식입니다. KiB는 1,024바이트, GiB는 1,024KiB의 1,024배입니다.

```python
# 프롬프트 4토큰, 새 토큰 3개를 만들 때
# K, V를 계산하는 토큰 수
n, new = 4, 3
cache = [n] + [1] * (new - 1)
no_cache = [n + i for i in range(new)]
print(cache, sum(cache))
print(no_cache, sum(no_cache))

# OPT-13B: 층 40, hidden 5120, FP16
layers, hidden, fp16 = 40, 5120, 2
# 2는 K와 V
per_token = 2 * layers * hidden * fp16
print(per_token / 1024, "KiB/token")
for seq in [2_048, 32_768]:
    gib = per_token * seq / 2**30
    print(seq, gib, "GiB")
```

```text
[4, 1, 1] 6
[4, 5, 6] 15
800.0 KiB/token
2048 1.5625 GiB
32768 25.0 GiB
```

KV cache를 쓰면 첫 단계(prefill)에서 4토큰을 계산한 뒤로는 새 토큰 하나씩만 계산해 모두 6번입니다. 쓰지 않으면 매번 처음부터 계산해 15번입니다. 생성할 토큰이 많을수록 차이가 커집니다. 이 모델은 토큰 하나에 KV cache 800KiB를 쓰고, 최대 길이인 2,048토큰 요청 하나에 약 1.56GiB(논문의 1.6GB)를 씁니다. 같은 구조로 32,768토큰을 다룬다면 요청 하나에 25GiB가 필요합니다.

## 다음 이야기

지금까지 질문이 토큰이 되고, 확률을 거쳐 답이 되는 과정을 따라왔습니다. 그런데 `서버 타임아웃 원인` 다음에 `네트워크`가 올 확률이 높다는 판단은 어디서 왔을까요? [사전 학습과 사후 학습](training-stages.md)에서 이어집니다.

## 관련 주제

- [prompt caching](../02-prompt-context/prompt-caching.md)
- [배칭과 추론 처리량](../08-adaptation-serving/batching.md)

## 출처

- [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) (Kwon et al., 2023)
- [GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245) (Ainslie et al., 2023)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) 3.2절 Attention (Vaswani et al., 2017)
