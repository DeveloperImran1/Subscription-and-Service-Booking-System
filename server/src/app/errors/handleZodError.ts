import { ZodError } from 'zod';

export interface IGenericErrorMessage {
  field: string | number;
  message: string;
}

export interface IGenericErrorResponse {
  statusCode: number;
  message: string;
  errorDetails: {
    issues: IGenericErrorMessage[];
  };
}

const handleZodError = (error: ZodError): IGenericErrorResponse => {
  const errors: IGenericErrorMessage[] = error.issues.map((issue) => {
    const rawField = issue.path[issue.path.length - 1];
    return {
      field: typeof rawField === 'symbol' ? rawField.toString() : rawField,
      message: issue.message,
    };
  });

  return {
    statusCode: 400,
    message: 'Validation Error',
    errorDetails: {
      issues: errors,
    },
  };
};

export default handleZodError;
