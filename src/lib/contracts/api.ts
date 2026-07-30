export type ApiSuccess<T> = { success: true; data: T };

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
};

export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export function apiSuccess<T>(data: T): ApiSuccess<T> {
  return { success: true, data };
}

export function apiFailure(
  code: string,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ApiFailure {
  return {
    success: false,
    error: { code, message, ...(fieldErrors ? { fieldErrors } : {}) },
  };
}
