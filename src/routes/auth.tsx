import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChartNoAxesCombined, Eye, EyeOff, Lock, Mail, ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/features/salestrack/auth";
import { pageHead } from "@/features/salestrack/common";

export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead("Đăng nhập", "Đăng nhập hệ thống quản lý hiệu suất kinh doanh SalesTrack."),
  component: LoginPage,
});

function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!auth.loading && auth.isAuthenticated) {
      void navigate({ to: "/", replace: true });
    }
  }, [auth.loading, auth.isAuthenticated, navigate]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setStatus("");
    const trimmed = email.trim();
    if (!trimmed || !password) {
      setError("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }
    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });
      if (signInError) {
        setError("Email hoặc mật khẩu không đúng, hoặc tài khoản chưa được kích hoạt.");
        return;
      }
      await auth.refreshAuth();
      await navigate({ to: "/", replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setStatus("");
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Vui lòng nhập email công việc để nhận liên kết đặt lại mật khẩu.");
      return;
    }
    setSubmitting(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) {
        setError("Không thể gửi email đặt lại mật khẩu lúc này. Vui lòng thử lại sau.");
        return;
      }
      setStatus("Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md panel p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="brand-mark">
            <ChartNoAxesCombined size={22} strokeWidth={2.5} />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              SalesTrack<span className="text-primary">.</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Hiệu suất hôm nay. Thành công ngày mai.
            </p>
          </div>
        </div>

        <div className="mt-6 mb-5">
          <h2 className="text-base font-semibold text-foreground">
            {mode === "login" ? "Đăng nhập hệ thống" : "Quên mật khẩu"}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {mode === "login"
              ? "Sử dụng tài khoản nội bộ được quản trị viên cấp phát."
              : "Nhập email tài khoản để nhận liên kết đặt lại mật khẩu."}
          </p>
        </div>

        {error && (
          <div role="alert" className="notice error mb-4 text-xs">
            {error}
          </div>
        )}
        {status && (
          <div role="status" className="notice mb-4 text-xs">
            {status}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium mb-1.5">
                Email công việc
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ten.nhanvien@nganhang.vn"
                  className="w-full pl-9"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="text-xs font-medium">
                  Mật khẩu
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                    setStatus("");
                  }}
                  className="text-xs text-primary hover:underline bg-transparent border-0 p-0 cursor-pointer"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground bg-transparent border-0 p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-medium mb-1.5">
                Email công việc
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ten.nhanvien@nganhang.vn"
                  className="w-full pl-9"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Đang gửi yêu cầu..." : "Gửi liên kết đặt lại mật khẩu"}
            </Button>

            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setStatus("");
              }}
              className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-transparent border-0 py-1 cursor-pointer"
            >
              <ArrowLeft size={14} />
              Quay lại đăng nhập
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={14} />
            Chỉ dành cho nhân viên nội bộ
          </span>
          <span>Không hỗ trợ tự đăng ký</span>
        </div>
      </div>
    </div>
  );
}