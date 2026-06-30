import { sendPasswordRecoveryEmail as supabaseSendPasswordRecoveryEmail } from "@/supabase/auth/sendPasswordRecoveryEmail"; // eslint-disable-line no-restricted-imports
import { UserSendPasswordRecoveryEmail } from "@/types/User";

export const sendPasswordRecoveryEmail = (credentials: UserSendPasswordRecoveryEmail) =>
  supabaseSendPasswordRecoveryEmail({ email: credentials.email.value });
