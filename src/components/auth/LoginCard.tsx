import { useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

import { login, verifyOtp, resendOtp } from "@/lib/api/auth";
import { useAuth } from "@/context/auth";

import { ArrowRight } from "lucide-react";
import { Label } from "@/components/ui/Label";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import Link from "@/components/ui/Link";
import { Checkbox } from "@/components/ui/Checkbox";
import { OtpInput } from "@/components/auth/OtpInput";
import { InlineNotice } from "@/components/ui/InlineNotice";

type Step = "credentials" | "otp";

export function LoginCard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuth();

  const redirectTo =
    (location.state as { from?: { pathname: string } } | null)?.from
      ?.pathname ?? "/";

  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [pendingToken, setPendingToken] = useState("");
  const [remember, setRemember] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCooldown = () => {
    setResendCooldown(30);
    cooldownRef.current = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) {
          clearInterval(cooldownRef.current!);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (res) => {
      if (res.token && res.data && "_id" in res.data) {
        setAuth(res.data, res.token);
        navigate(redirectTo, { replace: true });
        return;
      }
      if (!res.token && res.data && "pending_token" in res.data) {
        setPendingToken(res.data.pending_token);
        setErrorMsg("");
        setStep("otp");
        startCooldown();
        return;
      }
      setErrorMsg("Unexpected server response. Please try again.");
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const verifyMutation = useMutation({
    mutationFn: verifyOtp,
    onSuccess: (res) => {
      if (!res.token || !res.data) {
        setErrorMsg("Unexpected server response. Please try again.");
        return;
      }
      setAuth(res.data, res.token);
      navigate(redirectTo, { replace: true });
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const resendMutation = useMutation({
    mutationFn: resendOtp,
    onSuccess: () => {
      setErrorMsg("");
      startCooldown();
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    loginMutation.mutate({ email: email.trim().toLowerCase(), password });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    verifyMutation.mutate({ pending_token: pendingToken, otp: otp.trim() });
  };

  const handleResend = () => {
    if (resendCooldown > 0) return;
    resendMutation.mutate(pendingToken);
  };

  const handleBack = () => {
    setStep("credentials");
    setOtp("");
    setPendingToken("");
    setErrorMsg("");
    loginMutation.reset();
    verifyMutation.reset();
  };

  const isLoadingLogin = loginMutation.isPending;
  const isLoadingVerify = verifyMutation.isPending;
  const isLoadingResend = resendMutation.isPending;

  return (
    <div className="w-full lg:max-w-105">
      {/* bg-bg not bg-card: --card is lighter than --bg in dark mode */}
      <Card className="overflow-hidden rounded-b-none rounded-t-3xl border-0 bg-bg shadow-none lg:rounded-2xl">
        {step === "credentials" && (
          <>
            {/* Not CardHeader: that suits compact panels, not a page headline */}
            <div className="px-6 pb-2 pt-8 lg:pt-6">
              <h1 className="text-3xl font-extrabold tracking-tight text-fg">
                Welcome back
              </h1>
              <p className="mt-2 text-base text-fg/60">
                Sign in to manage inventory, orders and analytics.
              </p>
            </div>
            <CardContent className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-6 lg:pb-6">
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label
                    className="text-xs font-semibold text-fg/75"
                    htmlFor="email"
                  >
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@partsmanager.com.au"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoadingLogin}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    className="flex items-center justify-between text-xs font-semibold text-fg/75"
                    htmlFor="password"
                  >
                    Password
                    <Link
                      href="/auth/forgot-password"
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoadingLogin}
                  />
                </div>

                <Checkbox
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  label="Keep me signed in on this device"
                />

                {errorMsg && (
                  <InlineNotice variant="danger" className="text-xs">
                    {errorMsg}
                  </InlineNotice>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoadingLogin}
                >
                  {isLoadingLogin ? "Signing in…" : "Sign in"}
                  <span className="ml-2 opacity-80">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>

                <div className="text-center text-xs text-fg/55">
                  By signing in you agree to the{" "}
                  <Link href="#" className="text-fg/70 underline hover:text-fg">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link href="#" className="text-fg/70 underline hover:text-fg">
                    Privacy Policy
                  </Link>
                  .
                </div>
              </form>
            </CardContent>
          </>
        )}

        {step === "otp" && (
          <>
            <CardHeader
              className="border-b-0"
              title="Check your email"
              description={`We sent a 6 digit code to ${email}. Enter it below to complete sign in.`}
            />
            <CardContent>
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-fg/75" htmlFor="otp">
                    Verification code
                  </Label>
                  <OtpInput id="otp" value={otp} onChange={setOtp} disabled={isLoadingVerify} autoFocus />
                </div>
                {errorMsg && (
                  <InlineNotice variant="danger" className="text-xs">
                    {errorMsg}
                  </InlineNotice>
                )}
                <Button type="submit" className="w-full" disabled={isLoadingVerify || otp.length < 6}>
                  {isLoadingVerify ? "Verifying…" : "Verify & Sign in"}
                  <span className="ml-2 opacity-80">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>
                <div className="flex items-center justify-between pt-1 text-xs text-fg/55">
                  <Button type="button" variant="link" size="inline" className="font-normal text-fg/55 hover:text-fg" onClick={handleBack}>
                    ← Back
                  </Button>
                  <Button
                    type="button"
                    variant="link"
                    size="inline"
                    className="font-normal"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || isLoadingResend}
                  >
                    {isLoadingResend ? "Sending…" : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}
