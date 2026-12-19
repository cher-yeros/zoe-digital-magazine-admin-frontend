import { Button } from "@/components/ui/button";
import { VERIFY_EMAIL } from "@/graphql/magazine-operations";
import { useMutation } from "@apollo/client/react";
import { ADMIN_BRAND } from "@/lib/brand";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

type VerifyState = "loading" | "success" | "error";

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as {
    graphQLErrors?: Array<{ message?: string }>;
    message?: string;
  };
  if (Array.isArray(err?.graphQLErrors) && err.graphQLErrors[0]?.message) {
    return err.graphQLErrors[0].message;
  }
  if (typeof err?.message === "string") return err.message;
  return fallback;
}

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [state, setState] = useState<VerifyState>(token ? "loading" : "error");
  const [message, setMessage] = useState(
    token ? "Verifying your email..." : "Missing verification token.",
  );
  const [verifyEmail] = useMutation(VERIFY_EMAIL);
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;

    (async () => {
      try {
        const { data } = await verifyEmail({ variables: { token } });
        const result = (
          data as { verifyEmail?: { success?: boolean; message?: string } }
        )?.verifyEmail;
        setState("success");
        setMessage(
          result?.message ||
            "Email verified successfully. You can now sign in.",
        );
      } catch (error) {
        setState("error");
        setMessage(
          getErrorMessage(error, "Invalid or expired verification link."),
        );
      }
    })();
  }, [token, verifyEmail]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--spark-gold)] font-heading text-lg font-bold text-[var(--brand-navy)] shadow-brand">
          {ADMIN_BRAND.mark}
        </div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Email verification
        </h1>

        <div className="mt-8 flex flex-col items-center gap-4">
          {state === "loading" && (
            <>
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">{message}</p>
            </>
          )}
          {state === "success" && (
            <>
              <CheckCircle2 className="h-10 w-10 text-green-600" />
              <p className="text-sm text-muted-foreground">{message}</p>
              <Button asChild className="mt-2">
                <Link to="/auth/login">Continue to sign in</Link>
              </Button>
            </>
          )}
          {state === "error" && (
            <>
              <XCircle className="h-10 w-10 text-destructive" />
              <p className="text-sm text-muted-foreground">{message}</p>
              <Button asChild variant="outline" className="mt-2">
                <Link to="/auth/login">Back to sign in</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
