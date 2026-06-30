# Expo Push Notifications for Supabase Edge Functions

A DRY (Don't Repeat Yourself) utility module for sending Expo push notifications in Supabase Edge Functions, following the [expo-server-sdk-node](https://github.com/expo/expo-server-sdk-node) documentation.

## Features

- ✅ Token validation
- ✅ Automatic message chunking (100 messages per batch)
- ✅ Batch sending with error handling
- ✅ Receipt checking for delivery status
- ✅ TypeScript support
- ✅ Deno-compatible (uses fetch API directly)

## Usage

### Basic Example

```typescript
import {
  sendNotificationsToTokens,
  type ExpoPushMessage,
} from "../../_utils/expoNotifications.ts";

// Get your push tokens from wherever they're stored
const pushTokens = ["ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"];

// Construct the notification message
const message: Omit<ExpoPushMessage, "to"> = {
  sound: "default",
  title: "Hello!",
  body: "This is a test notification",
  data: { withSome: "data" },
};

// Send notifications
const tickets = await sendNotificationsToTokens(
  pushTokens,
  message,
  Deno.env.get("EXPO_ACCESS_TOKEN") // Optional
);

// Check results
const successCount = tickets.filter((t) => t.status === "ok").length;
console.log(`Sent ${successCount} notifications`);
```

### With Receipt Checking

```typescript
import { sendNotificationsWithReceipts } from "../../_utils/expoNotifications.ts";

const result = await sendNotificationsWithReceipts(
  pushTokens,
  message,
  {
    accessToken: Deno.env.get("EXPO_ACCESS_TOKEN"),
    checkReceipts: true,
    receiptDelayMs: 5000, // Wait 5 seconds before checking
  }
);

// Handle errors from receipts
if (result.errors && result.errors.length > 0) {
  result.errors.forEach((error) => {
    if (error.details?.error === "DeviceNotRegistered") {
      // Remove invalid tokens from your database
      console.log(`Invalid token: ${error.receiptId}`);
    }
  });
}
```

### Complete Edge Function Example

```typescript
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { res } from "../../_utils/res.ts";
import {
  sendNotificationsToTokens,
  type ExpoPushMessage,
} from "../../_utils/expoNotifications.ts";
import { fetchPushTokensForNotification } from "../../_utils/pushTokens.ts";

Deno.serve(async (req) => {
  try {
    const { content_id, title, description } = await req.json();

    // Fetch push tokens for users who have enabled this notification type
    const pushTokens = await fetchPushTokensForNotification("new_episode");

    if (pushTokens.length === 0) {
      return res.success(JSON.stringify({ message: "No users to notify" }));
    }

    // Construct notification message
    const message: Omit<ExpoPushMessage, "to"> = {
      sound: "default",
      title: title || "New Episode Available",
      body: description || "Check out the latest episode!",
      data: {
        type: "new_episode",
        content_id,
      },
    };

    // Send notifications
    const tickets = await sendNotificationsToTokens(
      pushTokens,
      message,
      Deno.env.get("EXPO_ACCESS_TOKEN")
    );

    const successCount = tickets.filter((t) => t.status === "ok").length;

    return res.success(
      JSON.stringify({
        sent: successCount,
        total: pushTokens.length,
      })
    );
  } catch (error) {
    return res.error(error instanceof Error ? error : new Error("Unknown error"));
  }
});
```

## API Reference

### Core Functions

#### `sendNotificationsToTokens(pushTokens, message, accessToken?)`

Sends push notifications to multiple tokens with automatic chunking.

- **pushTokens**: `string[]` - Array of Expo push tokens
- **message**: `Omit<ExpoPushMessage, "to">` - Notification message payload
- **accessToken**: `string?` - Optional Expo access token for push security
- **Returns**: `Promise<ExpoPushTicket[]>` - Array of tickets

#### `sendNotificationsWithReceipts(pushTokens, message, options?)`

Complete workflow: sends notifications and optionally checks receipts.

- **pushTokens**: `string[]` - Array of Expo push tokens
- **message**: `Omit<ExpoPushMessage, "to">` - Notification message payload
- **options**: Object with:
  - `accessToken?`: `string` - Optional Expo access token
  - `checkReceipts?`: `boolean` - Whether to check receipts (default: false)
  - `receiptDelayMs?`: `number` - Delay before checking receipts (default: 5000)
- **Returns**: Object with `tickets`, `receipts?`, and `errors?`

#### `isExpoPushToken(token)`

Validates if a string is a valid Expo push token.

#### `chunkPushNotifications(messages)`

Chunks an array of messages into batches of 100.

#### `chunkPushNotificationReceiptIds(receiptIds)`

Chunks an array of receipt IDs into batches of 100.

#### `sendPushNotificationsAsync(messages, accessToken?)`

Low-level function to send messages to Expo API.

#### `getPushNotificationReceiptsAsync(receiptIds, accessToken?)`

Low-level function to retrieve receipts from Expo API.

#### `extractReceiptIds(tickets)`

Extracts receipt IDs from tickets.

#### `processReceiptErrors(receipts)`

Processes receipts and returns array of errors.

## Message Format

```typescript
type ExpoPushMessage = {
  to: string; // Auto-added by sendNotificationsToTokens
  sound?: "default" | null;
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
  badge?: number;
  channelId?: string;
  priority?: "default" | "normal" | "high";
  ttl?: number;
  expiration?: number;
  sticky?: boolean;
  categoryId?: string;
  mutableContent?: boolean;
  subtitle?: string;
  richContent?: {
    image?: string;
  };
};
```

## Error Handling

Common error codes from Expo:

- **DeviceNotRegistered**: The device token is no longer valid (remove from database)
- **MessageTooBig**: The notification payload exceeds size limits
- **MessageRateExceeded**: Too many messages sent to this device
- **InvalidCredentials**: The Expo access token is invalid

## Environment Variables

- `EXPO_ACCESS_TOKEN` (optional): Your Expo access token for push security

## Setting Up Push Tokens Database

The `pushTokens.ts` utility provides template functions that you need to adapt based on your schema. Update these functions to match your database structure:

```typescript
// Example: If tokens are stored in a user_devices table
export async function fetchPushTokensForNotification(
  notificationType: string
): Promise<string[]> {
  const { data } = await supabaseAdmin
    .from("user_devices")
    .select("push_token, user_id")
    .eq("enabled", true)
    .not("push_token", "is", null);

  // Filter by notification preferences
  const userIds = data.map((row) => row.user_id);
  const { data: notificationPrefs } = await supabaseAdmin
    .from("notifications")
    .select("user_id")
    .in("user_id", userIds)
    .eq(notificationType, true);

  const enabledUserIds = new Set(
    notificationPrefs?.map((pref) => pref.user_id) || []
  );

  return data
    .filter((row) => enabledUserIds.has(row.user_id))
    .map((row) => row.push_token)
    .filter((token): token is string => token !== null && token !== "");
}
```

## See Also

- [Expo Push Notification Documentation](https://docs.expo.dev/push-notifications/overview/)
- [expo-server-sdk-node](https://github.com/expo/expo-server-sdk-node)
