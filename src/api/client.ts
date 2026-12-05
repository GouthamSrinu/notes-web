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

export interface Page {
  id: number;
  title: string;
  accent_color: string;
  created_at: string;
}

export interface Tag {
  id: number;
  name: string;
}

export interface Note {
  id: number;
  page_id: number;
  title: string;
  content: string;
  accent_color: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tags: Tag[];
  created_at: string;
  updated_at: string | null;
}

type NoteFields = Partial<
  Pick<Note, 'title' | 'content' | 'accent_color' | 'x' | 'y' | 'width' | 'height'>
>;

type PageFields = Partial<Pick<Page, 'title' | 'accent_color'>>;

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

export async function listPages(): Promise<Page[]> {
  try {
    const { data } = await api.get<Page[]>('/pages');
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function createPage(title: string, accentColor?: string): Promise<Page> {
  try {
    const { data } = await api.post<Page>('/pages', {
      title,
      ...(accentColor ? { accent_color: accentColor } : {}),
    });
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function updatePage(pageId: number, updates: PageFields): Promise<Page> {
  try {
    const { data } = await api.patch<Page>(`/pages/${pageId}`, updates);
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function deletePage(pageId: number): Promise<void> {
  try {
    await api.delete(`/pages/${pageId}`);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function listNotes(pageId: number): Promise<Note[]> {
  try {
    const { data } = await api.get<Note[]>(`/pages/${pageId}/notes`);
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function createNote(pageId: number, fields: NoteFields): Promise<Note> {
  try {
    const { data } = await api.post<Note>(`/pages/${pageId}/notes`, fields);
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function updateNote(noteId: number, updates: NoteFields): Promise<Note> {
  try {
    const { data } = await api.patch<Note>(`/notes/${noteId}`, updates);
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function deleteNote(noteId: number): Promise<void> {
  try {
    await api.delete(`/notes/${noteId}`);
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

// `model` is optional -- omitted, the backend uses its default Groq model.
export async function refactorText(text: string, model?: string): Promise<string> {
  try {
    const { data } = await api.post<{ result: string }>('/ai/refactor', { text, model });
    return data.result;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function listTags(search?: string): Promise<Tag[]> {
  try {
    const { data } = await api.get<Tag[]>('/tags', { params: search ? { search } : undefined });
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

// Backend does the "search for an existing tag, create it if none found"
// logic -- this always just posts the name the user typed, whether or not
// it already exists.
export async function assignTag(noteId: number, name: string): Promise<Note> {
  try {
    const { data } = await api.post<Note>(`/notes/${noteId}/tags`, { name });
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}

export async function removeTag(noteId: number, tagId: number): Promise<Note> {
  try {
    const { data } = await api.delete<Note>(`/notes/${noteId}/tags/${tagId}`);
    return data;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
