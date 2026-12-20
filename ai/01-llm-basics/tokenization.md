# 토큰과 토크나이저

[LLM이 답을 만드는 과정](llm-overview.md)에서 LLM은 글을 토큰 단위로 다룬다고 했습니다. LLM은 글자를 그대로 읽지 못하고, 토큰마다 붙은 번호만 입력으로 받습니다. 그렇다면 `서버 타임아웃 원인이 뭘까요?`는 어떤 토큰으로 나뉘고, 어떤 번호가 될까요?

> 토크나이저(tokenizer)는 글을 토큰으로 나눠 토큰마다 정해진 번호(토큰 ID)로 바꾸고, 모델이 낸 번호를 다시 글로 바꾸는 프로그램입니다.

## 핵심

### 예시 질문은 번호 13개가 되어 모델에 들어갑니다

한 토크나이저로 예시 질문을 나누면 토큰 13개가 나옵니다. `서`, `버`처럼 글자 하나가 토큰인 곳도 있고, `까요`처럼 두 글자가 토큰 하나인 곳도 있습니다. 토큰마다 `4865`, `24963` 같은 번호가 붙고, 모델은 이 번호 13개만 받습니다. 토크나이저가 아는 토큰 전체의 목록을 어휘(vocabulary)라고 하고, 토큰 ID는 어휘 안의 순번입니다.

### 단어나 글자 대신 토큰으로 나누는 이유

글을 단어 단위로 나누면 어휘가 끝없이 늘고, 처음 보는 단어(새 서비스 이름 등)를 표현하지 못합니다. 글자 단위로 나누면 어떤 글이든 표현할 수 있지만 입력이 길어져 계산량이 커집니다. 그래서 LLM은 하위 단어(subword) 토큰을 씁니다. 자주 나오는 말은 토큰 하나로, 드문 말은 여러 조각으로 나눠 두 방법을 절충합니다.

### 토크나이저는 모델마다 다릅니다

어휘와 나누는 규칙은 모델마다 정해집니다. 같은 제공사의 모델이라도 버전이 바뀌면 같은 글의 토큰 수가 달라질 수 있습니다. 또 같은 뜻이라도 언어마다 토큰 수가 다르고, 학습용 글 묶음(말뭉치)에 적게 나온 언어는 더 잘게 나뉘기 쉽습니다.

### 실무에서 보이는 곳

요금, 한 번에 넣을 수 있는 길이([context window](context-window.md)), 최대 출력 길이는 모두 토큰으로 셉니다. 분당 처리량 제한(rate limit)도 흔히 토큰 수로 겁니다. 그래서 글자 수로 토큰 수를 어림하면 한도 초과와 비용 예측 오류가 생깁니다. 쓰려는 모델의 토크나이저나 제공사의 토큰 계산 기능으로 셉니다. 모델을 바꾸면 토큰 수도 다시 셉니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2, tiktoken 0.14.0

tiktoken은 공개 토크나이저 라이브러리입니다. `get_encoding()`으로 토크나이저 하나를 고르고, `encode()`는 글을 토큰 ID 목록으로, `decode()`는 토큰 ID 목록을 글로 바꿉니다. `o200k_base`(어휘 약 20만 개)와 `cl100k_base`(어휘 약 10만 개)는 어휘 크기가 다른 두 토크나이저의 이름입니다. `show()`는 토큰마다 글로 바꿔 `|`로 이어 출력합니다. 처음 실행할 때 어휘 파일을 내려받습니다.

```python
import tiktoken

enc = tiktoken.get_encoding(
    "o200k_base")
ko = "서버 타임아웃 원인이 뭘까요?"
en = "What causes a server timeout?"

def show(ids):
    tk = [enc.decode([i]) for i in ids]
    print("|".join(tk))

print(enc.encode(ko)[:5])
for t in [ko, en]:
    ids = enc.encode(t)
    print(len(t), len(ids))
    show(ids)

old = tiktoken.get_encoding(
    "cl100k_base")
print(len(old.encode(ko)), "토큰")
```

```text
[4865, 24963, 57380, 20043, 7653]
16 13
서|버| 타|임|아|웃| 원|인이| �|�|�|까요|?
29 6
What| causes| a| server| timeout|?
19 토큰
```

첫 줄은 예시 질문의 처음 토큰 ID 5개입니다. `|`는 토큰 경계이고, 숫자 두 개는 글자 수와 토큰 수입니다. 한국어 질문은 16글자에 13토큰, 같은 뜻의 영어 질문은 29글자에 6토큰입니다. 어휘가 더 작은 `cl100k_base`로는 같은 한국어 질문이 19토큰입니다. 같은 글도 토크나이저에 따라 토큰 수가 다릅니다.

## 다음 이야기

출력에서 ` 뭘`은 `�` 세 개로 나뉘었습니다. 토크나이저의 어휘는 어떻게 만들고, 어휘에 없는 글자는 왜 이렇게 나뉠까요? [BPE와 바이트 단위 토큰](bpe.md)에서 이어집니다.

## 관련 주제

- [지연(TTFT)과 비용 모델](../07-llmops/latency-cost.md)

## 출처

- [Language Model Tokenizers Introduce Unfairness Between Languages](https://arxiv.org/abs/2305.15425) (Petrov et al., 2023)
- [tiktoken README](https://github.com/openai/tiktoken)
- [Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) (Claude API 문서)
