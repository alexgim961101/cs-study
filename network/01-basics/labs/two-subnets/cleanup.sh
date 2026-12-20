#!/bin/bash
# setup.sh가 만든 컨테이너와 네트워크를 지웁니다.
docker rm -f csnet01-client csnet01-web csnet01-router >/dev/null 2>&1
docker network rm csnet01-a csnet01-b >/dev/null 2>&1
echo "정리 완료"
