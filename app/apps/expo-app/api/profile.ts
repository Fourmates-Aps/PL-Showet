import { supabase } from "@/supabase/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "./client";
import { Follower, Profile } from "@/types/Profile";
import { useSelector } from "@/redux";
import { userSelectors } from "@/redux/user.slice";

const getProfile = async (id?: string | null): Promise<Profile> => {
  if (!id) {
    throw new Error("No id");
  }

  const { data: { following, followers, ...profile } } = await supabase
    .from("profiles")
    .select('*, following:follows!follower_id(count), followers:follows!following_id(count)')
    .eq("id", id)
    .single()
    .throwOnError();

  return {
    ...profile,
    following: following?.[0]?.count ?? 0,
    followers: followers?.[0]?.count ?? 0,
  };
}

export const useProfile = (id?: string | null) => {
  return useQuery({
    queryKey: ["profile", id],
    enabled: !!id,
    queryFn: async () => await getProfile(id),
  });
};

export const useFollowing = (id?: string | null) => {
  return useQuery({
    queryKey: ["following", id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase
        .from("follows")
        .select("created_at, profile:profiles!follows_following_id_fkey(*)")
        .eq("follower_id", id!)
        .throwOnError();

      return data;
    },
  });
};

export const useFollowers = (id?: string | null) => {
  return useQuery({
    queryKey: ["followers", id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase
        .from("follows")
        .select("created_at, profile:profiles!follows_follower_id_fkey(*)")
        .eq("following_id", id!)
        .throwOnError();

      return data;
    },
  });
};

export const useFollowProfile = (profile: Profile | null | undefined) => {
  const { data: user } = useUserProfile();

  return useMutation({
    mutationFn: async () => {
      if (!profile || !user) throw new Error("No profile id");

      return await supabase
        .from("follows")
        .insert({ following_id: profile.id });
    },
    onMutate: async () => {
      if (!profile || !user) return;

      queryClient.cancelQueries({ queryKey: ["following", user.id] });
      queryClient.cancelQueries({ queryKey: ["followers", profile.id] });
      queryClient.cancelQueries({ queryKey: ["profile", profile.id] });
      queryClient.cancelQueries({ queryKey: ["profile", user.id] });

      queryClient.setQueryData(["following", user.id], (draft: Follower[] | undefined) => {
        if (!draft) return;

        const follower: Follower = {
          created_at: new Date().toISOString(),
          profile,
        };

        draft.push(follower);
      });

      queryClient.setQueryData(["followers", profile.id], (draft: Follower[] | undefined = []) => {
        const follower: Follower = {
          created_at: new Date().toISOString(),
          profile: user,
        };

        draft.push(follower);
      });

      queryClient.setQueryData(["profile", user.id], (draft: Profile | undefined) => {
        if (!draft) return;
        return { ...draft, following: draft.following + 1 };
      });
      
      queryClient.setQueryData(["profile", profile.id], (draft: Profile | undefined) => {
        if (!draft) return;
        return { ...draft, followers: draft.followers + 1 };
      });
    }
  });
};

export const useUnfollowProfile = (profile: Profile | null | undefined) => {
  const { data: user } = useUserProfile();

  return useMutation({
    mutationFn: async () => {
      if (!profile || !user) {
        throw new Error("No profile");
      }

      return await supabase
        .from("follows")
        .delete()
        .match({ following_id: profile.id, follower_id: user.id });
    },
    onSettled: () => {
      if (!profile || !user) return;

      queryClient.cancelQueries({ queryKey: ["following", user.id] });
      queryClient.cancelQueries({ queryKey: ["followers", profile.id] });
      queryClient.cancelQueries({ queryKey: ["profile", profile.id] });
      queryClient.cancelQueries({ queryKey: ["profile", user.id] });

      /* Remove profile from users followers list */
      queryClient.setQueryData(["following", user.id], (draft: Follower[] | undefined) => {
        if (!draft) return;

        const index = draft.findIndex((f) => f.profile.id === profile.id);
        
        if (index === -1) return draft;

        draft.splice(index, 1);
      });

      queryClient.setQueryData(["followers", profile.id], (draft: Follower[] | undefined) => {
        if (!draft) return;

        const index = draft.findIndex((f) => f.profile.id === user.id);

        if (index === -1) return draft;

        draft.splice(index, 1);
      });

      queryClient.setQueryData(["profile", user.id], (draft: Profile | undefined) => {
        if (!draft) return;
        return { ...draft, following: draft.following - 1 };
      });
      
      queryClient.setQueryData(["profile", profile.id], (draft: Profile | undefined) => {
        if (!draft) return;
        return { ...draft, followers: draft.followers - 1 };
      });
    }
  });
};

export const useUserProfile = () => {
  const id = useUserProfileId();
  const response = useProfile(id);

  return response;
};

export const useUserProfileId = () => {
  const id = useSelector(userSelectors.selectUserId);

  return id;
};

export const useUpdateUserProfile = () => {
  const { data: user } = useUserProfile();
  
  const mutation = useMutation({
    mutationFn: async (data: Partial<Profile>) => {

      if (!user) {
        throw new Error("No profile");
      }

      return await supabase
        .from("profiles")
        .update(data)
        .eq("id", user.id)
        .throwOnError();
    },
    onSettled: (data, error, variables) => {
      if (!user) return;

      // queryClient.cancelQueries({ queryKey: ['profile', user.id] });

      // /* Remove profile from followers list */
      // queryClient.setQueryData(['profile', user.id], (draft: Profile | undefined) => {
      //   if (!draft) return;

      //   return { ...draft, ...profile };

      //   return draft;
      // });

      queryClient.invalidateQueries({ queryKey: ['profile', user.id] })
    }
  });

  return mutation;
};
