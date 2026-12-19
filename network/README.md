# Network

실력 향상을 위한 CS 공부 기록입니다. 네트워크 이론을 서버 운영과 클라우드 환경에서 실제로 보이는 현상과 연결해서 정리합니다.

학습 사이트: https://alexgim961101.github.io/Network/ (노트와 문제를 휴대폰에서 읽고 풀 수 있습니다. 홈 화면에 추가하면 오프라인에서도 열립니다.)

## 구성

| 구성 | 위치 | 설명 |
|---|---|---|
| 학습 노트 | 장 폴더의 `*.md` | 소주제 하나를 파일 하나에 정리합니다. |
| 질문 | 장 폴더의 `questions.md` | 개념을 말로 설명하는 연습용 질문입니다. 답변은 펼쳐서 확인합니다. |
| 학습 사이트 | `docs/` | 노트, 질문, 개념 확인 문제를 한 화면에서 이어서 봅니다. 기록은 브라우저에 저장됩니다. |
| 실습 | 장 폴더의 `labs/` | 실습마다 실행 환경을 표시합니다. Linux 환경은 [`lab-env/`](lab-env/)로 만듭니다. |

## 목차

| 부 | 장 | 소주제 | 정리 완료 |
|---|---|---|---|
| 기초 | [01. 네트워크 기초](01-basics/) | 4 | 4 / 4 |
| 하위 계층 | [02. 링크 계층과 LAN](02-link/) | 5 | 0 / 5 |
|  | [03. IP와 라우팅](03-ip/) | 7 | 0 / 7 |
| 전송 계층 | [04. TCP와 UDP](04-transport/) | 7 | 0 / 7 |
|  | [05. 소켓과 연결 관리](05-socket/) | 5 | 0 / 5 |
| 애플리케이션 계층 | [06. DNS](06-dns/) | 5 | 0 / 5 |
|  | [07. HTTP](07-http/) | 8 | 0 / 8 |
|  | [08. TLS와 웹 보안](08-security/) | 6 | 0 / 6 |
| 인프라 | [09. 로드 밸런싱과 프록시](09-lb-proxy/) | 5 | 0 / 5 |
|  | [10. Linux 네트워크](10-linux-net/) | 5 | 0 / 5 |
|  | [11. 컨테이너와 클라우드 네트워크](11-container-cloud-net/) | 6 | 0 / 6 |
|  | [12. 네트워크 문제 해결](12-troubleshooting/) | 5 | 0 / 5 |

전체 소주제는 68개입니다. 장 폴더의 README에서 소주제 목록과 진행 상태를 볼 수 있습니다.

## 참고 자료

- [Computer Networks: A Systems Approach](https://book.systemsapproach.org/) (Peterson, Davie)
- [High Performance Browser Networking](https://hpbn.co/) (Ilya Grigorik)
- [Beej's Guide to Network Programming](https://beej.us/guide/bgnet/)
- IETF RFC: TCP(RFC 9293), HTTP Semantics(RFC 9110), HTTP/2(RFC 9113), HTTP/3(RFC 9114), QUIC(RFC 9000), TLS 1.3(RFC 8446), DNS(RFC 1034, 1035)
- [Linux man-pages](https://man7.org/linux/man-pages/): `tcp(7)`, `socket(7)`, `ip(8)`
- [Kubernetes 문서: 서비스, 로드밸런싱, 네트워킹](https://kubernetes.io/docs/concepts/services-networking/)
