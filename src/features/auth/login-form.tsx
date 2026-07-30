"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { loginSchema, type LoginInput } from "@/lib/validation/auth";

import { postAuth, safeReturnTo } from "./auth-client";

export function LoginForm({ returnTo }: { returnTo?: string }) {
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    const result = await postAuth<{ user: { id: string } }>(
      "/api/auth/login",
      values,
    );
    if (!result.success) {
      setFormError(result.error.message);
      return;
    }
    window.location.assign(safeReturnTo(returnTo));
  });

  return (
    <form className="space-y-4" noValidate onSubmit={onSubmit}>
      <div>
        <label className="form-label" htmlFor="login-email">
          Email
        </label>
        <input
          {...register("email")}
          id="login-email"
          type="email"
          autoComplete="email"
          className="form-input"
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email?.message ? (
          <p className="form-error">{errors.email.message}</p>
        ) : null}
      </div>
      <div>
        <label className="form-label" htmlFor="login-password">
          Mật khẩu
        </label>
        <input
          {...register("password")}
          id="login-password"
          type="password"
          autoComplete="current-password"
          className="form-input"
          aria-invalid={Boolean(errors.password)}
        />
        {errors.password?.message ? (
          <p className="form-error">{errors.password.message}</p>
        ) : null}
      </div>
      {formError ? (
        <p
          className="form-error border border-red-200 bg-red-50 p-3"
          role="alert"
        >
          {formError}
        </p>
      ) : null}
      <button
        className="button-primary w-full"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
