import { vi } from "vitest"

/**
 * Mock HTTP client for testing
 * Provides mock implementations of axios methods
 */
export const mockHttpClient = {
  get    : vi.fn(),
  post   : vi.fn(),
  put    : vi.fn(),
  delete : vi.fn(),
  patch  : vi.fn(),
  request: vi.fn()
}

/**
 * Reset all mock HTTP client methods
 */
export const resetMockHttpClient = () => {
  mockHttpClient.get.mockReset()
  mockHttpClient.post.mockReset()
  mockHttpClient.put.mockReset()
  mockHttpClient.delete.mockReset()
  mockHttpClient.patch.mockReset()
  mockHttpClient.request.mockReset()
}


