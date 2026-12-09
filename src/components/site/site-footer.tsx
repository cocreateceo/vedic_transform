import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/config/site.config";
import { NewsletterSignup } from "@/components/features/newsletter-signup";

const COLUMNS = [
  {
    title: "Program",
    links: [
      { href: "/how-it-works/", label: "How the 48 days work" },
      { href: "/pillars-overview/", label: "The 11 pillars" },
      { href: "/about/", label: "Mission and founder" },
    ],
  },
  {
    title: "Practice",
    links: [
      { href: "/practice/meditation/", label: "Try a 5-minute meditation" },
      { href: "/practice/", label: "All practices" },
      { href: "/dosha-test/", label: "Dosha quiz" },
      { href: "/panchang/", label: "Daily Panchang" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/learn/", label: "Free course" },
      { href: "/blog/", label: "Articles" },
      { href: "/events/", label: "Events" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/faq/", label: "FAQ" },
      { href: "/contact/", label: "Contact" },
      { href: "/privacy/", label: "Privacy" },
      { href: "/terms/", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-site-navy text-[#e9e4d6]">
      <div className="site-wrap grid gap-12 py-14 lg:grid-cols-[1.1fr_2fr]">
        <div className="max-w-sm">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Image src="/images/logo.jpg" alt="" width={36} height={36} className="rounded-full" />
            <span className="font-[family-name:var(--font-site-serif)] text-2xl text-white">10X Vedic</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-[#c9c6b8]">
            A daily Vedic practice for body, mind and spirit, guided across a 48-day Mandala.
          </p>
          <div className="mt-6">
            <NewsletterSignup source="footer" variant="dark" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#f2d29f]">{col.title}</h2>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-[#e9e4d6] hover:text-white hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="site-wrap flex flex-col gap-3 py-6 text-xs text-[#c9c6b8] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} 10X Vedic. All rights reserved.</p>
          {siteConfig.social?.youtube && (
            <a href={siteConfig.social.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
              YouTube<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
