# 01. 네트워크 기초

내 컴퓨터(client)에서 `curl http://10.1.2.10:8000/`을 실행하면 다른 네트워크에 있는 웹 서버(web)의 응답이 화면에 나옵니다. 요청은 어떤 모양으로 바뀌어 어떤 장비를 거쳐 가고, 왜 시간이 걸리고, 실패하면 어디를 봐야 할까요? 이 장은 그 질문 하나를 여섯 소주제로 나눠 따라갑니다. 순서대로 읽으면 앞 노트가 남긴 질문에 다음 노트가 답합니다.

![01장 이야기 지도](images/chapter-map.svg)

[전체 목차](../README.md) · [질문](questions.md) · [문제 풀기](https://alexgim961101.github.io/cs-study/quiz.html?s=network&ch=basics) · [실습 준비](labs/two-subnets/README.md)

## 소주제

| 순서 | 소주제 | 파일 | 우선 | 상태 |
|---|---|---|---|---|
| 1 | [계층 모델(OSI, TCP/IP)](layer-model.md) | `layer-model.md` | O | 정리 완료 |
| 2 | [캡슐화와 PDU](encapsulation.md) | `encapsulation.md` |  | 정리 완료 |
| 3 | [서브넷과 게이트웨이](subnet-gateway.md) | `subnet-gateway.md` |  | 정리 완료 |
| 4 | [네트워크 장비(스위치, 라우터)](network-devices.md) | `network-devices.md` | O | 정리 완료 |
| 5 | [지연과 대역폭](latency-bandwidth.md) | `latency-bandwidth.md` |  | 정리 완료 |
| 6 | [계층으로 장애 범위 좁히기](layer-troubleshooting.md) | `layer-troubleshooting.md` | O | 정리 완료 |

우선 표시는 자주 다루는 핵심 주제입니다. 상태는 `예정`, `정리 완료`, `복습 필요` 중 하나입니다.
