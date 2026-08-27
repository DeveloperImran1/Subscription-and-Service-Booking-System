import React from "react";
import { getFieldError, IValidationState } from "@/lib/utils/zod-validator";

interface InputFieldErrorProps {
  field: string;
  state: IValidationState | null;
}

const InputFieldError: React.FC<InputFieldErrorProps> = ({ field, state }) => {
  const errorMessage = getFieldError(field, state);

  if (!errorMessage) return null;

  return (
    <p className="mt-1 text-xs font-medium text-rose-600 animate-in fade-in">
      {errorMessage}
    </p>
  );
};

export default InputFieldError;
