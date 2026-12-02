"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getCurrentUserMemberships,
  type CurrentUserMembership,
} from "@/features/workspace-access/api/get-current-user-memberships";

type MembershipState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; memberships: CurrentUserMembership[] }
  | { status: "error" };

async function loadMembershipsWithOneRetry(
  signal: AbortSignal,
): Promise<CurrentUserMembership[]> {
  try {
    return await getCurrentUserMemberships(signal);
  } catch (error) {
    if (signal.aborted) {
      throw error;
    }

    return getCurrentUserMemberships(signal);
  }
}

export function useCurrentUserMemberships() {
  const [requestNumber, setRequestNumber] = useState(0);
  const [state, setState] = useState<MembershipState>({ status: "idle" });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      try {
        const memberships = await loadMembershipsWithOneRetry(
          controller.signal,
        );

        if (active) {
          setState({ status: "success", memberships });
        }
      } catch {
        if (active && !controller.signal.aborted) {
          setState({ status: "error" });
        }
      }
    }

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [requestNumber]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setRequestNumber((current) => current + 1);
  }, []);

  return { state, retry };
}
