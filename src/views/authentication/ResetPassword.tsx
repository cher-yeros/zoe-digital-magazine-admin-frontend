import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeToggle from "@/components/ui/theme-toggle";
import { RESET_PASSWORD } from "@/graphql/magazine-operations";
import { useMutation } from "@apollo/client/react";
import { ADMIN_BRAND } from "@/lib/brand";
import { CheckCircle2, Eye, EyeOff, Lock, XCircle } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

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

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<{
    password?: string;
    confirmPassword?: string;
    general?: string;
  }>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resetPassword, { loading }] = useMutation(RESET_PASSWORD);

  const validate = () => {
    const next: typeof errors = {};
    if (!password) {
      next.password = "Password is required";
    } else if (password.length < 6) {
      next.password = "Password must be at least 6 characters";
    }
    if (!confirmPassword) {
      next.confirmPassword = "Please confirm your password";
    } else if (password !== confirmPassword) {
      next.confirmPassword = "Passwords do not match";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!validate()) return;

    setErrors({});
    try {
      const { data } = await resetPassword({
        variables: { token, newPassword: password },
      });
      const result = (
        data as {
          resetPassword?: { success?: boolean; message?: string };
        }
      )?.resetPassword;
      setSuccessMessage(
        result?.message ||
          "Password reset successfully. You can now sign in.",
      );
    } catch (err) {
      setErrors({
        general: getErrorMessage(
          err,
          "Invalid or expired password reset link.",
        ),
      });
    }
  };

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--spark-gold)] font-heading text-lg font-bold text-[var(--brand-navy)] shadow-brand">
            {ADMIN_BRAND.mark}
          </div>
          <XCircle className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight">
            Invalid reset link
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            This password reset link is missing or incomplete. Request a new
            one from the sign-in page.
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link to="/auth/forgot-password">Request new link</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (successMessage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--spark-gold)] font-heading text-lg font-bold text-[var(--brand-navy)] shadow-brand">
            {ADMIN_BRAND.mark}
          </div>
          <CheckCircle2 className="mx-auto h-10 w-10 text-green-600" />
          <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight">
            Password updated
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">{successMessage}</p>
          <Button asChild className="mt-6">
            <Link to="/auth/login">Continue to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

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
            Choose a new password.
          </h2>
          <p className="text-sm leading-relaxed text-white/70">
            Pick a strong password you haven&apos;t used before. This link
            expires one hour after it was sent.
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

          <h1 className="font-heading text-2xl font-semibold tracking-tight text-[var(--heading-color)] sm:text-3xl">
            Reset password
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter and confirm your new password
          </p>

          {errors.general && (
            <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
              <p className="text-center text-sm text-destructive">
                {errors.general}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  className={`h-11 rounded-md pl-10 pr-10 ${
                    errors.password ? "border-destructive" : ""
                  }`}
                  disabled={loading}
                  autoComplete="new-password"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  disabled={loading}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                  className={`h-11 rounded-md pl-10 pr-10 ${
                    errors.confirmPassword ? "border-destructive" : ""
                  }`}
                  disabled={loading}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  disabled={loading}
                  tabIndex={-1}
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="h-11 w-full rounded-md shadow-brand hover:-translate-y-0.5"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Updating...</span>
                </div>
              ) : (
                "Update password"
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link to="/auth/login" className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
