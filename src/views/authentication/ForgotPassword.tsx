import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeToggle from "@/components/ui/theme-toggle";
import { FORGOT_PASSWORD } from "@/graphql/magazine-operations";
import { useMutation } from "@apollo/client/react";
import { ADMIN_BRAND } from "@/lib/brand";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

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

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitted, setSubmitted] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [forgotPassword, { loading }] = useMutation(FORGOT_PASSWORD);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);

    const trimmed = email.trim();
    if (!trimmed) {
      setError("Email is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address");
      return;
    }

    try {
      const { data } = await forgotPassword({
        variables: { email: trimmed.toLowerCase() },
      });
      const result = (
        data as {
          forgotPassword?: { success?: boolean; message?: string };
        }
      )?.forgotPassword;
      setSuccessMessage(
        result?.message ||
          "If an account exists for that email, we sent password reset instructions.",
      );
      setSubmitted(true);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to send reset instructions. Please try again.",
        ),
      );
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:w-[42%]">
        <div className="absolute inset-0 bg-[var(--spark-sidebar-bg)]" />
        <div
          className="sidebar-map-bg absolute inset-0 opacity-[0.14]"
          aria-hidden
        />
        <div className="absolute inset-0 bg-[var(--spark-sidebar-bg)]/80" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--spark-gold)] font-heading text-lg font-bold text-[var(--brand-navy)] shadow-brand">
              {ADMIN_BRAND.mark}
            </div>
            <div>
              <div className="font-heading text-xl font-semibold tracking-tight">
                {ADMIN_BRAND.name}
              </div>
              <div className="text-xs uppercase tracking-[0.14em] text-white/55">
                {ADMIN_BRAND.subtitle}
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <h2 className="font-heading text-3xl font-semibold leading-tight tracking-tight text-white">
            Reset your password securely.
          </h2>
          <p className="text-sm leading-relaxed text-white/70">
            Enter the email on your account and we&apos;ll send a one-time link
            to choose a new password.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/40">
          © {new Date().getFullYear()} መልሕቅ · ጎተራ ሙሉ ወንጌል ወጣቶች
        </p>
      </aside>

      <div className="relative flex flex-1 flex-col justify-center px-6 py-10 sm:px-10 lg:px-16">
        <div className="absolute right-4 top-4 z-10">
          <ThemeToggle variant="icon" />
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--spark-gold)] font-heading text-base font-bold text-[var(--brand-navy)]">
              {ADMIN_BRAND.mark}
            </div>
            <div>
              <div className="font-heading text-lg font-semibold text-foreground">
                {ADMIN_BRAND.name}
              </div>
              <div className="text-xs text-muted-foreground">
                {ADMIN_BRAND.subtitle}
              </div>
            </div>
          </div>

          {submitted ? (
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--spark-gold)] font-heading text-lg font-bold text-[var(--brand-navy)] shadow-brand">
                {ADMIN_BRAND.mark}
              </div>
              <CheckCircle2 className="mx-auto h-10 w-10 text-green-600" />
              <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-[var(--heading-color)]">
                Check your email
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">
                {successMessage}
              </p>
              <Button asChild className="mt-8">
                <Link to="/auth/login">Back to sign in</Link>
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-[var(--heading-color)] sm:text-3xl">
                Forgot password
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                We&apos;ll email you a link to reset your password
              </p>

              {error && (
                <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                  <p className="text-center text-sm text-destructive">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(undefined);
                      }}
                      className={`h-11 rounded-md pl-10 ${
                        error ? "border-destructive" : ""
                      }`}
                      disabled={loading}
                      autoComplete="email"
                      autoFocus
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full rounded-md shadow-brand hover:-translate-y-0.5"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Sending...</span>
                    </div>
                  ) : (
                    "Send reset link"
                  )}
                </Button>
              </form>

              <p className="mt-6 text-center">
                <Link
                  to="/auth/login"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
