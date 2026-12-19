# 임베딩

> 임베딩은 토큰이나 텍스트를, 의미가 가까울수록 가까이 놓이는 실수 벡터로 바꾼 표현입니다.

## 핵심

### 두 가지 임베딩

- 토큰 임베딩은 LLM의 첫 단계입니다. 학습된 행렬(어휘 크기 x 모델 차원)에서 토큰 ID에 해당하는 행을 꺼냅니다.
- 텍스트 임베딩은 문장이나 문서 전체를 고정 길이 벡터 하나로 만드는 별도 모델의 출력입니다. 검색, 분류, 군집에 씁니다.
- 벡터의 차원 수는 모델과 설정이 정하고, 입력 길이와 관계없습니다.

### 유사도 계산

- 보통 코사인 유사도로 관련성을 잽니다. 코사인 유사도는 길이를 무시하고 방향만 봅니다.
- 내적은 길이의 영향을 받습니다. 길이를 1로 정규화한 벡터끼리는 내적이 곧 코사인 유사도입니다.
- 문서 벡터는 미리 계산해 두고 질의만 임베딩하면 되므로, 문장 쌍을 매번 모델에 넣는 방식보다 검색이 훨씬 빠릅니다.

### 운영에서 보이는 곳

- 원시 저장 용량은 벡터 수 x 차원 x 원소 바이트입니다. 차원이 크면 저장과 검색 비용이 늘어납니다.
- 질의와 문서는 같은 모델로 임베딩해야 합니다. 서로 호환되게 만든 모델이 아니면 차원이 같아도 벡터끼리 비교할 수 없습니다.
- 그래서 모델을 바꾸면 전체 문서를 다시 임베딩하고 인덱스를 새로 만듭니다.
- 다시 임베딩하려면 원문이 필요하므로 원문을 함께 보관합니다.

### 한계

- 가깝다는 것은 의미가 비슷하다는 뜻이지, 질문의 답이 들어 있다는 뜻이 아닙니다.
- 오류 코드나 상품 번호처럼 문자열이 정확히 같아야 하는 검색은 놓칠 수 있습니다. 그래서 키워드 검색과 함께 씁니다.

## 직접 확인하기

실행 환경: macOS, Python 3.12, numpy 2.5.5

```python
import numpy as np

a = np.array([3.0, 4.0])
b = np.array([6.0, 8.0])    # a와 방향이 같고 길이만 2배
c = np.array([4.0, -3.0])   # a와 직각

def cos(x, y):
    return x @ y / (np.linalg.norm(x) * np.linalg.norm(y))

def unit(v):
    return v / np.linalg.norm(v)

print(a @ b, cos(a, b))
print(a @ c, cos(a, c))
print(unit(a) @ unit(b))
print(1_000_000 * 1024 * 4 / 1e9, "GB")  # float32 1024차원 100만 개
```

```text
50.0 1.0
0.0 0.0
1.0
4.096 GB
```

- 내적 50은 길이 때문에 커진 값이고, 코사인 유사도는 방향만 보아 1입니다.
- float32 1024차원 벡터 100만 개는 인덱스를 빼고도 약 4GB(10^9바이트 기준, 약 3.8GiB)입니다.

## 관련 주제

- [토큰과 토크나이저](tokenization.md)
- [트랜스포머와 어텐션 개요](transformer.md)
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
