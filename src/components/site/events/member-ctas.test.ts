import { describe, it, expect } from "vitest";
import { eventsCtas, MEMBER_HOME_HREF } from "./member-ctas";
import { SIGNUP_HREF } from "@/components/site/site-nav";

describe("eventsCtas", () => {
  it("offers the free plan to anonymous visitors", () => {
    const ctas = eventsCtas(false);
    expect(ctas[0]).toMatchObject({ href: SIGNUP_HREF, primary: true });
  });

  it("never offers signup to a signed-in member", () => {
    const ctas = eventsCtas(true);
    expect(ctas.some((c) => c.href === SIGNUP_HREF || /signup|free/i.test(c.href + c.label))).toBe(false);
    expect(ctas[0]).toMatchObject({ href: MEMBER_HOME_HREF, primary: true });
  });
});
