export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "error",
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string, details?: unknown) => new ApiError(400, msg, "bad_request", details);
export const unauthorized = (msg = "Please sign in") => new ApiError(401, msg, "unauthorized");
export const forbidden = (msg = "You do not have permission to do this") => new ApiError(403, msg, "forbidden");
export const notFound = (what = "Record") => new ApiError(404, `${what} not found`, "not_found");
export const conflict = (msg: string) => new ApiError(409, msg, "conflict");
export const tooMany = (msg = "Too many requests, please try again shortly") => new ApiError(429, msg, "rate_limited");
