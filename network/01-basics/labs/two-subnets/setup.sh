#!/bin/bash
# 01장 실습 네트워크를 만듭니다. 사용: network/ 폴더에서 bash 01-basics/labs/two-subnets/setup.sh
# 네트워크 두 개(10.1.1.0/24, 10.1.2.0/24)를 라우터 컨테이너 하나로 잇고,
# client(10.1.1.10)에서 web(10.1.2.10)의 8000번 포트로 요청할 수 있게 합니다.
set -euo pipefail

docker network create --subnet 10.1.1.0/24 csnet01-a >/dev/null
docker network create --subnet 10.1.2.0/24 csnet01-b >/dev/null

# 라우터: 두 네트워크에 모두 연결하고, 받은 패킷을 다른 쪽으로 넘기도록 ip_forward를 켭니다.
docker run -d --name csnet01-router --network csnet01-a --ip 10.1.1.254 \
  --cap-add NET_ADMIN --cap-add NET_RAW \
  --sysctl net.ipv4.ip_forward=1 net-lab sleep infinity >/dev/null
docker network connect --ip 10.1.2.254 csnet01-b csnet01-router

# 웹 서버: 1KB, 2MB 파일을 두고 8000번 포트에서 HTTP로 제공합니다.
# 기본 경로는 Docker 게이트웨이이므로, client 쪽 네트워크로 가는 경로만 라우터로 바꿉니다.
docker run -d --name csnet01-web --network csnet01-b --ip 10.1.2.10 \
  --cap-add NET_ADMIN --cap-add NET_RAW net-lab bash -c '
    ip route add 10.1.1.0/24 via 10.1.2.254
    mkdir -p /srv && cd /srv
    head -c 1000 /dev/zero > small
    head -c 2000000 /dev/zero > large
    exec python3 -m http.server 8000' >/dev/null

# client: web 쪽 네트워크로 가는 경로를 라우터로 정합니다.
docker run -d --name csnet01-client --network csnet01-a --ip 10.1.1.10 \
  --cap-add NET_ADMIN --cap-add NET_RAW net-lab sleep infinity >/dev/null
docker exec csnet01-client ip route add 10.1.2.0/24 via 10.1.1.254

echo "준비 완료: docker exec -it csnet01-client bash"
