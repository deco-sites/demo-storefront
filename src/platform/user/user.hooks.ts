import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getUserServerFn,
  recoverPasswordServerFn,
  signInServerFn,
  signOutServerFn,
  signUpServerFn,
} from "./user.actions";
import { knownUser, USER_QUERY_KEY, useUserState } from "./user.query";
import type { UserState } from "./user.types";

export { USER_QUERY_KEY };

/** The user, and `status`/`isPending`: while the load is pending the visitor is neither signed in nor out. */
export function useUser() {
  return useUserState(() => getUserServerFn());
}

/** For a click that needs the user: resolves once it is known, waiting for a pending load. */
export function useKnownUser() {
  const qc = useQueryClient();
  return () => knownUser(qc, () => getUserServerFn());
}

export function useSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) => signInServerFn({ data: input }),
    onSuccess: (user: UserState) => {
      qc.setQueryData(USER_QUERY_KEY, user);
    },
  });
}

export function useSignUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      email: string;
      password: string;
      firstName?: string;
      lastName?: string;
    }) => signUpServerFn({ data: input }),
    onSuccess: (user: UserState) => {
      qc.setQueryData(USER_QUERY_KEY, user);
    },
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => signOutServerFn(),
    onSuccess: () => {
      qc.setQueryData(USER_QUERY_KEY, null);
    },
  });
}

export function useRecoverPassword() {
  return useMutation({
    mutationFn: (input: { email: string }) => recoverPasswordServerFn({ data: input }),
  });
}
