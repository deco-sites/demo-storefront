import type { ReactNode } from "react";
import type { UserStatus } from "../../platform/user/user.query";

/**
 * The account page's gate: a spinner while the user is pending (never "not signed in" for a visitor
 * whose user is still loading), `signedOut` once known to be signed out, the account otherwise.
 */
export default function AccountGate({
  status,
  signedOut,
  children,
}: {
  status: UserStatus;
  signedOut: ReactNode;
  children: ReactNode;
}) {
  if (status === "pending") {
    return (
      <main
        id="main-content"
        className="min-h-[60vh] flex items-center justify-center"
        aria-busy="true"
      >
        <span className="loading loading-spinner loading-lg" />
      </main>
    );
  }
  return <>{status === "signed-in" ? children : signedOut}</>;
}
