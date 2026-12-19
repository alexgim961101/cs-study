# 실습 환경

macOS에는 `/proc`, epoll, namespace, cgroup이 없습니다. 이 기능을 쓰는 실습은 Ubuntu에서 실행합니다.

## Docker로 실행하기

`os/` 폴더에서 아래 명령을 실행합니다.

```bash
docker build -t os-lab lab-env
docker run --rm -it --cap-add SYS_PTRACE -v "$PWD":/work os-lab
```

- `os/` 폴더가 컨테이너의 `/work`에 연결됩니다. 컨테이너 안에서 바꾼 파일은 macOS에도 그대로 남습니다.
- `--cap-add SYS_PTRACE`는 `strace -p`로 다른 프로세스를 추적할 때 필요합니다.
- C 실습은 `gcc main.c -o main.out`처럼 `.out` 확장자로 빌드합니다. `.gitignore`가 실행 파일을 제외합니다.

## VM이 필요한 실습

Docker Desktop의 컨테이너는 Docker가 관리하는 VM의 커널을 공유합니다. 그래서 아래 실습은 컨테이너에서 제한되거나 결과가 실제 서버와 다를 수 있습니다.

- `perf`, eBPF 도구처럼 커널 버전에 맞는 도구가 필요한 실습
- cgroup을 직접 만들고 제한하는 실습
- 부팅 과정, systemd를 다루는 실습

이런 실습은 Lima, OrbStack, Multipass 같은 도구로 Ubuntu VM을 만들어 실행합니다. 실습 README에 필요한 환경을 표시합니다.
