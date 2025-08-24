import { toast } from '@/hooks/useToast';
import { ApiError } from '@/types/api';
import { isApiError } from '@/types/guards';

export interface ErrorContext {
  operation?: string;
  userId?: string;
  contactId?: string;
  reminderId?: string;
  timestamp?: Date;
}

export class AppError extends Error {
  public readonly code: string;
  public readonly context?: ErrorContext;
  public readonly isRetryable: boolean;

  constructor(
    message: string,
    code: string = 'UNKNOWN_ERROR',
    context?: ErrorContext,
    isRetryable: boolean = false
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.context = context;
    this.isRetryable = isRetryable;
  }
}

export const ErrorCodes = {
  // Network errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  OFFLINE_ERROR: 'OFFLINE_ERROR',
  
  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  
  // Authentication/Authorization
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  
  // Resource errors
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  
  // Database errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  CONSTRAINT_VIOLATION: 'CONSTRAINT_VIOLATION',
  
  // Business logic errors
  CONTACT_NOT_FOUND: 'CONTACT_NOT_FOUND',
  REMINDER_NOT_FOUND: 'REMINDER_NOT_FOUND',
  INVALID_REMINDER_FREQUENCY: 'INVALID_REMINDER_FREQUENCY',
  
  // System errors
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

// Error message mapping for user-friendly messages
const ERROR_MESSAGES: Record<ErrorCode, string> = {
  [ErrorCodes.NETWORK_ERROR]: 'Unable to connect to the server. Please check your internet connection.',
  [ErrorCodes.TIMEOUT_ERROR]: 'The request took too long to complete. Please try again.',
  [ErrorCodes.OFFLINE_ERROR]: 'You appear to be offline. Some features may not be available.',
  [ErrorCodes.VALIDATION_ERROR]: 'Please check your input and try again.',
  [ErrorCodes.INVALID_INPUT]: 'The information provided is not valid.',
  [ErrorCodes.UNAUTHORIZED]: 'You need to sign in to access this feature.',
  [ErrorCodes.FORBIDDEN]: 'You don\'t have permission to perform this action.',
  [ErrorCodes.NOT_FOUND]: 'The requested item could not be found.',
  [ErrorCodes.ALREADY_EXISTS]: 'This item already exists.',
  [ErrorCodes.DATABASE_ERROR]: 'There was a problem saving your data. Please try again.',
  [ErrorCodes.CONSTRAINT_VIOLATION]: 'This action would violate data constraints.',
  [ErrorCodes.CONTACT_NOT_FOUND]: 'The contact you\'re looking for doesn\'t exist.',
  [ErrorCodes.REMINDER_NOT_FOUND]: 'The reminder you\'re looking for doesn\'t exist.',
  [ErrorCodes.INVALID_REMINDER_FREQUENCY]: 'Please select a valid reminder frequency.',
  [ErrorCodes.UNKNOWN_ERROR]: 'Something went wrong. Please try again.',
  [ErrorCodes.INTERNAL_ERROR]: 'An internal error occurred. Please try again later.',
};

export function getUserFriendlyMessage(error: Error | AppError | ApiError | string): string {
  if (typeof error === 'string') {
    return error;
  }

  if (error instanceof AppError) {
    return ERROR_MESSAGES[error.code as ErrorCode] || error.message;
  }

  if (isApiError(error)) {
    return ERROR_MESSAGES[error.code as ErrorCode] || error.message;
  }

  // Handle common error patterns
  const message = error.message.toLowerCase();
  
  if (message.includes('network') || message.includes('fetch')) {
    return ERROR_MESSAGES[ErrorCodes.NETWORK_ERROR];
  }
  
  if (message.includes('timeout')) {
    return ERROR_MESSAGES[ErrorCodes.TIMEOUT_ERROR];
  }
  
  if (message.includes('not found')) {
    return ERROR_MESSAGES[ErrorCodes.NOT_FOUND];
  }
  
  if (message.includes('unauthorized') || message.includes('401')) {
    return ERROR_MESSAGES[ErrorCodes.UNAUTHORIZED];
  }
  
  if (message.includes('forbidden') || message.includes('403')) {
    return ERROR_MESSAGES[ErrorCodes.FORBIDDEN];
  }

  return error.message || ERROR_MESSAGES[ErrorCodes.UNKNOWN_ERROR];
}

export function isRetryableError(error: Error | AppError | ApiError): boolean {
  if (error instanceof AppError) {
    return error.isRetryable;
  }

  // Network errors are generally retryable
  const message = error.message.toLowerCase();
  return (
    message.includes('network') ||
    message.includes('timeout') ||
    message.includes('fetch') ||
    message.includes('500') ||
    message.includes('502') ||
    message.includes('503') ||
    message.includes('504')
  );
}

export function handleError(
  error: Error | AppError | ApiError | string,
  context?: ErrorContext,
  options?: {
    showToast?: boolean;
    toastTitle?: string;
    logError?: boolean;
  }
): AppError {
  const { showToast = true, toastTitle = 'Error', logError = true } = options || {};

  let appError: AppError;

  if (error instanceof AppError) {
    appError = error;
  } else if (typeof error === 'string') {
    appError = new AppError(error, ErrorCodes.UNKNOWN_ERROR, context);
  } else {
    const code = isApiError(error) ? error.code : ErrorCodes.UNKNOWN_ERROR;
    const isRetryable = isRetryableError(error);
    appError = new AppError(error.message, code, context, isRetryable);
  }

  // Log error for debugging
  if (logError) {
    console.error('Error handled:', {
      message: appError.message,
      code: appError.code,
      context: appError.context,
      stack: appError.stack,
    });
  }

  // Show toast notification
  if (showToast) {
    const userMessage = getUserFriendlyMessage(appError);
    toast({
      title: toastTitle,
      description: userMessage,
      variant: 'destructive',
    });
  }

  return appError;
}

export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  context?: ErrorContext,
  options?: {
    showToast?: boolean;
    toastTitle?: string;
    retryCount?: number;
    retryDelay?: number;
  }
): Promise<T> {
  const { retryCount = 0, retryDelay = 1000 } = options || {};

  let lastError: Error;

  for (let attempt = 0; attempt <= retryCount; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // If this is the last attempt or error is not retryable, handle and throw
      if (attempt === retryCount || !isRetryableError(lastError)) {
        throw handleError(lastError, context, options);
      }

      // Wait before retrying
      if (retryDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
      }
    }
  }

  throw handleError(lastError!, context, options);
}

export function createRetryHandler(
  operation: () => Promise<void> | void,
  maxRetries: number = 3,
  delay: number = 1000
) {
  return async () => {
    let retries = 0;
    
    while (retries < maxRetries) {
      try {
        await operation();
        return;
      } catch (error) {
        retries++;
        
        if (retries >= maxRetries) {
          throw error;
        }
        
        // Exponential backoff
        await new Promise(resolve => 
          setTimeout(resolve, delay * Math.pow(2, retries - 1))
        );
      }
    }
  };
}