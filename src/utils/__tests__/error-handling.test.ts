import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AppError,
  ErrorCodes,
  getUserFriendlyMessage,
  isRetryableError,
  handleError,
  withErrorHandling,
  createRetryHandler,
} from '../error-handling';

// Mock the toast function
vi.mock('@/hooks/useToast', () => ({
  toast: vi.fn(),
}));

describe('AppError', () => {
  it('creates AppError with correct properties', () => {
    const context = { operation: 'test', userId: '123' };
    const error = new AppError('Test message', ErrorCodes.NETWORK_ERROR, context, true);

    expect(error.message).toBe('Test message');
    expect(error.code).toBe(ErrorCodes.NETWORK_ERROR);
    expect(error.context).toEqual(context);
    expect(error.isRetryable).toBe(true);
    expect(error.name).toBe('AppError');
  });

  it('creates AppError with default values', () => {
    const error = new AppError('Test message');

    expect(error.code).toBe(ErrorCodes.UNKNOWN_ERROR);
    expect(error.context).toBeUndefined();
    expect(error.isRetryable).toBe(false);
  });
});

describe('getUserFriendlyMessage', () => {
  it('returns string error as-is', () => {
    const message = getUserFriendlyMessage('Custom error message');
    expect(message).toBe('Custom error message');
  });

  it('returns mapped message for AppError', () => {
    const error = new AppError('Technical message', ErrorCodes.NETWORK_ERROR);
    const message = getUserFriendlyMessage(error);
    expect(message).toBe('Unable to connect to the server. Please check your internet connection.');
  });

  it('returns original message for unmapped AppError code', () => {
    const error = new AppError('Custom message', 'CUSTOM_CODE' as any);
    const message = getUserFriendlyMessage(error);
    expect(message).toBe('Custom message');
  });

  it('maps common error patterns', () => {
    const networkError = new Error('Network request failed');
    expect(getUserFriendlyMessage(networkError)).toBe('Unable to connect to the server. Please check your internet connection.');

    const timeoutError = new Error('Request timeout');
    expect(getUserFriendlyMessage(timeoutError)).toBe('The request took too long to complete. Please try again.');

    const notFoundError = new Error('Resource not found');
    expect(getUserFriendlyMessage(notFoundError)).toBe('The requested item could not be found.');
  });
});

describe('isRetryableError', () => {
  it('returns true for AppError with isRetryable=true', () => {
    const error = new AppError('Test', ErrorCodes.NETWORK_ERROR, undefined, true);
    expect(isRetryableError(error)).toBe(true);
  });

  it('returns false for AppError with isRetryable=false', () => {
    const error = new AppError('Test', ErrorCodes.VALIDATION_ERROR, undefined, false);
    expect(isRetryableError(error)).toBe(false);
  });

  it('returns true for network-related errors', () => {
    expect(isRetryableError(new Error('Network error'))).toBe(true);
    expect(isRetryableError(new Error('Fetch failed'))).toBe(true);
    expect(isRetryableError(new Error('Timeout occurred'))).toBe(true);
    expect(isRetryableError(new Error('500 Internal Server Error'))).toBe(true);
  });

  it('returns false for non-retryable errors', () => {
    expect(isRetryableError(new Error('Validation failed'))).toBe(false);
    expect(isRetryableError(new Error('Unauthorized'))).toBe(false);
  });
});

describe('handleError', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock console.error
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('handles string error', () => {
    const result = handleError('Test error', undefined, { showToast: false, logError: false });
    
    expect(result).toBeInstanceOf(AppError);
    expect(result.message).toBe('Test error');
    expect(result.code).toBe(ErrorCodes.UNKNOWN_ERROR);
  });

  it('handles AppError', () => {
    const originalError = new AppError('Test', ErrorCodes.NETWORK_ERROR);
    const result = handleError(originalError, undefined, { showToast: false, logError: false });
    
    expect(result).toBe(originalError);
  });

  it('handles regular Error', () => {
    const originalError = new Error('Test error');
    const result = handleError(originalError, undefined, { showToast: false, logError: false });
    
    expect(result).toBeInstanceOf(AppError);
    expect(result.message).toBe('Test error');
  });

  it('logs error when logError is true', () => {
    const consoleSpy = vi.spyOn(console, 'error');
    handleError('Test error', undefined, { showToast: false, logError: true });
    
    expect(consoleSpy).toHaveBeenCalled();
  });
});

describe('withErrorHandling', () => {
  it('returns result on successful operation', async () => {
    const operation = vi.fn().mockResolvedValue('success');
    
    const result = await withErrorHandling(operation, undefined, { showToast: false });
    
    expect(result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('throws AppError on failed operation', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('Test error'));
    
    await expect(
      withErrorHandling(operation, undefined, { showToast: false, retryCount: 0 })
    ).rejects.toThrow(AppError);
  });

  it('retries retryable errors', async () => {
    const operation = vi.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValue('success');
    
    const result = await withErrorHandling(
      operation, 
      undefined, 
      { showToast: false, retryCount: 1, retryDelay: 0 }
    );
    
    expect(result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('does not retry non-retryable errors', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('Validation error'));
    
    await expect(
      withErrorHandling(operation, undefined, { showToast: false, retryCount: 3 })
    ).rejects.toThrow(AppError);
    
    expect(operation).toHaveBeenCalledTimes(1);
  });
});

describe('createRetryHandler', () => {
  it('succeeds on first try', async () => {
    const operation = vi.fn().mockResolvedValue(undefined);
    const retryHandler = createRetryHandler(operation, 3, 0);
    
    await retryHandler();
    
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('retries on failure and eventually succeeds', async () => {
    const operation = vi.fn()
      .mockRejectedValueOnce(new Error('Fail 1'))
      .mockRejectedValueOnce(new Error('Fail 2'))
      .mockResolvedValue(undefined);
    
    const retryHandler = createRetryHandler(operation, 3, 0);
    
    await retryHandler();
    
    expect(operation).toHaveBeenCalledTimes(3);
  });

  it('throws error after max retries', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('Always fails'));
    const retryHandler = createRetryHandler(operation, 2, 0);
    
    await expect(retryHandler()).rejects.toThrow('Always fails');
    expect(operation).toHaveBeenCalledTimes(2);
  });
});