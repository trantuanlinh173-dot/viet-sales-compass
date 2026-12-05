import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const roleSchema = z.enum(["admin", "manager", "employee"]);

const provisionEmployeeSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  employee_code: z.string().trim().min(2, "Mã nhân viên tối thiểu 2 ký tự.").max(32),
  full_name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  initials: z.string().trim().min(1, "Ký hiệu viết tắt không được trống.").max(4),
  department_id: z.string().uuid().nullable(),
  job_title: z.string().trim().min(2, "Chức danh tối thiểu 2 ký tự.").max(100),
  avatar_color: z.number().int().min(1).max(6),
  roles: z.array(roleSchema).min(1, "Phải chọn ít nhất một vai trò."),
  redirectTo: z.string().url("Đường dẫn đặt lại mật khẩu không hợp lệ."),
});

const resetPasswordSchema = z.object({
  userId: z.string().uuid("ID nhân viên không hợp lệ."),
  redirectTo: z.string().url("Đường dẫn đặt lại mật khẩu không hợp lệ."),
});

async function assertActiveAdmin(
  supabase: Parameters<Parameters<typeof createServerFn>[0] extends never ? never : never>,
  userId: string,
): Promise<void>;
async function assertActiveAdmin(
  supabase: {
    rpc: (
      fn: "has_role" | "is_active_user",
      args: Record<string, unknown>,
    ) => Promise<{ data: boolean | null; error: { message: string } | null }>;
  },
  userId: string,
): Promise<void> {
  const [activeRes, adminRes] = await Promise.all([
    supabase.rpc("is_active_user", { _user_id: userId }),
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
  ]);
  if (activeRes.error || adminRes.error || activeRes.data !== true || adminRes.data !== true) {
    throw new Error("Chỉ Quản trị viên đang hoạt động mới có quyền thực hiện thao tác này.");
  }
}

function generateRandomPassword(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `St!${hex.slice(0, 20)}Aa9`;
}

export const adminListAuthEmails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertActiveAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
    if (error) {
      throw new Error("Không thể tải danh sách email tài khoản.");
    }
    const emails: Record<string, string> = {};
    for (const u of data.users) {
      if (u.email) emails[u.id] = u.email;
    }
    return emails;
  });

export const adminProvisionEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.infer<typeof provisionEmployeeSchema>) =>
    provisionEmployeeSchema.parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertActiveAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: generateRandomPassword(),
      email_confirm: true,
    });
    if (createErr || !created.user) {
      throw new Error(
        createErr?.message.includes("already")
          ? "Email này đã tồn tại trong hệ thống xác thực."
          : `Không thể tạo tài khoản đăng nhập: ${createErr?.message ?? "Lỗi không xác định"}`,
      );
    }

    const newUserId = created.user.id;
    const { error: saveErr } = await context.supabase.rpc("admin_save_employee", {
      _employee_id: newUserId,
      _profile: {
        employee_code: data.employee_code,
        full_name: data.full_name,
        initials: data.initials.toUpperCase(),
        department_id: data.department_id,
        job_title: data.job_title,
        avatar_color: data.avatar_color,
        is_active: true,
      },
      _roles: data.roles,
    });

    if (saveErr) {
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      throw new Error(saveErr.message);
    }

    const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: data.email,
      options: { redirectTo: data.redirectTo },
    });

    return {
      userId: newUserId,
      email: data.email,
      recoveryLink: linkErr ? null : (linkData.properties?.action_link ?? null),
    };
  });

export const adminTriggerPasswordReset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.infer<typeof resetPasswordSchema>) =>
    resetPasswordSchema.parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertActiveAdmin(context.supabase as never, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: userRes, error: userErr } = await supabaseAdmin.auth.admin.getUserById(
      data.userId,
    );
    if (userErr || !userRes.user?.email) {
      throw new Error("Không tìm thấy email đăng nhập của nhân viên này.");
    }

    const email = userRes.user.email;
    const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: data.redirectTo },
    });
    if (linkErr) {
      throw new Error(`Không thể tạo liên kết đặt lại mật khẩu: ${linkErr.message}`);
    }

    return {
      email,
      recoveryLink: linkData.properties?.action_link ?? null,
    };
  });