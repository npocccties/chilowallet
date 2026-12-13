# PostgreSQL 13 → 19 の移行手順

基盤の更新（Next.js 16・Node 26・PostgreSQL 19）で、DB を PostgreSQL 13 から 19 に上げます。
PostgreSQL はメジャー版が変わるとデータファイルに互換性がないので、ダンプを取って新しいボリュームに流し込みます。

- 13 のデータ（`db_data` ボリューム）は消さずに残し、切り戻しに使います。
- 19 のデータは、新しい `db_data_pg19` ボリュームに置きます（本番・開発サーバー・開発環境とも）。
- 本番の前に、検証環境で同じ手順を通してください。
- この更新では `app_restart.sh` を使わず、この手順で進めてください。13 のデータがあって 19 のデータがない間は、新しいコードの `app_start.sh`・`app_stop.sh` は何もせずに止まります（空の 19 の DB で動き始めないようにするため。`check_pg19_migration.sh`）。手順 3 で 19 の DB を作ると、使えるようになります。
- 本番のウォレットは前段のプロキシを通すので、このリポジトリの nginx は使いません（開発サーバー用の `docker-compose.dev-server.yml` の nginx は 1.30 に上げてあります）。
- 開発サーバー（`docker-compose.dev-server-db.yml`）で動かしている場合は、この手順の `docker-compose.production-db.yml` を `docker-compose.dev-server-db.yml` に、`app_start.sh`・`app_stop.sh` を `app_start_dev.sh`・`app_stop_dev.sh` に読み替えます（開発サーバー用のスクリプトはバックアップを取らないので、手順 1 の予行用のバックアップは手順 2 のダンプで代える）。

## 1. 事前の準備

1. 利用者に停止の時間を告知する（目安 30 分）。停止中は、バッジの取り込みとキャビネットへの提出もできない。
1. サーバーで、リポジトリのファイルを手で書き換えていないかを確かめる。`M` の行があれば、その書き換え（サーバーごとの設定など）は手順 2 のコードの更新で引き継ぐ。
   ```
   git status --short
   git diff
   ```
1. 念のため、移行前のコードで DB のバックアップを取っておく（予行用の控え。移行には使わない）。
   ```
   ./server_db_backup.sh
   ```

## 2. 停止・移行用のダンプ・コードの更新

移行に使うダンプは、ウォレットを止めて書き込みがなくなってから取ります。止める前に取ると、その間の取り込みや提出の記録が 19 に入りません。

1. ウォレットのアプリだけを止める（DB は動かしたままにする）。これで取り込み・提出を含む書き込みが止まる。
   ```
   docker compose -f docker-compose.production.yml -p chilowallet-app down
   ```
1. 5 つの表の件数と、内容（行のすべての列）のチェックサムを控えておく（手順 3 で比べる）。
   ```
   docker compose -f docker-compose.production-db.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -x -c "select (select count(*) from wallets) wallets, (select md5(string_agg(md5(t::text), NULL order by t.wallet_id)) from wallets t) wallets_checksum, (select count(*) from badge_vcs) badge_vcs, (select md5(string_agg(md5(t::text), NULL order by t.badge_vc_id)) from badge_vcs t) badge_vcs_checksum, (select count(*) from badge_consumers) badge_consumers, (select md5(string_agg(md5(t::text), NULL order by t.consumer_id)) from badge_consumers t) badge_consumers_checksum, (select count(*) from submissions) submissions, (select md5(string_agg(md5(t::text), NULL order by t.badge_vc_id, t.submited_at)) from submissions t) submissions_checksum, (select count(*) from lms_list) lms_list, (select md5(string_agg(md5(t::text), NULL order by t.lms_id)) from lms_list t) lms_list_checksum;"'
   ```
1. 移行に使うダンプを取る。終了コードを見て、最後に `dump OK` と出ることを確かめる（出なければ先に進まない）。
   ```
   # ダンプには利用者のメールアドレスや VC などが入るので、ほかの人が読めない権限で作る（umask は ( ) の中だけ）
   ( umask 077; docker compose -f docker-compose.production-db.yml exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > ~/chilowallet-pg13.dump && echo "dump OK" )
   ```
1. ダンプが今取ったもので、読めることを確かめる。時刻が今で、大きさが 0 でないこと、表の一覧（`wallets`・`badge_vcs`・`badge_consumers`・`submissions`・`lms_list`）が出ることを見る。
   ```
   ls -l --time-style=full-iso ~/chilowallet-pg13.dump
   docker compose -f docker-compose.production-db.yml exec -T db pg_restore -l < ~/chilowallet-pg13.dump | grep "TABLE DATA"
   ```
