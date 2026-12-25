# 실습 환경

MongoDB 9.0을 서버 세 대짜리 레플리카 셋으로 실행합니다. 레플리카 셋은 같은 데이터를 서버마다 복사해 두는 MongoDB 서버 묶음입니다. 트랜잭션은 [서버가 여러 대인 레플리카 셋](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/)을 요구합니다.

## 실행

아래 명령은 모두 `mongodb/` 폴더에서 실행합니다.

```bash
docker compose -f lab-env/compose.yaml up -d --wait
```

`--wait`는 레플리카 셋이 쓰기를 받을 수 있는 상태(healthy)가 될 때까지 기다립니다. 첫 실행 때는 레플리카 셋을 만드느라 더 걸립니다.

## 접속

쓰기는 세 대 가운데 primary만 받습니다. 아래 주소로 접속하면 `mongosh`가 primary를 찾아 연결합니다.

```bash
docker compose -f lab-env/compose.yaml \
  exec mongo1 mongosh \
  "mongodb://mongo1,mongo2,mongo3/lab?replicaSet=rs0"
```

macOS에서 직접 접속할 때는 `mongo1`만 `127.0.0.1`의 27017에 열려 있습니다. 주소 끝에 `directConnection=true`를 붙입니다. `mongo1`이 primary가 아니면 쓰기가 실패합니다.

```text
mongodb://127.0.0.1:27017/lab?directConnection=true
```

## 정리

아래 두 번째 명령은 데이터 볼륨까지 지웁니다.

```bash
docker compose -f lab-env/compose.yaml down
docker compose -f lab-env/compose.yaml down -v
```
