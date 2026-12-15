import { SIGNUP_HREF, TRY_PRACTICE_HREF } from "@/components/site/site-nav";

export const MEMBER_HOME_HREF = "/dashboard/";

export interface EventsCta {
  href: string;
  label: string;
  primary: boolean;
}

/**
 * Calls to action under "Upcoming" when no live dates are confirmed.
 * Anonymous visitors are offered the free plan; a signed-in member already
 * has it, so they get their own plan back instead of a signup link.
 * "Signed in" matches the site header: any user in the auth context
 * (a /demo preview included), once auth has finished loading.
 */
export function eventsCtas(signedIn: boolean): EventsCta[] {
  if (signedIn) {
    return [
      { href: MEMBER_HOME_HREF, label: "Continue your 48-day plan", primary: true },
      { href: "/sessions/", label: "Open your practices", primary: false },
    ];
  }
  return [
    { href: SIGNUP_HREF, label: "Start the free 48-day plan", primary: true },
    { href: TRY_PRACTICE_HREF, label: "Try a 5-minute meditation", primary: false },
  ];
}
