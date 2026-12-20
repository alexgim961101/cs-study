# context window

앞 노트에서 고른 토큰은 입력 끝에 붙고, 모델은 늘어난 입력 전체로 다음 토큰을 계산한다고 했습니다. 예시 질문에 답을 받은 뒤 "로그를 보면 어떻게 확인하나요?"라고 이어 물으면, 모델은 앞의 질문과 답도 함께 봐야 합니다. 그런데 모델이 한 번에 볼 수 있는 토큰 수에는 한도가 있습니다.

> context window는 모델이 요청 하나에서 다룰 수 있는 토큰의 최대 개수입니다. 입력과 출력을 모두 이 한도 안에서 셉니다.

## 핵심

### 한도에는 화면에 보이지 않는 입력도 들어갑니다

채팅 화면에는 질문과 답만 보이지만, 실제 요청에는 더 많은 것이 들어갑니다. 아래 항목이 모두 같은 한도를 나눠 씁니다.

| 항목 | 뜻 |
|---|---|
| 시스템 프롬프트 | 개발자가 대화 앞에 넣는 지시 |
| 대화 기록 | 지난 질문과 답 전체 |
| 도구 정의와 결과 | 모델이 부를 수 있는 기능의 설명과 그 실행 결과 |
| 출력 | 모델이 이번에 만드는 답 |

### 상태 없는 API는 지난 대화를 보관하지 않습니다

예를 들어 Claude의 Messages API는 기본적으로 상태를 두지 않습니다(stateless). 서버가 지난 요청의 대화를 보관하지 않는다는 뜻입니다. 이런 API에서는 두 번째 질문을 보낼 때 클라이언트가 첫 질문과 첫 답을 함께 다시 보냅니다. 대화가 길어질수록 요청마다 입력 토큰이 늘고, 입력 토큰에 매기는 비용도 함께 늘어납니다. 입력만으로 한도를 넘는 요청은 API가 오류로 거절합니다.

### 한도 안이어도 길수록 좋지는 않습니다

한도를 넘지 않아도 입력이 길면 문제가 생깁니다. 토큰이 늘수록 모델이 필요한 정보를 찾아 쓰는 정확도가 떨어집니다. 특히 긴 입력의 중간에 놓인 정보는 앞이나 끝에 놓인 정보보다 덜 쓰이는 경향이 있습니다(lost in the middle). 그래서 한도가 넉넉해도, 질문에 필요한 정보만 골라 넣고 중요한 정보는 앞이나 끝에 둡니다.

### 실무에서 보이는 곳

긴 대화를 다루는 서비스는 오래된 대화를 요약하거나 잘라 내서 입력을 줄입니다. 장애 로그 전체를 한 번에 넣기보다 관련 부분만 골라 넣는 것도 같은 이유입니다. 요청마다 같은 앞부분(시스템 프롬프트 등)을 다시 보내므로, 제공사가 그 앞부분의 계산 결과를 재사용하는 기능(prompt caching)도 씁니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2

질문마다 300토큰, 답마다 500토큰이라고 가정하고 대화 다섯 번을 계산합니다. `sent`는 요청 하나에 보내는 입력 토큰 수이고, `billed`는 지금까지 요청들의 입력 토큰을 모두 더한 값입니다.

```python
history = 0
billed = 0
for turn in range(1, 6):
    # 지난 대화 전체 + 새 질문 300토큰
    sent = history + 300
    billed += sent
    print(turn, sent, billed)
    # 답변 500토큰도 다음 요청에 붙음
    history = sent + 500
```

```text
1 300 300
2 1100 1400
3 1900 3300
4 2700 6000
5 3500 9500
```

각 줄은 몇 번째 질문인지, 그 요청의 입력 토큰 수, 지금까지 입력 토큰 합계입니다. 새로 쓴 질문은 늘 300토큰인데 다섯 번째 요청의 입력은 3500토큰입니다. 입력 토큰 합계는 9500으로, 질문 다섯 개만 더한 1500의 6배가 넘습니다.

## 다음 이야기

모델은 토큰 하나를 만들 때마다 늘어난 입력 전체를 다시 봐야 합니다. 앞 토큰들의 계산 결과를 매번 처음부터 다시 구한다면 낭비가 큽니다. 이 계산을 어떻게 줄일까요? [KV cache와 prefill, decode](kv-cache.md)에서 이어집니다.

## 관련 주제

- [컨텍스트 관리와 compaction](../02-prompt-context/context-budget.md)
- [prompt caching](../02-prompt-context/prompt-caching.md)

## 출처

- [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) (Claude API 문서)
- [Using the Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages) (Claude API 문서)
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) (Liu et al., 2023)
- [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) (Claude API 문서)
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (Anthropic, 2025)
