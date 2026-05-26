/**
 * Base exception for all IMEI.info SDK errors.
 */
export class ImeiError extends Error {
  public readonly name: string;
  
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Exception thrown when a network error or timeout occurs.
 */
export class ImeiNetworkError extends ImeiError {
  public readonly originalError: Error;

  constructor(message: string, originalError: Error) {
    super(`Network error occurred: ${message}`);
    this.originalError = originalError;
  }
}

/**
 * Exception thrown when the IMEI.info API returns a non-2xx status code.
 */
export class ImeiApiError extends ImeiError {
  public readonly statusCode: number;
  public readonly code: string;       // e.g., "insufficient_credits", "invalid_luhn_checksum"
  public readonly errorType: string;  // e.g., "Payment Required", "Unprocessable Entity"
  public readonly rawResponse: string;

  constructor(message: string, statusCode: number, code: string, errorType: string, rawResponse: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.errorType = errorType;
    this.rawResponse = rawResponse;
  }

  public toString(): string {
    return `[${this.statusCode}] ${this.errorType} (${this.code}): ${this.message}`;
  }
}

/**
 * Exception for HTTP 401 Unauthorized (missing or invalid API key).
 */
export class ImeiAuthenticationError extends ImeiApiError {}

/**
 * Exception for HTTP 402 Payment Required (out of API lookup credits).
 */
export class ImeiInsufficientCreditsError extends ImeiApiError {}

/**
 * Exception for HTTP 422 Unprocessable Entity (e.g., invalid Luhn checksum).
 */
export class ImeiValidationError extends ImeiApiError {}

/**
 * Exception for HTTP 429 Too Many Requests (rate limit exceeded).
 */
export class ImeiRateLimitError extends ImeiApiError {}

/**
 * Exception for HTTP 500+ Internal Server Errors.
 */
export class ImeiServerError extends ImeiError {
  public readonly statusCode: number;
  public readonly rawResponse: string;

  constructor(message: string, statusCode: number, rawResponse: string) {
    super(`Server error (${statusCode}): ${message}`);
    this.statusCode = statusCode;
    this.rawResponse = rawResponse;
  }
}

/**
 * Helper function to map HTTP status codes to custom error classes.
 */
export function raiseForStatusCode(statusCode: number, rawText: string): void {
  if (statusCode >= 200 && statusCode < 300) {
    return;
  }

  let errorMsg = rawText;
  let code = "unknown_error";
  let errorType = "Error";

  try {
    const data = JSON.parse(rawText);
    if (data && typeof data === "object") {
      errorMsg = data.message || errorMsg;
      code = data.code || code;
      errorType = data.error || errorType;
    }
  } catch {
    // Response is not valid JSON
  }

  if (statusCode === 401) {
    throw new ImeiAuthenticationError(errorMsg, statusCode, code, errorType, rawText);
  } else if (statusCode === 402) {
    throw new ImeiInsufficientCreditsError(errorMsg, statusCode, code, errorType, rawText);
  } else if (statusCode === 422) {
    throw new ImeiValidationError(errorMsg, statusCode, code, errorType, rawText);
  } else if (statusCode === 429) {
    throw new ImeiRateLimitError(errorMsg, statusCode, code, errorType, rawText);
  } else if (statusCode >= 500) {
    throw new ImeiServerError(errorMsg, statusCode, rawText);
  } else {
    throw new ImeiApiError(errorMsg, statusCode, code, errorType, rawText);
  }
}
