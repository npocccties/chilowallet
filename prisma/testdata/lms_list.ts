import { LmsList } from "@prisma/client";

export const lmsListTestData: LmsList[] = [
  {
    lmsId: 1,
    lmsName: "テスト用の Moodle",
    lmsUrl: "https://moodle.example.org",
    ssoEnabled: false,
    lmsAccessToken: "",
    lmsService: "moodle_mobile_app",
  },
  {
    lmsId: 2,
    lmsName: "○○ラーニング",
    lmsUrl: "https://moodle.example.org",
    ssoEnabled: true,
    lmsAccessToken: "test-access-token",
    lmsService: "moodle_mobile_app",
  },
  {
    lmsId: 3,
    lmsName: "BBBラーニング",
    lmsUrl: "https://moodle.example.org",
    ssoEnabled: true,
    lmsAccessToken: "test-access-token",
    lmsService: "moodle_mobile_app",
  },
  {
    lmsId: 4,
    lmsName: "CCC学習",
    lmsUrl: "https://moodle.example.org",
    ssoEnabled: true,
    lmsAccessToken: "test-access-token",
    lmsService: "moodle_mobile_app",
  },
];
