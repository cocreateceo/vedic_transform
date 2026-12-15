import { pageMetadata } from "@/lib/seo";
import { NewsletterSignup } from "@/components/features/newsletter-signup";
import { EventsListing } from "@/components/site/events/events-listing";
import { MemberReturnLink } from "@/components/site/events/member-return-link";

export const metadata = pageMetadata({
  title: "Events — live 10x Vedic cohorts and classes",
  description:
    "Upcoming and past live 10x Vedic cohorts. Dates, fees and registration for live cohorts and classes, plus the record of past cohorts.",
  path: "/events",
});

export default function EventsPage() {
  return (
    <div className="pb-16">
      <MemberReturnLink />
      <section className="site-wrap pt-6">
        <div className="relative isolate overflow-hidden rounded-md bg-site-navy text-[#fff9eb]">
          <picture className="absolute inset-0 -z-20">
            <source media="(max-width: 600px)" srcSet="/images/site/community-space-mobile.webp" />
            <img
              src="/images/site/community-space-960.webp"
              srcSet="/images/site/community-space-640.webp 640w, /images/site/community-space-960.webp 960w, /images/site/community-space-1600.webp 1600w"
              sizes="100vw"
              width={1600}
              height={900}
              alt=""
              className="h-full w-full object-cover"
            />
          </picture>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#102521f2] via-[#152721cc] to-[#14262040]" />
          <div className="max-w-xl px-6 py-14 sm:px-14 sm:py-20">
            <p className="site-eyebrow !text-[#f2d29f]">Events</p>
            <h1 className="site-display mt-2 text-[clamp(40px,5vw,64px)]">Practice together.</h1>
            <p className="mt-4 text-lg leading-relaxed text-[#f9f4e8]">
              Live cohorts walk the 48-day Mandala as a group, with live
              sessions and weekly Q&amp;A.
            </p>
          </div>
        </div>
      </section>

      {/* Listing comes from the LiveEvents table (GET /events), edited in
          Admin → Events. */}
      <EventsListing
        interest={
          <NewsletterSignup
            source="events"
            variant="light"
            title="Hear when the next cohort opens"
            blurb="Join the Weekly Sankalpa letter. New live dates are announced there first."
            successText="You're on the list. We'll write when the next cohort opens."
          />
        }
      />
    </div>
  );
}
