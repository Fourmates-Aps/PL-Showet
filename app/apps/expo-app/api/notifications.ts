import { supabase } from "@/supabase/client";
import { Notification } from "@/types/Notifications";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Enums, Tables } from "auth/supabase/database.types";
import { queryClient } from "./client";
import { useUserProfileId } from "./profile";

export const useNotifications = () => {
  const user_id = useUserProfileId();

  return useQuery({
    enabled: !!user_id,
    queryKey: ["notifications", user_id],
    queryFn: async () => {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user_id!)
        .single()
        .throwOnError();

      return data;
    },
  });
};

export const useUpdateNoficationSettings = () => {
  const user_id = useUserProfileId();

  return useMutation({
    mutationFn: async (settings: Partial<Notification>) => {
      if (!user_id) throw new Error("No user id");

      return await supabase
        .from("notifications")
        .update(settings)
        .eq("user_id", user_id);
    },
    onMutate: async (data) => {
      if (!user_id) return;

      queryClient.cancelQueries({ queryKey: ["notifications", user_id] });

      queryClient.setQueryData(["notifications", user_id], (draft: Tables<"notifications">) => {

        if (!draft) return;

        return { ...draft, ...data };
      });
    }
  });
};


export type UpdateExpoPushTokensProps = {
  method: Enums<"push_token_method">;
  token: string;
};

export const useUpdateExpoPushTokens = () => {
  const user_id = useUserProfileId();

  return useMutation({
    mutationFn: async ({ method, token }: UpdateExpoPushTokensProps) => {
      if (!user_id) throw new Error("No user id");

      const { data, error } = await supabase.rpc("update_expo_push_token", {
        _user_id: user_id,
        _token: token,
        _method: method,
      });

      if (error) throw error;

      return data;
    },
    onSuccess: () => {
      if (!user_id) return;
      queryClient.invalidateQueries({ queryKey: ["notifications", user_id] });
    },
  });
};
