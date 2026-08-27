import { PrismaClientValidationError } from '@prisma/client/runtime/client';

const handlePrismaValidationError = (err: PrismaClientValidationError) => {
  return {
    statusCode: 400,
    message: 'Validation Error in Database Query',
    errorDetails: {
      explanation: err.message,
    },
  };
};

export default handlePrismaValidationError;
