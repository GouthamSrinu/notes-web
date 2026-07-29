const API_URL = import.meta.env.VITE_API_URL;

// This `interface` is TypeScript-only: it exists purely at compile time to
// describe the shape of the JSON the backend sends back. It disappears
// completely once the code is compiled to plain JS.
export interface HealthResponse {
  status: string;
  app: string;
  environment: string;
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed: ${response.status}`);
  }
  return response.json() as Promise<HealthResponse>;
}
