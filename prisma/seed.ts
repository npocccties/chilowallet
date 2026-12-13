import { faker } from "@faker-js/faker";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { badgeConsumerTestData } from "./testdata/badge_consumers";
import { badgeVcsTestData } from "./testdata/badge_vcs";
import { lmsListTestData } from "./testdata/lms_list";
import { submissionsTestData } from "./testdata/submissions";

// 接続先が決まっていなければ止め、どこに入れるかを表示してから進める
// （pg は接続先が渡されないと PGHOST などや localhost に黙ってつなぐため）
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL が設定されていません。接続先を確かめてから実行してください。");
}
let target: URL;
try {
  target = new URL(databaseUrl);
} catch {
  throw new Error("DATABASE_URL を URL として読めません。パスワードに記号（@ # / など）があるときは、URL エンコードしてください。");
}
console.log(`seed の対象: ${target.hostname}:${target.port || "5432"}${target.pathname}`);

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl, connectionTimeoutMillis: 10_000 }) });

async function main() {
  // テストデータの挿入;
  for (let i = 0; i < 10; i++) {
    await prisma.wallet.create({
      data: {
        walletId: i,
        orthrosId: faker.string.uuid(),
        createdAt: faker.date.anytime(),
      },
    });
  }
  await prisma.badgeVc.createMany({
    data: badgeVcsTestData,
  });
  await prisma.badgeConsumer.createMany({
    data: badgeConsumerTestData,
  });
  await prisma.submission.createMany({
    data: submissionsTestData,
  });
  await prisma.lmsList.createMany({
    data: lmsListTestData,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
