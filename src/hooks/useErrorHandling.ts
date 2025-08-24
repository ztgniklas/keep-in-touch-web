import { useCallback, useState } from 'react';
import { useToast } from '@/hooks/useToast';
import { 
  handleError, 
  withErrorHandling, 
  createRetryHandler,
  AppError,
  ErrorContext 
} from '@/utils/error-handling';

export interface UseErrorHandlingOptions {
  showToast?: boolean;
  toastTitle?: string;
  logError?: boolean;
  retryCount?: number;
  retryDelay?: number;
}

export function useErrorHandling(defaultOptions?: UseErrorHandlingOptions) {
  const { toast } = useToast();
  const [lastError, setLastError] = useState<AppError | null>(null);

  const handleErrorWithOptions = useCallback((
    error: Error | AppError | string,
    context?: ErrorContext,
    options?: UseErrorHandlingOptions
  ) => {
    const mergedOptions = { ...defaultOptions, ...options };
    const appError = handleError(error, context, mergedOptions);
    setLastError(appError);
    return appError;
  }, [defaultOptions]);

  const executeWithErrorHandling = useCallback(async <T>(
    operation: () => Promise<T>,
    context?: ErrorContext,
    options?: UseErrorHandlingOptions
  ): Promise<T> => {
    const mergedOptions = { ...defaultOptions, ...options };
    try {
      const result = await withErrorHandling(operation, context, mergedOptions);
      setLastError(null); // Clear error on success
      return result;
    } catch (error) {
      if (error instanceof AppError) {
        setLastError(error);
      }
      throw error;
    }
  }, [defaultOptions]);

  const createRetryHandlerWithOptions = useCallback((
    operation: () => Promise<void> | void,
    maxRetries: number = 3,
    delay: number = 1000
  ) => {
    return createRetryHandler(operation, maxRetries, delay);
  }, []);

  const clearError = useCallback(() => {
    setLastError(null);
  }, []);

  const showErrorToast = useCallback((
    message: string,
    title: string = 'Error'
  ) => {
    toast({
      title,
      description: message,
      variant: 'destructive',
    });
  }, [toast]);

  const showSuccessToast = useCallback((
    message: string,
    title: string = 'Success'
  ) => {
    toast({
      title,
      description: message,
      variant: 'default',
    });
  }, [toast]);

  return {
    lastError,
    handleError: handleErrorWithOptions,
    executeWithErrorHandling,
    createRetryHandler: createRetryHandlerWithOptions,
    clearError,
    showErrorToast,
    showSuccessToast,
  };
}

// Specialized hook for async operations with loading state
export function useAsyncOperation<T = any>(defaultOptions?: UseErrorHandlingOptions) {
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<T | null>(null);
  const errorHandling = useErrorHandling(defaultOptions);

  const execute = useCallback(async (
    operation: () => Promise<T>,
    context?: ErrorContext,
    options?: UseErrorHandlingOptions
  ): Promise<T | null> => {
    setIsLoading(true);
    try {
      const result = await errorHandling.executeWithErrorHandling(
        operation,
        context,
        options
      );
      setData(result);
      return result;
    } catch (error) {
      setData(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [errorHandling]);

  const reset = useCallback(() => {
    setData(null);
    setIsLoading(false);
    errorHandling.clearError();
  }, [errorHandling]);

  return {
    isLoading,
    data,
    error: errorHandling.lastError,
    execute,
    reset,
    ...errorHandling,
  };
}