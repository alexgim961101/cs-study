# 실습 환경

MySQL, PostgreSQL, Redis를 Docker Compose로 실행합니다. 포트는 `127.0.0.1`에만 열어서 같은 네트워크의 다른 기기에서 접속할 수 없게 했습니다.

## 실행

아래 명령은 모두 `db/` 폴더에서 실행합니다.

```bash
docker compose -f lab-env/compose.yaml up -d --wait
```

`--wait`는 세 DB가 모두 접속 가능한 상태(healthy)가 될 때까지 기다립니다. MySQL은 첫 실행 때 초기화에 시간이 걸리므로, `--wait` 없이 바로 접속하면 실패할 수 있습니다.

## 접속

```bash
docker compose -f lab-env/compose.yaml exec mysql mysql -uroot -plab lab
docker compose -f lab-env/compose.yaml exec postgres psql -U postgres lab
docker compose -f lab-env/compose.yaml exec redis redis-cli
```

동시성 실습은 터미널 두 개에서 각각 접속해서 세션을 나눕니다.

## 정리

```bash
docker compose -f lab-env/compose.yaml down        # 컨테이너만 지웁니다
docker compose -f lab-env/compose.yaml down -v     # 데이터 볼륨까지 지웁니다
```
