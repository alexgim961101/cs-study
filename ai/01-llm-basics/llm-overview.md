# LLM이 답을 만드는 과정

채팅 화면에 `서버 타임아웃 원인이 뭘까요?`라고 보내면, 잠시 뒤 답이 몇 글자씩 나타납니다. 그 사이에 무슨 일이 일어날까요? 그리고 그럴듯해 보이는 답이 왜 가끔 틀릴까요? 이 장은 이 질문을 열한 노트로 나눠 따라갑니다.

![01장 이야기 지도](images/chapter-map.svg)

> LLM(large language model, 대규모 언어 모델)은 아주 많은 글을 학습해서, 앞에 나온 글 다음에 올 글 조각을 예측하는 프로그램입니다. 답 전체를 한 번에 만들지 않고, 조각을 하나씩 골라 이어 붙여 답을 만듭니다.

## 핵심

### LLM은 다음 조각을 하나씩 이어 씁니다

LLM에 보내는 입력 글을 프롬프트(prompt)라고 합니다. 답이 몇 글자씩 나타나는 것은 화면 효과가 아닙니다. LLM은 프롬프트 뒤에 올 조각 하나를 고르고, 고른 조각을 입력 끝에 붙인 뒤, 다시 그다음 조각을 고릅니다. 서버는 조각을 하나 만들 때마다 화면으로 보낼 수 있습니다. 이 조각을 토큰(token)이라고 합니다. 토큰은 단어, 단어의 일부, 문장 부호 같은 글 조각입니다.

다음 토큰을 고를 때 LLM은 서버 로그나 자료를 찾아보지 않습니다. 학습한 글에서 비슷한 문맥 다음에 어떤 토큰이 자주 왔는지를 바탕으로 후보마다 확률을 매기고, 그중 하나를 고릅니다. 그래서 답은 그럴듯하지만, 사실이라는 보장은 없습니다.

### 질문이 답이 되기까지 거치는 단계

LLM 안에서 질문은 아래 그림의 단계를 거칩니다. 토큰 하나를 고르면 입력 끝에 붙이고 같은 단계를 다시 거칩니다. 대표적으로 끝을 뜻하는 토큰을 고르거나 정해 둔 출력 길이에 닿으면 반복을 멈춥니다. 이 장의 노트는 그림의 위에서 아래 순서로 단계를 하나씩 다루고, 마지막에 확률이 어디서 왔는지와 답이 왜 틀리는지를 다룹니다.

![질문이 토큰 번호, 벡터, 트랜스포머 층을 거쳐 다음 토큰 하나가 되고, 그 토큰을 끝에 붙여 반복하는 흐름](images/llm-pipeline.svg)

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2

아래 코드는 LLM이 아니라, 같은 방식으로 글을 이어 쓰는 아주 작은 예제입니다. 학습 글 세 문장에서 단어마다 바로 다음에 온 단어를 세고(`nxt`), 그 횟수를 확률 대신 씁니다. `Counter`는 항목별 개수를 세는 사전이고, `most_common(1)`은 가장 많이 센 항목 하나를 돌려줍니다. 횟수가 같으면 먼저 센 항목을 돌려줍니다.

```python
from collections import Counter
from collections import defaultdict

docs = [
    "원인은 네트워크 지연 입니다",
    "원인은 DB 락 입니다",
    "원인은 네트워크 장애 입니다",
]
# 단어마다 바로 다음에 온 단어를 셉니다
nxt = defaultdict(Counter)
for d in docs:
    w = d.split()
    for a, b in zip(w, w[1:]):
        nxt[a][b] += 1

print(nxt["원인은"])
out = ["원인은"]
while out[-1] != "입니다":
    counts = nxt[out[-1]]
    word = counts.most_common(1)[0][0]
    out.append(word)
print(" ".join(out))
```

```text
Counter({'네트워크': 2, 'DB': 1})
원인은 네트워크 지연 입니다
```

학습 글에서 `원인은` 다음에 `네트워크`가 두 번, `DB`가 한 번 왔으므로, 이 예제가 매기는 확률은 각각 2/3과 1/3입니다. 예제는 가장 흔한 단어를 고르고 붙이기를 `입니다`가 나올 때까지 반복해 문장 하나를 만들었습니다. 이 문장은 학습 글의 패턴만 따른 것이고, 실제 서버의 원인이 네트워크인지는 확인하지 않았습니다. 실제 LLM은 단어 대신 토큰을, 횟수 대신 신경망이 계산한 확률을 쓰지만, 고르고 붙이고 반복하는 흐름은 같습니다.

## 다음 이야기

LLM은 글자를 그대로 읽지 못하고, 토큰마다 붙은 번호만 입력으로 받습니다. `서버 타임아웃 원인이 뭘까요?`는 어떤 토큰으로 나뉘고 어떤 번호가 될까요? [토큰과 토크나이저](tokenization.md)에서 이어집니다.

## 출처

- [Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) 2절 Approach (Radford et al., 2019)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) 3절 Model Architecture (Vaswani et al., 2017)
- [Streaming Messages](https://platform.claude.com/docs/en/build-with-claude/streaming) (Claude API 문서)
- [Handling stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons) (Claude API 문서)