1. ダンプを移行用の場所に置く。
   ```
   sudo mv ~/chilowallet-pg13.dump /var/chilowallet-pg13.dump
   sudo chmod 600 /var/chilowallet-pg13.dump
   ```
1. DB を止める（`app_stop.sh` もバックアップを取ってから止めるが、移行には上で取ったダンプを使う）。
   ```
   ./app_stop.sh
   ```
1. コードを更新する（リリースのブランチ、またはタグを取り出す）。手順 1 で手での書き換えがあったときは、いったん退避してから更新し、戻す。戻したら、書き換えだけが差分に出ることを確かめる（「CONFLICT」と出たら止めて、書き換えを手で入れ直す。退避した内容は `git stash list` に残る）。
   ```
   git stash push -m "サーバーの書き換え"   # 手での書き換えがあるときだけ
   git pull                                 # ブランチを切り替えるときは git fetch のあと git checkout <ブランチ>
   git stash pop                            # 手での書き換えがあるときだけ
   git diff
   ```

## 3. PostgreSQL 19 にデータを流し込む

DB だけを先に起動してから流し込みます。

1. DB だけを起動する。新しいボリュームなので、`sql/create_table.sql` で空の表ができる。前に移行して切り戻したことがあるときは、手順 5 の最後のとおり 19 のボリュームを消してあることを確かめてから起動する（`docker volume ls | grep db_data_pg19` で何も出ない）。
   ```
   docker network create db_network 2>/dev/null || true
   docker compose -f docker-compose.production-db.yml pull
   docker compose -f docker-compose.production-db.yml up -d
   docker compose -f docker-compose.production-db.yml exec -T db timeout 120 sh -c 'until pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"; do sleep 1; done; postgres --version'
   ```
   `postgres (PostgreSQL) 19.x` と出ることを確認する。`-h 127.0.0.1` は省かない（初回の起動では、表を作る間だけ一時的なサーバーがソケットで応答するので、付けないと準備ができる前に次へ進んでしまう）。
1. ダンプを流し込む。空の表は `--clean` で消してから、ダンプの内容で作り直す。
   ```
   docker compose -f docker-compose.production-db.yml exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --exit-on-error' < /var/chilowallet-pg13.dump
   ```
1. 件数とチェックサムを確認する。手順 2 で控えたものと同じであればよい。違ったら先に進まず、手順 3 の 2 からやり直す（`--clean` で入れ直せる）か、手順 5 で切り戻す。
   ```
   docker compose -f docker-compose.production-db.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -x -c "select (select count(*) from wallets) wallets, (select md5(string_agg(md5(t::text), NULL order by t.wallet_id)) from wallets t) wallets_checksum, (select count(*) from badge_vcs) badge_vcs, (select md5(string_agg(md5(t::text), NULL order by t.badge_vc_id)) from badge_vcs t) badge_vcs_checksum, (select count(*) from badge_consumers) badge_consumers, (select md5(string_agg(md5(t::text), NULL order by t.consumer_id)) from badge_consumers t) badge_consumers_checksum, (select count(*) from submissions) submissions, (select md5(string_agg(md5(t::text), NULL order by t.badge_vc_id, t.submited_at)) from submissions t) submissions_checksum, (select count(*) from lms_list) lms_list, (select md5(string_agg(md5(t::text), NULL order by t.lms_id)) from lms_list t) lms_list_checksum;"'
   ```

1. 統計情報を作り直す（版をまたぐダンプでは引き継がれないため）。
   ```
   docker compose -f docker-compose.production-db.yml exec -T db sh -c 'vacuumdb -U "$POSTGRES_USER" -d "$POSTGRES_DB" --analyze-in-stages'
   ```

## 4. 起動

1. ウォレットを起動する。ベースイメージを pull し、イメージを作り直す。
   ```
   ./app_start.sh
   ```
1. 画面（ログイン、バッジの一覧と取り込み、VC の一覧と詳細）と、キャビネットへのバッジの提出、メールの送信を確認する。

## 5. 切り戻し

13 のデータはそのまま残っているので、コードを戻して起動し直します。

- 19 に切り替えたあとに取り込んだバッジや提出の記録は、13 のデータにはありません。切り戻すと、その分は見えなくなります。切り戻すかどうかは、切り替えの直後（使い始める前）に決めるのが安全です。
- 19 に入ったデータを 13 に戻す手順は用意していません（新しい版のダンプは、古い版に流し込めないことがあります）。

1. アプリを止める。
   ```
   docker compose -f docker-compose.production.yml -p chilowallet-app down
   ```
