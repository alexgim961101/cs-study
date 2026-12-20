# 임베딩

[토큰과 토크나이저](tokenization.md)에서 예시 질문은 토큰 ID 13개가 되었습니다. 토큰 ID는 순번일 뿐이라서, 번호가 가까워도 뜻이 가깝다는 보장이 없습니다. 모델이 뜻을 계산하려면 토큰마다 뜻을 담은 숫자가 필요합니다.

> 임베딩(embedding)은 토큰이나 글을 실수 여러 개의 목록으로 바꾼 표현입니다. 뜻이 비슷할수록 서로 가까운 숫자 목록이 되도록 학습합니다.

## 핵심

### 토큰 ID는 표에서 벡터를 꺼내는 번호입니다

실수를 정해진 개수만큼 늘어놓은 목록을 벡터(vector)라고 하고, 그 개수를 차원이라고 합니다. LLM의 첫 단계는 토큰 임베딩입니다. 모델 안에는 어휘 크기만큼 행이 있고 행마다 벡터가 하나씩 든 표(행렬)가 있습니다. 토큰 ID가 4865면 4865번 행의 벡터를 꺼냅니다. 이 표의 숫자는 학습으로 정해지고, 학습을 마치면 뜻이 비슷한 토큰의 벡터끼리 가까워집니다. 예시 질문의 토큰 13개는 이렇게 벡터 13개가 되어 다음 단계로 넘어갑니다.

### 글 전체를 벡터 하나로 만드는 텍스트 임베딩

검색에도 임베딩을 씁니다. 텍스트 임베딩 모델은 문장이나 문서 전체를 정해진 차원의 벡터 하나로 바꿉니다. 차원 수는 모델과 설정이 정하고, 입력 길이와 관계없습니다. 예를 들어 장애 대응 문서를 미리 벡터로 바꿔 두고, 예시 질문의 벡터와 가장 가까운 문서를 찾습니다. 그러면 "요청 시간 초과"처럼 표현이 다른 문서도 찾을 수 있습니다. 문서 벡터는 미리 계산해 두고 질문만 벡터로 바꾸면 되므로, 질문과 문서를 매번 함께 모델에 넣어 비교하는 방식보다 훨씬 빠릅니다.

### 가까운 정도는 코사인 유사도로 잽니다

두 벡터가 얼마나 가까운지는 보통 코사인 유사도(cosine similarity)로 잽니다. 두 벡터가 가리키는 방향이 같으면 1, 직각이면 0, 반대면 -1이고, 벡터의 길이는 보지 않습니다. 내적(같은 자리의 숫자끼리 곱해 모두 더한 값)은 방향과 길이를 함께 반영합니다. 길이를 1로 맞춘(정규화한) 벡터끼리는 내적이 곧 코사인 유사도입니다.

### 실무에서 보이는 곳

벡터를 저장하고 가까운 벡터를 찾아 주는 저장소를 벡터 DB라고 합니다. 저장 용량은 벡터 수 x 차원 x 숫자 하나의 바이트 수이고, 차원이 크면 저장과 검색 비용이 늘어납니다.

질문과 문서는 같은 모델로 임베딩해야 합니다. 모델마다 벡터에 뜻을 담는 방식이 달라서, 서로 호환되게 만든 모델이 아니면 차원이 같아도 벡터끼리 비교할 수 없습니다. 그래서 모델을 바꾸면 모든 문서를 다시 임베딩하고 인덱스(빨리 찾으려고 만든 자료 구조)를 새로 만듭니다. 다시 임베딩하려면 원문이 필요하므로 원문을 함께 보관합니다.

벡터가 가깝다는 것은 뜻이 비슷하다는 뜻이지, 질문의 답이 들어 있다는 뜻이 아닙니다. 오류 코드나 상품 번호처럼 문자열이 정확히 같아야 하는 검색은 놓칠 수 있어서 키워드 검색과 함께 씁니다.

## 직접 확인하기

실행 환경: macOS 26 (arm64), Python 3.12.2, numpy 2.5.5

numpy는 Python에서 벡터와 행렬을 계산하는 라이브러리입니다. `@`는 내적, `norm()`은 벡터의 길이입니다. `E[ids]`는 작은 임베딩 표 `E`에서 토큰 ID 2와 0의 행을 꺼냅니다. 그다음은 2차원 예시 벡터 세 개로 내적과 코사인 유사도를 비교합니다. 실제 임베딩은 수백에서 수천 차원이지만 계산 방법은 같습니다.

```python
import numpy as np
from numpy.linalg import norm

# 어휘 4개, 차원 3인 토큰 임베딩 표
E = np.arange(12.0).reshape(4, 3)
ids = [2, 0]
print(E[ids])

# 2차원 예시 벡터
a = np.array([3.0, 4.0])
# a와 방향이 같고 길이만 2배
b = np.array([6.0, 8.0])
# a와 직각
c = np.array([4.0, -3.0])

def cos(x, y):
    return x @ y / (norm(x) * norm(y))

def unit(v):
    return v / norm(v)

print(a @ b, cos(a, b))
print(a @ c, cos(a, c))
print(unit(a) @ unit(b))
# float32(4바이트) 1024차원 벡터 100만 개
print(1_000_000 * 1024 * 4 / 1e9, "GB")
```

```text
[[6. 7. 8.]
 [0. 1. 2.]]
50.0 1.0
0.0 0.0
1.0
4.096 GB
```

첫 출력은 표의 2번 행과 0번 행입니다. 토큰 임베딩은 이렇게 행을 꺼내는 일입니다. a와 b의 내적 50은 b가 길어서 커진 값이고, 코사인 유사도는 방향만 보아 1입니다. 길이를 1로 맞추면 내적도 1이 됩니다. 마지막 줄은 1024차원 벡터 100만 개가 인덱스를 빼고도 약 4GB(약 3.8GiB)라는 뜻입니다.

## 다음 이야기

토큰 임베딩은 정해진 벡터를 꺼낼 뿐이라서, 같은 토큰은 어느 문장에 있든 같은 벡터로 시작합니다. 예를 들어 `까요`는 `뭘까요`에서도 `될까요`에서도 같은 벡터입니다. 모델은 앞 토큰들을 보고 이 문장에서의 뜻을 어떻게 반영할까요? [어텐션](attention.md)에서 이어집니다.

## 관련 주제

- [RAG 구성](../03-rag/rag-pipeline.md)
- [하이브리드 검색(BM25)](../03-rag/hybrid-search.md)

## 출처

- [Efficient Estimation of Word Representations in Vector Space](https://arxiv.org/abs/1301.3781) (Mikolov et al., 2013)
- [Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks](https://arxiv.org/abs/1908.10084) (Reimers and Gurevych, 2019)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) 3.4절 Embeddings and Softmax (Vaswani et al., 2017)
- [Vector embeddings](https://developers.openai.com/api/docs/guides/embeddings) (OpenAI API 문서, FAQ의 거리 함수 항목)
- [Migrate to a New Embedding Model](https://www.mongodb.com/docs/voyageai/tutorials/migrate-embedding-model/) (Voyage AI by MongoDB 문서)
- [Migrate to a New Embedding Model](https://qdrant.tech/documentation/tutorials-operations/embedding-model-migration/) (Qdrant 문서)
- [Introducing Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval) (Anthropic, 2024)
