"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { MEMBER_HOME_HREF } from "./member-ctas";

/**
 * Events lives in the public site layout. A signed-in member who opens it
 * from the app gets a way straight back to Today; anonymous visitors see
 * nothing here (the site header already offers sign-in).
 */
export function MemberReturnLink() {
  const { user, isLoading } = useAuth();
  if (isLoading || !user) return null;
  return (
    <div className="site-wrap pt-4">
      <Link
        href={MEMBER_HOME_HREF}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-site-ink hover:text-site-clay-text"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Today
      </Link>
    </div>
  );
}
