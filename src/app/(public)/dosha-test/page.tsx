import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Wind, Flame, Droplet } from "lucide-react";
import {
  DoshaIntroListenButton,
  VataGlyph,
  PittaGlyph,
  KaphaGlyph,
} from "@/components/features/dosha/dosha-visuals";
import { SERIF_CLASS } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Free Dosha Test — Discover Your Ayurvedic Constitution",
  description:
    "Take the free 2-minute Vedic dosha test to find out if you're Vata, Pitta, or Kapha — and get personalized recommendations for body, mind, and spirit.",
  openGraph: {
    title: "Free Vedic Dosha Test",
    description:
      "Discover your Ayurvedic dosha in 2 minutes. Vata, Pitta, or Kapha — find out which body-mind type you are.",
    type: "website",
  },
};

const doshas = [
  {
    name: "Vata",
    sanskrit: "वात",
    element: "Air + Space",
    color: "from-cyan-500 to-blue-500",
    icon: Wind,
    trait: "Creative, quick, light",
  },
  {
    name: "Pitta",
    sanskrit: "पित्त",
    element: "Fire + Water",
    color: "from-orange-500 to-red-500",
    icon: Flame,
    trait: "Focused, intense, driven",
  },
  {
    name: "Kapha",
    sanskrit: "कफ",
    element: "Earth + Water",
    color: "from-green-500 to-emerald-500",
    icon: Droplet,
    trait: "Steady, grounded, calm",
  },
];

export default function DoshaTestLandingPage() {
  return (
    <div className="text-[#1a1a1a]">
      {/* Hero — navy band */}
      <section className="relative overflow-hidden bg-[#0F172A] py-16 sm:py-24">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-orange-500/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-block text-[#FF9933] text-xs font-bold uppercase tracking-[0.2em] mb-4">
            Free · 2 minutes · No signup
          </span>
          <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-semibold text-white mb-6 leading-tight ${SERIF_CLASS}`}>
            What is your{" "}
            <span className="bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">
              Vedic Dosha?
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-[#94a3b8] mb-8 max-w-2xl mx-auto">
            12 quick questions reveal your Ayurvedic constitution — Vata, Pitta, or Kapha — and
            the body, mind, and spirit practices most aligned with you.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/dosha-test/quiz"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-orange-700 to-amber-700 text-white font-semibold shadow-lg shadow-orange-500/25 hover:from-orange-800 hover:to-amber-800 transition-all"
            >
              Start the test
              <ArrowRight className="w-4 h-4" />
            </Link>
            <DoshaIntroListenButton />
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FFFEF5]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={`text-2xl sm:text-3xl font-semibold text-[#1a1a1a] mb-2 text-center ${SERIF_CLASS}`}>
            The three Doshas
          </h2>
          <p className="text-center text-[#64748b] mb-10 max-w-2xl mx-auto">
            Ayurveda holds that every person is a unique combination of three doshas. Knowing yours
            shapes what you eat, when you sleep, and how you practice.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {doshas.map((d) => {
              const Glyph =
                d.name === "Vata" ? VataGlyph : d.name === "Pitta" ? PittaGlyph : KaphaGlyph;
              return (
                <div
                  key={d.name}
                  className="p-6 rounded-2xl bg-white border border-[#FF9933]/20 shadow-sm hover:border-orange-500/30 transition-all"
                >
                  <div className="w-16 h-16 mb-4">
                    <Glyph />
                  </div>
                  <div className="text-xs text-site-clay-text mb-1">{d.element}</div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <h3 className="text-xl font-bold text-[#1a1a1a]">{d.name}</h3>
                    <span className="text-site-clay-text text-lg">{d.sanskrit}</span>
                  </div>
                  <p className="text-sm text-[#64748b]">{d.trait}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FFF9F0]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Sparkles className="w-10 h-10 text-site-clay-text mx-auto mb-4" />
          <h2 className={`text-2xl sm:text-3xl font-semibold text-[#1a1a1a] mb-3 ${SERIF_CLASS}`}>
            After the test
          </h2>
          <p className="text-[#64748b] mb-6 max-w-xl mx-auto">
            You&apos;ll get a shareable result with personalized recommendations and the option to
            start the full 48-day Vedic transformation.
          </p>
          <Link
            href="/dosha-test/quiz"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-orange-700 to-amber-700 text-white font-semibold shadow-lg shadow-orange-500/25 hover:from-orange-800 hover:to-amber-800 transition-all"
          >
            Begin
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
