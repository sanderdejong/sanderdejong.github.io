import type { IconName } from "../components/ui/Icon.astro";

export interface ContactChannel {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  brandClass: string;
  href?: string;
  external?: boolean;
  comingSoon?: boolean;
}

export const contactChannels: ContactChannel[] = [
  {
    id: "mail",
    name: "Email",
    description: "hi@sanderdejong.dev",
    icon: "mail",
    brandClass: "contact-card--mail",
    href: "mailto:hi@sanderdejong.dev",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    description: "My experience, and a way to connect.",
    icon: "linkedin",
    brandClass: "contact-card--linkedin",
    href: "https://linkedin.com/in/sanderdejong-",
    external: true,
  },
  {
    id: "github",
    name: "GitHub",
    description: "Code I’ve written.",
    icon: "github",
    brandClass: "contact-card--deep",
    href: "https://github.com/sanderdejong",
    external: true,
  },
  {
    id: "instagram",
    name: "Instagram",
    description: "Photos I’ve taken (link coming soon).",
    icon: "instagram",
    brandClass: "contact-card--instagram",
    comingSoon: true,
  },
];
