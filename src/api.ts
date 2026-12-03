import * as SecureStore from 'expo-secure-store';

declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

export type ApiTask = {
  id: string;
  title: string;
  description: string | null;
  priority: 'low' | 'normal' | 'high';
  status: 'open' | 'completed';
  due_at: string | null;
  completed_at: string | null;
};

export type ApiProfile = { id: string; name: string };
export type ApiUser = ApiProfile & { email: string; couple_id?: string | null; partner?: ApiProfile | null };
type AuthResponse = { user: ApiUser; token: string };
const TOKEN_KEY = 'twodo.api-token';
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const token = authenticated ? await SecureStore.getItemAsync(TOKEN_KEY) : null;
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError('Could not reach TwoDo. Check the API address and your connection.');
  }

  const payload = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) {
    if (response.status === 401 && authenticated) await SecureStore.deleteItemAsync(TOKEN_KEY);
    const validationMessage = payload.errors ? Object.values(payload.errors).flat()[0] : undefined;
    throw new ApiError(validationMessage || payload.message || 'Something went wrong. Please try again.', response.status);
  }

  return payload as T;
}

export async function restoreToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function signIn(email: string, password: string): Promise<AuthResponse> {
  const result = await request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, device_name: 'TwoDo mobile' }),
  }, false);
  await SecureStore.setItemAsync(TOKEN_KEY, result.token);
  return result;
}

export async function signUp(name: string, email: string, password: string): Promise<AuthResponse> {
  const result = await request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, password_confirmation: password }),
  }, false);
  await SecureStore.setItemAsync(TOKEN_KEY, result.token);
  return result;
}

export async function signOut(): Promise<void> {
  try {
    await request('/auth/logout', { method: 'DELETE' });
  } finally {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}

export async function getAccount(): Promise<ApiUser> {
  const response = await request<{ data: ApiUser }>('/auth/me');
  return response.data;
}

export async function getTasks(): Promise<ApiTask[]> {
  const page = await request<{ data: ApiTask[] }>('/tasks');
  return page.data;
}

export async function createTask(title: string): Promise<ApiTask> {
  const response = await request<{ data: ApiTask }>('/tasks', {
    method: 'POST',
    body: JSON.stringify({ title, priority: 'normal' }),
  });
  return response.data;
}

export async function setTaskCompleted(id: string, completed: boolean): Promise<ApiTask> {
  const response = await request<{ data: ApiTask }>(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: completed ? 'completed' : 'open' }),
  });
  return response.data;
}
