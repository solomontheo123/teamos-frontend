import { authClient } from "@/lib/auth/auth-client";

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
};

export type SignInInput = {
  email: string;
  password: string;
};

export async function signUpEmail(input: SignUpInput) {
  return authClient.signUp.email({
    name: input.name,
    email: input.email,
    password: input.password,
  });
}

export async function signInEmail(input: SignInInput) {
  return authClient.signIn.email({
    email: input.email,
    password: input.password,
  });
}

export async function signOut() {
  return authClient.signOut();
}

export async function getSession() {
  return authClient.getSession();
}

export async function verifyEmail(token: string) {
  return authClient.verifyEmail({
    query: {
      token,
    },
  });
}

export async function sendVerificationEmail(email: string) {
  return authClient.sendVerificationEmail({
    email,
  });
}
