# 01. LLM 기초

채팅 화면에 `서버 타임아웃 원인이 뭘까요?`라고 보내면 답이 나오기까지 LLM 안에서 무슨 일이 일어나고, 그럴듯한 답은 왜 틀릴 수 있을까요? 이 장은 그 질문 하나를 열한 소주제로 나눠 따라갑니다. 순서대로 읽으면 앞 노트가 남긴 질문에 다음 노트가 답합니다.

![01장 이야기 지도](images/chapter-map.svg)

[전체 목차](../README.md) · [질문](questions.md) · [문제 풀기](https://alexgim961101.github.io/cs-study/quiz.html?s=ai&ch=llm-basics)

## 소주제

| 순서 | 소주제 | 파일 | 우선 | 상태 |
|---|---|---|---|---|
| 1 | [LLM이 답을 만드는 과정](llm-overview.md) | `llm-overview.md` |  | 정리 완료 |
| 2 | [토큰과 토크나이저](tokenization.md) | `tokenization.md` | O | 정리 완료 |
| 3 | [BPE와 바이트 단위 토큰](bpe.md) | `bpe.md` |  | 정리 완료 |
| 4 | [임베딩](embedding.md) | `embedding.md` | O | 정리 완료 |
| 5 | [어텐션](attention.md) | `attention.md` |  | 정리 완료 |
| 6 | [트랜스포머 층과 다음 토큰 점수](transformer.md) | `transformer.md` |  | 정리 완료 |
| 7 | [샘플링(temperature, top-p)](sampling.md) | `sampling.md` | O | 정리 완료 |
| 8 | [context window](context-window.md) | `context-window.md` | O | 정리 완료 |
| 9 | [KV cache와 prefill, decode](kv-cache.md) | `kv-cache.md` | O | 정리 완료 |
| 10 | [사전 학습과 사후 학습](training-stages.md) | `training-stages.md` |  | 정리 완료 |
| 11 | [환각이 생기는 이유](hallucination.md) | `hallucination.md` | O | 정리 완료 |

우선 표시는 자주 다루는 핵심 주제입니다. 상태는 `예정`, `정리 완료`, `복습 필요` 중 하나입니다.
