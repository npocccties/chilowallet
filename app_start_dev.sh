#!/bin/sh
echo $0
DIR=$(cd $(dirname $0); pwd)
echo $DIR
cd $DIR

# 19 への移行の前なら、何も変えずに止める（空の 19 の DB で動き始めないように）
/bin/sh ./check_pg19_migration.sh docker-compose.dev-server-db.yml || exit 1

if ! docker network ls | grep db_network > /dev/null 2>&1; then
    docker network create db_network
fi
docker compose -f docker-compose.dev-server-db.yml up -d
docker container stop chilowallet 2>&1 || true
docker compose -f docker-compose.dev-server.yml build --no-cache
docker compose -f docker-compose.dev-server.yml up -d