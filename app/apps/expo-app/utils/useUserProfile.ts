import { useUserProfile } from "@/api/profile";
import { isMember } from "./isMember";

export const useIsMember = () => {
  const { data } = useUserProfile();

  return isMember(data);
};
