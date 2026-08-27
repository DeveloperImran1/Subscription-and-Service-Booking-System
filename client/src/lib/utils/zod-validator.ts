import { ZodTypeAny } from "zod";

export interface IValidationState {
  success: boolean;
  message?: string;
  errors?: Array<{
    field: string | number;
    message: string;
  }>;
  data?: any;
}

export const zodValidator = <T>(payload: T, schema: ZodTypeAny): IValidationState => {
  const validated = schema.safeParse(payload);

  if (!validated.success) {
    const errorIssues = validated.error.issues.map((issue) => {
      const rawField = issue.path[issue.path.length - 1];
      const field = typeof rawField === "number" ? rawField : String(rawField ?? "");
      return {
        field,
        message: issue.message,
      };
    });

    return {
      success: false,
      message: errorIssues[0]?.message || "Validation Error",
      errors: errorIssues,
    };
  }

  return {
    success: true,
    data: validated.data,
  };
};

export const getFieldError = (field: string, state: IValidationState | null): string | null => {
  if (!state || state.success || !state.errors) return null;
  const match = state.errors.find((err) => String(err.field) === field);
  return match ? match.message : null;
};
