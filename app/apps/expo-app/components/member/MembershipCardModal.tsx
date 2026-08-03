import { Profile } from "@/types/Profile";

interface MembershipCardModalProps {
  visible: boolean;
  onClose: () => void;
  profile: Profile;
}

// Native stub — the pop-up is a web dashboard feature; native has no caller.
export const MembershipCardModal = (_props: MembershipCardModalProps) => null;
