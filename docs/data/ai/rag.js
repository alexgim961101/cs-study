// 03. 검색과 RAG 문제 데이터입니다. 형식은 CLAUDE.md의 "문제 데이터" 절을 따릅니다.
QUIZ.register("ai", "rag", {
  topics: {
    "rag-pipeline": "RAG 구성",
    "chunking": "chunking",
    "vector-index": "벡터 인덱스(HNSW)",
    "hybrid-search": "하이브리드 검색(BM25)",
    "reranking": "reranking",
    "contextual-retrieval": "contextual retrieval",
    "retrieval-metrics": "검색 평가 지표(recall@k, MRR, NDCG)",
    "rag-failures": "RAG 실패 분석",
  },
  questions: [],
});
