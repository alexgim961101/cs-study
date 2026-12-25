# 실습 환경

Redis 8.12를 Docker Compose로 실행합니다. 포트는 `127.0.0.1`의 6380에만 엽니다. `db/lab-env`의 Redis가 6379를 쓰므로 두 환경을 함께 실행할 수 있습니다.

## 실행

아래 명령은 모두 `redis/` 폴더에서 실행합니다.

```bash
docker compose -f lab-env/compose.yaml up -d --wait
```

`--wait`는 Redis가 접속할 수 있는 상태(healthy)가 될 때까지 기다립니다.

## 접속

```bash
docker compose -f lab-env/compose.yaml \
  exec redis redis-cli
```

## 정리

아래 두 번째 명령은 데이터 볼륨까지 지웁니다.

```bash
docker compose -f lab-env/compose.yaml down
docker compose -f lab-env/compose.yaml down -v
```
