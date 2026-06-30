import { ContactForm } from "@/components/contact/ContactForm";
import { router } from "expo-router";

export default function Contact() {
  const onSuccess = () => {
    router.back();
  };

  return <ContactForm onSuccess={onSuccess} />;
}
