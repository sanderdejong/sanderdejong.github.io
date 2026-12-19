import type { IconName } from "../components/ui/Icon.astro";

export interface ContactChannel {
  id: string;
  name: string;
  icon: IconName;
  href?: string;
  external?: boolean;
  comingSoon?: boolean;
}

export const contactChannels: readonly ContactChannel[] = [
  {
    id: "mail",
    name: "Email",
    icon: "mail",
    href: "mailto:hi@sanderdejong.dev",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    icon: "linkedin",
    href: "https://linkedin.com/in/sanderdejong-",
    external: true,
  },
  {
    id: "github",
    name: "GitHub",
    icon: "github",
    href: "https://github.com/sanderdejong",
    external: true,
  },
  {
    id: "instagram",
    name: "Instagram",
    icon: "instagram",
    comingSoon: true,
  },
];
