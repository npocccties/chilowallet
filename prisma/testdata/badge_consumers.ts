import { BadgeConsumer } from "@prisma/client";

export const badgeConsumerTestData: BadgeConsumer[] = [
  {
    consumerId: 1,
    consumerName: "テスト市",
    cabinetUrl: "https://cabinet1.example.org",
  },
  {
    consumerId: 2,
    consumerName: "テスト県",
    cabinetUrl: "https://cabinet2.example.org",
  },
  {
    consumerId: 3,
    consumerName: "テスト町",
    cabinetUrl: "https://cabinet3.example.org",
  },
  {
    consumerId: 4,
    consumerName: "テスト大学連合",
    cabinetUrl: "https://cabinet4.example.org",
  },
  {
    consumerId: 5,
    consumerName: "テスト市教育委員会",
    cabinetUrl: "https://cabinet5.example.org",
  },
];
