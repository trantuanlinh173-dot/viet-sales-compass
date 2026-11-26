import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChartNoAxesCombined, Eye, EyeOff, Lock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/features/salestrack/common";

export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead("Đặt lại mật khẩu", "Thiết lập mật khẩu mới cho tài khoản SalesTrack của bạn."),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("type=recovery")) {
      setReady(true);
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }
    if (password !== confirm) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError("Không thể cập nhật mật khẩu. Liên kết có thể đã hết hạn.");
        return;
      }
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md panel p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-5">
          <span className="brand-mark">
            <ChartNoAxesCombined size={22} strokeWidth={2.5} />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground">Đặt lại mật khẩu</h1>
            <p className="text-xs text-muted-foreground">SalesTrack nội bộ</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="notice error mb-4 text-xs">
            {error}
          </div>
        )}

        {done ? (
          <div className="space-y-4">
            <div role="status" className="notice text-xs">
              Mật khẩu đã được cập nhật thành công. Bạn có thể đăng nhập bằng mật khẩu mới.
            </div>
            <Link to="/auth" className="block">
              <Button className="w-full">Về trang đăng nhập</Button>
            </Link>
          </div>
        ) : !ready ? (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Vui lòng mở trang này từ liên kết đặt lại mật khẩu được gửi tới email của bạn.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <ArrowLeft size={14} />
              Quay lại đăng nhập
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="new-password" className="block text-xs font-medium mb-1.5">
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ít nhất 8 ký tự"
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

            <div>
              <label htmlFor="confirm-password" className="block text-xs font-medium mb-1.5">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}