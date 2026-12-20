# BPE와 바이트 단위 토큰

앞 노트에서 예시 질문을 나누자 ` 뭘`이 `�` 세 개가 되었습니다. 다른 글자는 한두 글자씩 토큰이 되었는데, `뭘`만 글자로 보이지 않는 조각이 되었습니다. 토크나이저의 어휘는 어떻게 만들고, 어휘에 없는 글자는 어떻게 나뉠까요?

> BPE(Byte Pair Encoding)는 학습용 글에서 가장 자주 붙어 나오는 조각 쌍을 새 토큰 하나로 합치는 일을 반복해, 토크나이저의 어휘를 만드는 방법입니다.

## 핵심

### 자주 붙어 나오는 쌍을 합쳐 어휘를 만듭니다

BPE는 글자나 바이트를 처음 어휘로 두고 시작합니다. 학습용 글 묶음(말뭉치)에서 가장 자주 붙어 나오는 쌍을 찾아 새 토큰 하나로 합치고, 이 일을 정한 어휘 크기에 이를 때까지 반복합니다. 그래서 말뭉치에 자주 나온 `까요`, `timeout` 같은 조각은 토큰 하나가 되고, 드문 조각은 작은 토큰 여러 개로 남습니다. 어휘는 학습이 끝나면 고정되고, 실행 중에 늘지 않습니다.

### 바이트에서 시작하면 어떤 글이든 나눌 수 있습니다

바이트(byte)는 컴퓨터가 글을 저장하는 단위이고, 값은 0부터 255까지 256가지 중 하나입니다. 한글 한 글자는 UTF-8 방식으로 저장하면 3바이트입니다. 바이트 단위 BPE는 바이트 256개를 처음 어휘로 두므로, 처음 보는 이름이나 드문 글자도 바이트 조각으로 나눠 표현할 수 있습니다. 예시 질문의 ` 뭘`은 어휘에 없어서 바이트 단위 토큰 3개로 나뉘었고, 이런 토큰 하나만 글로 바꾸면 완성된 글자가 아니라서 `�`로 보입니다.

### 실무에서 보이는 곳

모델은 토큰 번호만 받으므로 토큰 안의 글자 구성을 직접 보지 못합니다. 숫자도 몇 자리씩 묶여 토큰이 되어서, 토큰 경계와 자릿수가 맞지 않습니다. 그래서 글자 수 세기, 철자 바꾸기, 자릿수 계산처럼 글자 단위로 다뤄야 하는 일은 코드로 처리합니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2, tiktoken 0.14.0

`"뭘".encode("utf-8")`은 글자를 UTF-8 바이트로 바꿉니다. `encode()`는 글을 토큰 ID 목록으로 바꾸고, `decode_single_token_bytes()`(여기서는 `raw`)는 토큰 하나를 바이트로 돌려줍니다. `show()`는 토큰마다 글로 바꿔 `|`로 이어 출력합니다.

```python
import tiktoken

enc = tiktoken.get_encoding(
    "o200k_base")

def show(text):
    ids = enc.encode(text)
    tk = [enc.decode([i]) for i in ids]
    print("|".join(tk))

print(list("뭘".encode("utf-8")))
ids = enc.encode(" 뭘")
print(ids)
raw = enc.decode_single_token_bytes
print([raw(i) for i in ids])
show("Zyxwvq")
show("1234567")
```

```text
[235, 173, 152]
[1112, 255, 246]
[b' \xeb', b'\xad', b'\x98']
Z|yx|wv|q
123|456|7
```

`[235, 173, 152]`는 `뭘`의 3바이트이고, `[1112, 255, 246]`은 ` 뭘`의 토큰 ID 3개입니다. 문장 속 `뭘` 앞에는 공백이 있고, 이 토크나이저는 공백을 뒤 글자와 같은 토큰에 붙입니다. 그래서 공백을 넣어 나눴고, 첫 토큰은 공백과 첫 바이트(`\xeb`, 16진수로 쓴 235)를 묶은 것입니다. 처음 보는 이름 `Zyxwvq`도 오류 없이 네 조각으로 나뉩니다. 숫자 `1234567`은 세 자리씩 묶여 토큰 경계와 자릿수가 맞지 않습니다.

## 다음 이야기

토큰 ID는 어휘 안의 순번일 뿐이라서, 번호가 가깝다고 뜻이 가깝지는 않습니다. 모델은 번호 13개에서 뜻을 어떻게 다룰까요? [임베딩](embedding.md)에서 이어집니다.

## 출처

- [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909) (Sennrich et al., 2016)
- [Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf) 2.2절 Input Representation (Radford et al., 2019)
- [tiktoken README](https://github.com/openai/tiktoken)
