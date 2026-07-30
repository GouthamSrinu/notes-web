import axios, { AxiosError } from 'axios';

export const TOKEN_STORAGE_KEY = 'notes_app_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Attach the current token (if present) to every outgoing request
// automatically, rather than every single function below needing to accept
// and thread a token argument through by hand.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface HealthResponse {
  status: string;
  app: string;
  environment: string;
}

export interface User {
  id: number;
  email: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = (error.response?.data as { detail?: string } | undefined)?.detail;
    return detail ?? error.message;
  }
  return 'Something went wrong';
}

export async function getHealth(): Promise<HealthResponse> {
  try {
    const { data } = await api.get<HealthResponse>('/health');
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function registerUser(email: string, password: string): Promise<User> {
  try {
    const { data } = await api.post<User>('/auth/register', { email, password });
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function loginUser(email: string, password: string): Promise<TokenResponse> {
  try {
    const { data } = await api.post<TokenResponse>('/auth/login', { email, password });
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function getCurrentUser(): Promise<User> {
  try {
    const { data } = await api.get<User>('/auth/me');
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
