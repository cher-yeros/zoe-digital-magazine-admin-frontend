import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeToggle from "@/components/ui/theme-toggle";
import { useMutation } from "@apollo/client/react";
import { LOGIN } from "@/graphql/magazine-operations";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";
import type { MagazineLoginResult } from "@/types/magazine-graphql";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ADMIN_BRAND } from "@/lib/brand";
import { toast } from "sonner";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [loginMutation, { loading }] = useMutation<MagazineLoginResult>(LOGIN);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    general?: string;
  }>({});

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (errors[field as keyof typeof errors]) {
      setErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }
  };

  const validateForm = () => {
    const newErrors: typeof errors = {};

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setErrors({});

    try {
      const { data } = await loginMutation({
        variables: {
          input: {
            email: formData.email.trim(),
            password: formData.password,
          },
        },
      });

      if (data?.login) {
        const { access_token, refresh_token, user } = data.login;

        dispatch(
          setCredentials({
            accessToken: access_token,
            refreshToken: refresh_token,
            user: {
              id: user.id,
              email: user.email ?? "",
              display_name: user.display_name ?? "",
              bio: user.bio,
              avatar_url: user.avatar_url,
              role: user.role?.name ?? "contributor",
              is_active: user.is_active ?? false,
            },
          }),
        );

        if (formData.rememberMe) {
          localStorage.setItem("access_token", access_token);
          localStorage.setItem("refresh_token", refresh_token);
        } else {
          sessionStorage.setItem("access_token", access_token);
          sessionStorage.setItem("refresh_token", refresh_token);
        }

        navigate("/admin/dashboard");
      }
    } catch (error: unknown) {
      console.error("Login error:", error);
      let errorMessage = "Invalid email or password. Please try again.";
      if (error && typeof error === "object") {
        const err = error as {
          graphQLErrors?: Array<{ message?: string }>;
          message?: string;
        };
        if (Array.isArray(err.graphQLErrors) && err.graphQLErrors[0]?.message) {
          errorMessage = err.graphQLErrors[0].message;
        } else if (typeof err.message === "string") {
          errorMessage = err.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      setErrors({
        general: errorMessage,
      });
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Brand panel */}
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
            Manage መልሕቅ articles, sections, and publishing.
          </h2>
          <p className="text-sm leading-relaxed text-white/70">
            Editorial workspace for the Gotera Youth digital magazine —
            doctrine, arts, history, current affairs, and song recommendations.
          </p>
          <ul className="space-y-3 text-sm text-white/80">
            {[
              "Write and publish Amharic magazine pieces",
              "Organize sections, issues, and featured stories",
              "Review submissions, comments, and subscribers",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--spark-gold)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/40">
          © {new Date().getFullYear()} መልሕቅ · ጎተራ ሙሉ ወንጌል ወጣቶች
        </p>
      </aside>

      {/* Form panel */}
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
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to manage your magazine content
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
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className={`h-11 rounded-md pl-10 ${
                    errors.email ? "border-destructive" : ""
                  }`}
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={(e) =>
                    handleInputChange("password", e.target.value)
                  }
                  className={`h-11 rounded-md pl-10 pr-10 ${
                    errors.password ? "border-destructive" : ""
                  }`}
                  disabled={loading}
                  autoComplete="current-password"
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

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="rememberMe"
                  checked={formData.rememberMe}
                  onCheckedChange={(checked) =>
                    handleInputChange("rememberMe", checked as boolean)
                  }
                  disabled={loading}
                />
                <Label
                  htmlFor="rememberMe"
                  className="cursor-pointer text-sm text-muted-foreground"
                >
                  Remember me
                </Label>
              </div>
              <button
                type="button"
                className="text-sm font-medium text-primary hover:underline"
                disabled={loading}
                onClick={() => navigate("/auth/forgot-password")}
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              className="h-11 w-full rounded-md shadow-brand hover:-translate-y-0.5"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Signing in...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              disabled={loading}
              onClick={() => {
                toast.message("Please contact your administrator for access.");
              }}
            >
              Contact Administrator
            </button>
          </p>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Use the account provided by your magazine administrator.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
