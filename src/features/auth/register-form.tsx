"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { registerSchema, type RegisterInput } from "@/lib/validation/auth";

import { postAuth, safeReturnTo } from "./auth-client";

const fields = [
  { name: "name", label: "Tên hiển thị", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  {
    name: "password",
    label: "Mật khẩu",
    type: "password",
    autoComplete: "new-password",
  },
  {
    name: "passwordConfirmation",
    label: "Xác nhận mật khẩu",
    type: "password",
    autoComplete: "new-password",
  },
] as const;

export function RegisterForm({ returnTo }: { returnTo?: string }) {
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    const result = await postAuth<{ user: { id: string } }>(
      "/api/auth/register",
      values,
    );
    if (!result.success) {
      const fieldErrors = result.error.fieldErrors ?? {};
      setFormError(
        Object.keys(fieldErrors).length ? undefined : result.error.message,
      );
      for (const [field, messages] of Object.entries(fieldErrors)) {
        if (field in values && messages[0]) {
          setError(field as keyof RegisterInput, { message: messages[0] });
        }
      }
      return;
    }
    window.location.assign(safeReturnTo(returnTo));
  });

  return (
    <form className="space-y-4" noValidate onSubmit={onSubmit}>
      {fields.map((field) => (
        <div key={field.name}>
          <label className="form-label" htmlFor={`register-${field.name}`}>
            {field.label}
          </label>
          <input
            {...register(field.name)}
            id={`register-${field.name}`}
            type={field.type}
            autoComplete={field.autoComplete}
            className="form-input"
            aria-invalid={Boolean(errors[field.name])}
            aria-describedby={
              errors[field.name] ? `register-${field.name}-error` : undefined
            }
          />
          {errors[field.name]?.message ? (
            <p
              id={`register-${field.name}-error`}
              className="form-error"
              role="alert"
            >
              {errors[field.name]?.message}
            </p>
          ) : null}
        </div>
      ))}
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
        {isSubmitting ? "Đang đăng ký…" : "Đăng ký"}
      </button>
    </form>
  );
}
