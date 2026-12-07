import { faker } from "@faker-js/faker";
import { Submission } from "@prisma/client";

import { dateToJtc } from "./badge_vcs";

export const submissionsTestData: Submission[] = [
  {
    badgeVcId: 101,
    walletId: 1,
    submitedAt: dateToJtc(faker.date.anytime()),
    submissionEmail: "aaa@example.com",
    consumerId: 1,
    consumerName: "テスト市",
  },
  {
    badgeVcId: 101,
    walletId: 1,
    submitedAt: dateToJtc(faker.date.anytime()),
    submissionEmail: "aaa@example.com",
    consumerId: 2,
    consumerName: "テスト県",
  },
  {
    badgeVcId: 101,
    walletId: 1,
    submitedAt: dateToJtc(faker.date.anytime()),
    submissionEmail: "aaa@example.com",
    consumerId: 3,
    consumerName: "テスト町",
  },
  {
    badgeVcId: 101,
    walletId: 1,
    submitedAt: dateToJtc(faker.date.anytime()),
    submissionEmail: "aaa@example.com",
    consumerId: 4,
    consumerName: "テスト大学連合",
  },
  {
    badgeVcId: 102,
    walletId: 1,
    submitedAt: dateToJtc(faker.date.anytime()),
    submissionEmail: "aaa@example.com",
    consumerId: 1,
    consumerName: "テスト市",
  },
  {
    badgeVcId: 102,
    walletId: 1,
    submitedAt: dateToJtc(faker.date.anytime()),
    submissionEmail: "aaa@example.com",
    consumerId: 3,
    consumerName: "テスト町",
  },
];
