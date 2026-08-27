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
    return {
      field: issue.path[issue.path.length - 1],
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
