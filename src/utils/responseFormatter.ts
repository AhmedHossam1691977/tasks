export const formatResponse = (
  statusCode: number,
  message: string,
  data?: Record<string, unknown>
) => {
  return {
    meta: {
      status: statusCode,
      success: statusCode < 400,
      message,
    },
    data,
  };
};
