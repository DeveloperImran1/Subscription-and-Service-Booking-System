import { Response } from 'express';

interface IResponseData<T> {
  statusCode: number;
  success: boolean;
  message: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPage?: number;
  };
  data?: T | null;
}

const sendResponse = <T>(res: Response, data: IResponseData<T>): void => {
  res.status(data.statusCode).json({
    success: data.success,
    statusCode: data.statusCode,
    message: data.message,
    meta: data.meta || null,
    data: data.data !== undefined ? data.data : null,
  });
};

export default sendResponse;
