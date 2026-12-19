# 토큰과 토크나이저

> 토크나이저는 텍스트를 토큰으로 나눠 정수 ID의 나열로 바꾸고, 모델이 낸 ID를 다시 텍스트로 바꾸는 부품입니다.

## 핵심

### 왜 토큰으로 나누는가

- 단어 단위로 나누면 어휘가 끝없이 늘고 처음 보는 단어를 표현하지 못합니다.
- 글자나 바이트 단위로 나누면 시퀀스가 길어져 계산량이 커집니다.
- 하위 단어(subword) 토큰은 자주 나오는 말은 한 토큰으로, 드문 말은 여러 조각으로 나눠 절충합니다.

### BPE의 동작

- BPE(Byte Pair Encoding)는 글자나 바이트에서 시작합니다. 학습 말뭉치에서 가장 자주 붙어 나오는 쌍을 새 토큰으로 합치는 일을 정한 어휘 크기에 이를 때까지 반복합니다.
- 바이트 단위 BPE는 바이트 256개에서 시작하므로 어떤 문자열이든 나눌 수 있습니다. 처음 보는 이름은 조각으로 나뉩니다.
- 토크나이저는 모델마다 정해집니다. 같은 제공사라도 모델 버전이 바뀌면 같은 글의 토큰 수가 달라질 수 있습니다.

### 운영에서 보이는 곳

- 요금, context window, 최대 출력 길이를 토큰으로 셉니다. rate limit도 분당 토큰 수로 거는 경우가 많습니다.
- 같은 뜻이라도 언어에 따라 토큰 수가 다릅니다. 학습 말뭉치에 적게 나온 언어는 더 잘게 나뉘기 쉽습니다.
- 글자 수로 토큰 수를 어림하면 한도 초과와 비용 예측 오류가 생깁니다. 쓰려는 모델의 토크나이저나 토큰 계산 API로 셉니다.
- 모델은 토큰 ID를 입력으로 받으므로 토큰 안의 글자 구성을 직접 보지 못합니다. 글자 수 세기 같은 글자 단위 작업은 코드로 처리합니다.

## 직접 확인하기

실행 환경: macOS, Python 3.12, tiktoken 0.14.0. 처음 실행할 때 인코딩 파일을 내려받습니다.

```python
import tiktoken

enc = tiktoken.get_encoding("o200k_base")
for text in ["The server returned a timeout error.",
             "서버가 타임아웃 오류를 반환했습니다.",
             "1234567"]:
    ids = enc.encode(text)
    print(len(ids), "|".join(enc.decode([i]) for i in ids))

old = tiktoken.get_encoding("cl100k_base")
print(len(old.encode("서버가 타임아웃 오류를 반환했습니다.")))
```

```text
7 The| server| returned| a| timeout| error|.
12 서|버|가| 타|임|아|웃| 오류|를| 반환|했습니다|.
3 123|456|7
17
```

- 영어 36글자는 7토큰, 한국어 20글자는 12토큰입니다.
- 숫자는 세 자리씩 묶여 자릿수와 토큰 경계가 맞지 않습니다.
- 어휘가 더 작은 다른 토크나이저로 세면 같은 한국어 문장이 17토큰입니다.

## 관련 주제

- [임베딩](embedding.md)
- [context window와 KV cache](context-kv-cache.md)
- [지연(TTFT)과 비용 모델](../07-llmops/latency-cost.md)

## 출처

- [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909) (Sennrich et al., 2016)
- [Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) 2.2절 Input Representation (Radford et al., 2019)
- [Language Model Tokenizers Introduce Unfairness Between Languages](https://arxiv.org/abs/2305.15425) (Petrov et al., 2023)
- [tiktoken README](https://github.com/openai/tiktoken)
- [Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) (Claude API 문서)
