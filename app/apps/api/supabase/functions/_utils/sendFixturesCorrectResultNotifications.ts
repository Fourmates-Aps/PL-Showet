import { TablesInsert } from "../_types/database.types.ts";
import { getFixturesCorrectResultNotificationMessages } from "./getFixturesCorrectResultNotificationMessages.ts";
import { sendNotifications } from "./sendNotifications.ts";

export const sendFixturesCorrectResultNotifications = async (fixtures: TablesInsert<"fixtures_matches">[]) => {
  const messages = await Promise.all(
    fixtures.map(async (fixture) => await getFixturesCorrectResultNotificationMessages(fixture))
  );

  await sendNotifications("fixtures_correct_result", messages.flat());
};