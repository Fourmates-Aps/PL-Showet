-- Server-authoritative membership.
--
-- APPLY THIS ONLY AFTER the `revenuecat-webhook` function is deployed & verified AND
-- the client has stopped writing is_member (see services/subscription/syncCustomerInfo).
-- Until then, applying it would break the client's is_member write.
--
-- After this, only roles that bypass RLS / hold column privileges (service_role — used
-- by the webhook) can change is_member. The webhook + mux-token become the source of truth.

revoke update ("is_member") on "public"."profiles" from "authenticated", "anon";
