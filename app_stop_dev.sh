#!/bin/sh
echo $0
DIR=$(cd $(dirname $0); pwd)
echo $DIR
cd $DIR

# 19 への移行の前なら、何も変えずに止める（空の 19 の DB で動き始めないように）
/bin/sh ./check_pg19_migration.sh docker-compose.dev-server-db.yml || exit 1

docker compose -f docker-compose.dev-server-db.yml down
docker compose -f docker-compose.dev-server.yml down