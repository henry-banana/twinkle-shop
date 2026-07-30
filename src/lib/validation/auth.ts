import { z } from "zod";

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên hiển thị.")
      .max(120, "Tên hiển thị tối đa 120 ký tự."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Email không hợp lệ.")
      .max(320),
    password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự."),
    passwordConfirmation: z.string(),
  })
  .superRefine((value, context) => {
    if (value.password !== value.passwordConfirmation) {
      context.addIssue({
        code: "custom",
        path: ["passwordConfirmation"],
        message: "Mật khẩu xác nhận không khớp.",
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email không hợp lệ."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;
