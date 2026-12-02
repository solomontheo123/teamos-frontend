"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/auth/use-session";
import { useCurrentUserMemberships } from "@/features/workspace-access/hooks/use-current-user-memberships";

type AccessGuardProps = {
  children: ReactNode;
  mode: "workspace" | "onboarding";
};

type AccessStateProps = {
  title: string;
  message: string;
  role?: "status" | "alert";
  retry?: {
    label: string;
    onClick: () => void;
  };
};

function AccessState({
  title,
  message,
  role = "status",
  retry,
}: AccessStateProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-lg rounded-2xl border border-foreground/10 bg-background p-8 shadow-sm">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p
          className="mt-3 text-sm leading-6 text-foreground/70"
          role={role}
          aria-live={role === "alert" ? "assertive" : "polite"}
        >
          {message}
        </p>
        {retry ? (
          <button
            className="mt-6 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2"
            type="button"
            onClick={retry.onClick}
          >
            {retry.label}
          </button>
        ) : null}
      </section>
    </main>
  );
}

function WorkspaceMembershipGate({ children }: { children: ReactNode }) {
  const { state, retry } = useCurrentUserMemberships();

  if (state.status === "idle" || state.status === "loading") {
    return (
      <AccessState
        title="Checking workspace access"
        message="Confirming your workspace memberships."
      />
    );
  }

  if (state.status === "error") {
    return (
      <AccessState
        title="Workspace access could not be confirmed"
        message="Your workspace remains hidden until your memberships can be checked."
        role="alert"
        retry={{ label: "Retry membership check", onClick: retry }}
      />
    );
  }

  if (state.memberships.length === 0) {
    return (
      <AccessState
        title="No workspace memberships"
        message="This account does not have a confirmed workspace membership. Workspace access is blocked."
      />
    );
  }

  return children;
}

export function AccessGuard({ children, mode }: AccessGuardProps) {
  const router = useRouter();
  const {
    data: session,
    isPending,
    isRefetching,
    error,
    refetch,
  } = useSession();
  const [isForegroundRevalidating, setIsForegroundRevalidating] =
    useState(false);
  const [foregroundRevalidationFailed, setForegroundRevalidationFailed] =
    useState(false);
  const revalidationInFlight = useRef(false);
  const isMounted = useRef(false);

  const revalidateSession = useCallback(() => {
    if (revalidationInFlight.current) {
      return;
    }

    revalidationInFlight.current = true;
    setIsForegroundRevalidating(true);
    setForegroundRevalidationFailed(false);

    void Promise.resolve()
      .then(() => refetch())
      .then(
        () => {
          if (isMounted.current) {
            setForegroundRevalidationFailed(false);
          }
        },
        () => {
          if (isMounted.current) {
            setForegroundRevalidationFailed(true);
          }
        },
      )
      .finally(() => {
        revalidationInFlight.current = false;
        if (isMounted.current) {
          setIsForegroundRevalidating(false);
        }
      });
  }, [refetch]);

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        revalidateSession();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [revalidateSession]);

  const isSessionPending =
    isPending || isRefetching || isForegroundRevalidating;
  const hasSessionError = Boolean(error) || foregroundRevalidationFailed;
  const emailVerified = session?.user?.emailVerified;

  useEffect(() => {
    if (
      !isSessionPending &&
      !hasSessionError &&
      emailVerified === false
    ) {
      router.replace("/verify-email");
    }
  }, [emailVerified, hasSessionError, isSessionPending, router]);

  if (isSessionPending) {
    return (
      <AccessState
        title="Checking your session"
        message="Please wait while we confirm your access."
      />
    );
  }

  if (hasSessionError) {
    return (
      <AccessState
        title="Your session could not be confirmed"
        message="Protected content remains hidden until your session can be checked."
        role="alert"
        retry={{ label: "Retry session check", onClick: revalidateSession }}
      />
    );
  }

  if (session === null) {
    return (
      <AccessState
        title="Sign in to continue"
        message="No active session was returned. Protected content remains hidden."
      />
    );
  }

  if (!session) {
    return (
      <AccessState
        title="Your session could not be confirmed"
        message="The session response was missing. Protected content remains hidden."
        role="alert"
        retry={{ label: "Retry session check", onClick: revalidateSession }}
      />
    );
  }

  if (typeof emailVerified !== "boolean") {
    return (
      <AccessState
        title="Your session could not be confirmed"
        message="The session did not include the documented email verification status."
        role="alert"
        retry={{ label: "Retry session check", onClick: revalidateSession }}
      />
    );
  }

  if (!emailVerified) {
    return (
      <AccessState
        title="Email verification required"
        message="Redirecting you to verify your email."
      />
    );
  }

  if (mode === "onboarding") {
    return children;
  }

  return <WorkspaceMembershipGate>{children}</WorkspaceMembershipGate>;
}
