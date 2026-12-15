export interface NavItem {
  href: string;
  hash: string;
  label: string;
}

export const navItems: NavItem[] = [
  { href: "/#home", hash: "#home", label: "Home" },
  { href: "/#about", hash: "#about", label: "About" },
  { href: "/#projects", hash: "#projects", label: "Projects" },
  { href: "/#photography", hash: "#photography", label: "Photography" },
  { href: "/#stats", hash: "#stats", label: "Stats" },
  { href: "/#contact", hash: "#contact", label: "Contact" },
];

export const sectionLabels: Record<string, string> = Object.fromEntries(
  navItems.map((item) => [item.hash, item.label]),
);
