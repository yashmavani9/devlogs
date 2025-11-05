"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  RegisterLink,
  LoginLink,
  LogoutLink,
} from "@kinde-oss/kinde-auth-nextjs/components";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";

export function Navbar() {
  const { user, isLoading } = useKindeBrowserClient();

  if (isLoading)
    return (
      <nav className="py-5 flex items-center justify-between border-b border-gray-200">
        <p>Loading...</p>
      </nav>
    );

  return (
    <nav className="py-5 flex items-center justify-between border-b border-gray-200">
      {/* Left side - logo + links */}
      <div className="flex items-center gap-6">
        <Link href="/">
          <h1 className="text-3xl font-semibold">
            Dev<span className="text-blue-500">Logs</span>
          </h1>
        </Link>

        <div className="hidden sm:flex items-center gap-6">
          <Link
            href="/explore"
            className="text-sm font-medium hover:text-blue-500 transition-colors"
          >
            Explore
          </Link>

          {user && (
            <>
              <Link
                href="/dashboard"
                className="text-sm font-medium hover:text-blue-500 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/profile"
                className="text-sm font-medium hover:text-blue-500 transition-colors"
              >
                Profile
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Right side - login/logout buttons */}
      {user ? (
        <div className="flex items-center gap-4">
          {user.picture && (
            <img
              src={user.picture}
              alt={user.given_name || "User"}
              className="w-8 h-8 rounded-full"
            />
          )}
          <p className="text-sm font-medium hidden sm:block">
            {user.email || user.given_name}
          </p>
          <LogoutLink
            className={buttonVariants({ variant: "secondary" })}
          >
            Logout
          </LogoutLink>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <LoginLink className={buttonVariants()}>Login</LoginLink>
          <RegisterLink
            className={buttonVariants({ variant: "secondary" })}
            postLoginRedirectURL="/onboard"
          >
            Sign up
          </RegisterLink>
        </div>
      )}
    </nav>
  );
}
