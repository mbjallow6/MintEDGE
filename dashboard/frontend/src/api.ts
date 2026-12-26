export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export async function readErrorDetail(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const data: unknown = await response.json();
    if (
      data !== null &&
      typeof data === 'object' &&
      'detail' in data &&
      typeof data.detail === 'string'
    ) {
      return data.detail;
    }
  } catch {
    // Response body is not JSON.
  }

  return fallback;
}