1. 19 で使い始めたあとなら、19 の表を SQL として控える（必要な行は、あとでこれを見て 13 に入れ直す）。`dump OK` と出ることを確かめる。使い始める前なら飛ばす。
   ```
   docker compose -f docker-compose.production-db.yml exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --data-only --inserts' > ~/chilowallet-pg19-data.sql && echo "dump OK"
   chmod 600 ~/chilowallet-pg19-data.sql
   ```
1. DB を止める。`app_stop.sh` が取るバックアップは 19 の版で、13 には流し込めない。しかも、その日の日付の控え（`DUMP_BACKUP_DIR` の `chilowallet.dump_<日付>.tar.gz`）を上書きするので、先にその日の控えを別名に退避し、止めたあとで 19 のバックアップも別名にする。
   ```
   ( set -a; . ./.env; set +a; f="${DUMP_BACKUP_DIR:?}/chilowallet.dump_$(date +%Y%m%d).tar.gz"; [ -e "$f" ] && sudo mv "$f" "${f%.tar.gz}-pg13.tar.gz"; true )
   ./app_stop.sh
   ls -l --time-style=full-iso /var/chilowallet.dump
   ```
   `ls` の時刻が今であることを確かめてから、19 のバックアップを別名にする。時刻が古いときは、`app_stop.sh` のバックアップが失敗していて、`/var/chilowallet.dump` は前に取ったものなので、付け替えずに次へ進む（19 のデータの控えは、手順 5 の 2 で取ったもの）。
   ```
   sudo mv /var/chilowallet.dump /var/chilowallet-pg19.dump
   ( set -a; . ./.env; set +a; f="${DUMP_BACKUP_DIR:?}/chilowallet.dump_$(date +%Y%m%d).tar.gz"; [ -e "$f" ] && sudo mv "$f" "${f%.tar.gz}-pg19.tar.gz"; true )
   ```
1. 移行前のコードに戻して起動する。`<移行前のタグ>` は、移行の前に動いていたタグ（またはコミット）。
   ```
   git checkout <移行前のタグ>
   ./app_start.sh
   ```
   特定のタグやコミットを取り出すと、ブランチから外れた状態になる。あとで更新し直すときは、先に `git checkout <使っていたブランチ>` でブランチに戻ってから `git pull` する。
1. 19 のボリュームを消す。残しておくと、あとで移行し直すときに、確認（`check_pg19_migration.sh`）が移行済みと見なして通り、古い 19 のデータで動き始めてしまう。19 で使い始めていたときは、手順 5 の 2 の控えがあることを確かめてから消す。名前は `docker volume ls` で確かめる（13 の `<プロジェクト名>_db_data` は消さない）。
   ```
   docker volume ls | grep db_data
   docker volume rm <プロジェクト名>_db_data_pg19
   ```
   移行し直すときは、この手順書の 1 から通す（手順 3 で、空の 19 の DB から作り直す）。

## 移行の前に、新しいコードで 19 の DB を起動してしまったとき

`docker compose -f docker-compose.production-db.yml up -d` などを新しいコードで実行すると、空の 19 の DB（`db_data_pg19`）ができ、確認（`check_pg19_migration.sh`）も通るようになります。13 のデータ（`db_data`）はそのまま残っているので、次の順で戻します。

1. 止める。
   ```
   docker compose -f docker-compose.production.yml -p chilowallet-app down
   docker compose -f docker-compose.production-db.yml down
   ```
1. 19 で使い始めていたら、手順 5 の 2 と同じ方法で控える（DB を一時的に起動して取る）。
1. 空の 19 のボリュームを消す。名前は `docker volume ls` で確かめる（`<プロジェクト名>_db_data_pg19`。13 の `<プロジェクト名>_db_data` は消さない）。
   ```
   docker volume ls | grep db_data
   docker volume rm <プロジェクト名>_db_data_pg19
   ```
1. 移行前のコードに戻して起動するか、この手順書の 1 から移行する。

## 6. 後片付け

しばらく運用して問題がなければ、13 のデータを消す（`docker volume rm <プロジェクト名>_db_data`）。消す前に、`/var/chilowallet-pg13.dump` を別の場所に保管しておく。

ダンプには利用者のメールアドレスと VC のデータが入っているので、保管の期間が過ぎたら消す（`/var/chilowallet-pg13.dump`、切り戻しで作った `~/chilowallet-pg19-data.sql` と `/var/chilowallet-pg19.dump`）。

## 開発環境（docker-compose.dev-local.yml）

開発環境の DB は、19 では新しいボリューム（`db_data_pg19`）に作られ、13 のデータ（`db_data`）は見えなくなります。テストデータで足りるなら、起動後に `npx prisma db seed` で入れ直します。13 のデータを使い続けたいときは、更新の前に 13 でダンプを取り、19 の起動後に手順 3 の 2 と同じように流し込みます。
