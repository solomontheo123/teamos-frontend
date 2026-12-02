import { createAuthClient } from "better-auth/react";
import { organizationClient } from "better-auth/client/plugins";

import { getPublicApiUrl } from "@/lib/config/public-env";

export const authClient = createAuthClient({
  baseURL: getPublicApiUrl(),
  basePath: "/api/auth",
  plugins: [organizationClient()],
  fetchOptions: {
    credentials: "include",
  },
});

export type TeamOSSession = typeof authClient.$Infer.Session;
