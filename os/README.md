# OS

실력 향상을 위한 CS 공부 기록입니다. 운영체제 이론을 Linux 서버에서 실제로 보이는 현상과 연결해서 정리합니다.

학습 사이트: https://alexgim961101.github.io/OS/ (노트와 문제를 휴대폰에서 읽고 풀 수 있습니다. 홈 화면에 추가하면 오프라인에서도 열립니다.)

## 구성

| 구성 | 위치 | 설명 |
|---|---|---|
| 학습 노트 | 장 폴더의 `*.md` | 소주제 하나를 파일 하나에 정리합니다. |
| 질문 | 장 폴더의 `questions.md` | 개념을 말로 설명하는 연습용 질문입니다. 답변은 펼쳐서 확인합니다. |
| 학습 사이트 | `docs/` | 노트, 질문, 개념 확인 문제를 한 화면에서 이어서 봅니다. 기록은 브라우저에 저장됩니다. |
| 실습 | 장 폴더의 `labs/` | 실습마다 실행 환경(macOS, Ubuntu)을 표시합니다. Ubuntu 환경은 [`lab-env/`](lab-env/)로 만듭니다. |

## 목차

| 부 | 장 | 소주제 | 정리 완료 |
|---|---|---|---|
| 기초 | [01. 운영체제 개요](01-overview/) | 6 | 6 / 6 |
| CPU | [02. 프로세스](02-process/) | 7 | 0 / 7 |
|  | [03. 스레드](03-thread/) | 5 | 0 / 5 |
|  | [04. CPU 스케줄링](04-scheduling/) | 6 | 0 / 6 |
| 동시성 | [05. 동기화](05-synchronization/) | 7 | 0 / 7 |
|  | [06. 교착 상태](06-deadlock/) | 4 | 0 / 4 |
| 메모리 | [07. 메모리 관리](07-memory/) | 7 | 0 / 7 |
|  | [08. 가상 메모리](08-virtual-memory/) | 7 | 0 / 7 |
|  | [09. Linux 메모리](09-linux-memory/) | 6 | 0 / 6 |
| 저장장치 | [10. 파일 시스템](10-file-system/) | 9 | 0 / 9 |
|  | [11. I/O와 저장장치](11-storage/) | 6 | 0 / 6 |
|  | [12. I/O 모델](12-io-model/) | 5 | 0 / 5 |
| Linux 운영 | [13. 부팅과 서비스](13-boot-service/) | 3 | 0 / 3 |
|  | [14. 가상화와 컨테이너](14-container/) | 7 | 0 / 7 |
|  | [15. 성능 분석](15-performance/) | 6 | 0 / 6 |

전체 소주제는 91개입니다. 장 폴더의 README에서 소주제 목록과 진행 상태를 볼 수 있습니다.

## 참고 자료

- [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/)
- Operating System Concepts, 10th Edition (Silberschatz, Galvin, Gagne)
- [MIT 6.1810 Operating System Engineering](https://pdos.csail.mit.edu/6.1810/)
- [Linux man-pages](https://man7.org/linux/man-pages/)
- [The Linux Kernel documentation](https://docs.kernel.org/)
- [Brendan Gregg, Linux Performance](https://www.brendangregg.com/linuxperf.html)
