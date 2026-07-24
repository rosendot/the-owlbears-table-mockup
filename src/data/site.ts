/** Shared site content — nav, footer, and testimonials appear on every page,
 *  so they live here rather than being repeated per-page. */

export interface NavItem {
  label: string;
  href: string;
}

export const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop/" },
  { label: "Events", href: "/events/" },
  { label: "Play Space", href: "/play-space/" },
  { label: "About", href: "/about/" },
  { label: "Contact", href: "/contact/" },
];

export interface Testimonial {
  quote: string;
  initial: string;
  name: string;
  location: string;
}

export const testimonials: Testimonial[] = [
  {
    quote: "I walked in not knowing anyone and left with a standing D&D group.",
    initial: "P",
    name: "Priya M.",
    location: "Providence",
  },
  {
    quote: "The staff actually teach you the game before you buy it.",
    initial: "M",
    name: "Marcus T.",
    location: "Pawtucket",
  },
  {
    quote: "Best FNM in the state, hands down.",
    initial: "D",
    name: "Dana R.",
    location: "Cranston",
  },
];
