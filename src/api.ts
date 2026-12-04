import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

export type ApiTask = {
  id: string;
  title: string;
  description: string | null;
  priority: 'low' | 'normal' | 'high';
  status: 'open' | 'completed';
  due_at: string | null;
  completed_at: string | null;
  repeat_days: number[];
};

export type ApiProfile = { id: string; name: string; profile_photo_url?: string | null };
export type ApiUser = ApiProfile & { email: string; couple_id?: string | null; partner?: ApiProfile | null };
type AuthResponse = { user: ApiUser; token: string };
const TOKEN_KEY = 'twodo.api-token';
const scriptUrl = NativeModules.SourceCode?.scriptURL as string | undefined;
const expoHost = (() => {
  if (!__DEV__ || !Constants.expoConfig?.hostUri) return undefined;
  try { return new URL(`http://${Constants.expoConfig.hostUri}`).hostname; } catch { return undefined; }
})();
const metroHost = (() => {
  if (!__DEV__ || !scriptUrl) return undefined;
  try { return new URL(scriptUrl).hostname; } catch { return undefined; }
})();
const devHost = [expoHost, metroHost].find(host => !!host && host !== 'localhost' && host !== '127.0.0.1');
const runtimeHost = Platform.OS === 'web'
  ? (typeof window !== 'undefined' ? window.location.hostname : 'localhost')
  : devHost ?? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || `http://${runtimeHost}:8000/api/v1`).replace(/\/$/, '');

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
    throw new ApiError(`Could not reach TwoDo at ${API_BASE_URL}. Check the API address and your connection.`);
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

export async function uploadProfilePhoto(asset:{uri:string;name:string;mimeType?:string;file?:File}):Promise<ApiUser>{
  const token=await SecureStore.getItemAsync(TOKEN_KEY);
  if(!token)throw new ApiError('Sign in to update your profile photo.',401);
  const form=new FormData();
  form.append('photo',asset.file??({uri:asset.uri,name:asset.name,type:asset.mimeType??'image/jpeg'} as unknown as Blob));
  let response:Response;
  try{response=await fetch(`${API_BASE_URL}/profile/photo`,{method:'POST',headers:{Accept:'application/json',Authorization:`Bearer ${token}`},body:form});}
  catch{throw new ApiError('Could not upload your profile photo. Check your connection.');}
  const body=await response.json().catch(()=>({})) as {data?:ApiUser;message?:string;errors?:Record<string,string[]>};
  if(!response.ok||!body.data)throw new ApiError(body.errors?Object.values(body.errors).flat()[0]:body.message??'Could not save your profile photo.',response.status);
  return body.data;
}

export async function getTasks(): Promise<ApiTask[]> {
  const page = await request<{ data: ApiTask[] }>('/tasks');
  return page.data;
}

export async function createTask(title: string, repeatDays: number[] = []): Promise<ApiTask> {
  const response = await request<{ data: ApiTask }>('/tasks', {
    method: 'POST',
    body: JSON.stringify({ title, priority: 'normal', repeat_days: repeatDays }),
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

export type DebtPayment = {id:string;amount_cents:number;paid_on:string;note:string|null;approval_status:'pending'|'approved'|'rejected';created_by:string|null;created_by_name:string|null};
export type DebtRecord = {id:string;name:string;creditor:string|null;amount_cents:number;due_on:string|null;notes:string|null;approval_status:'pending'|'approved'|'rejected';created_by:string|null;created_by_name:string|null;payments:DebtPayment[];paid_cents:number;remaining_cents:number};
export type DebtApproval = {type:'debt'|'payment';id:string;debt_id?:string;name:string;creditor?:string|null;amount_cents:number;due_on?:string|null;paid_on?:string;notes?:string|null;requested_by:string|null;created_at:string};
export type DebtTrackerData = {debts:DebtRecord[];pending_approvals:DebtApproval[];totals:{principal_cents:number;paid_cents:number;remaining_cents:number;progress:number}};
const debtRequest = <T>(path:string,method='GET',body?:unknown)=>request<{data:T}>(`/debts${path}`,{method,...(body===undefined?{}:{body:JSON.stringify(body)})}).then(result=>result.data);
export const getDebts=()=>debtRequest<DebtTrackerData>('');
export const createDebt=(value:{name:string;creditor?:string;amount_cents:number;due_on?:string;notes?:string})=>debtRequest<DebtRecord>('','POST',value);
export const createDebtPayment=(id:string,value:{amount_cents:number;paid_on?:string;note?:string})=>debtRequest<DebtRecord>(`/${encodeURIComponent(id)}/payments`,'POST',value);
export const reviewDebtRequest=(type:'debt'|'payment',id:string,decision:'approved'|'rejected')=>debtRequest<{id:string;approval_status:string}>(`/requests/${type}/${encodeURIComponent(id)}/review`,'POST',{decision});

export type SpiritualPrayer = {id:string;title:string;note:string|null;is_answered:boolean;answered_at:string|null;created_by_name:string|null;created_at:string|null};
const spiritualPrayer = <T>(path:string,method='GET',body?:unknown)=>request<{data:T}>(`/spiritual/prayers${path}`,{method,...(body===undefined?{}:{body:JSON.stringify(body)})}).then(result=>result.data);
export const getSpiritualPrayers=()=>spiritualPrayer<SpiritualPrayer[]>('');
export const createSpiritualPrayer=(value:{title:string;note?:string})=>spiritualPrayer<SpiritualPrayer>('','POST',value);
export const updateSpiritualPrayer=(id:string,value:{is_answered?:boolean;note?:string|null})=>spiritualPrayer<SpiritualPrayer>(`/${encodeURIComponent(id)}`,'PATCH',value);
export const deleteSpiritualPrayer=(id:string)=>request(`/spiritual/prayers/${encodeURIComponent(id)}`,{method:'DELETE'});

export type ShoppingItem = {id:string;name:string;category:string;quantity:number;unit:string;estimated_unit_cents:number;last_actual_unit_cents:number|null;priority:'essential'|'normal'|'optional';preferred_shop:string|null;notes:string|null;target_on:string|null;assigned_to:string|null};
export type ShoppingList = {id:string;name:string;kind:'short_term'|'long_term';budget_cents:number;estimated_cents:number;is_template:boolean;recurrence:string;custom_interval_days:number|null;next_shopping_on:string|null;items:ShoppingItem[];archived_at:string|null};
export type SessionItem = {id:string;name:string;category:string;quantity:number;unit:string;estimated_unit_cents:number;actual_total_cents:number|null;status:'pending'|'purchased'|'skipped'};
export type ShoppingSession = {id:string;list_id:string;list_name:string;status:'active'|'completed';budget_cents:number;estimated_cents:number;actual_cents:number;purchased_count:number;pending_count:number;items:SessionItem[];completed_at:string|null;completed_by_name:string|null;shop:string|null;payment_method:string|null;receipt_uploaded:boolean};
export type PlannedPurchase = {id:string;name:string;estimated_cents:number;saved_cents:number;outstanding_cents:number;priority:string;target_on:string|null;supplier:string|null;product_url:string|null;notes:string|null;contributions:{id:string;amount_cents:number;created_at:string}[]};
const shopping = <T>(path:string,method='GET',body?:unknown) => request<{data:T}>(`/shopping${path}`,{method,...(body===undefined?{}:{body:JSON.stringify(body)})}).then(result=>result.data);
export const getShoppingLists=()=>shopping<ShoppingList[]>('/lists');
export const createShoppingList=(value:Partial<ShoppingList>)=>shopping<ShoppingList>('/lists','POST',value);
export const updateShoppingList=(id:string,value:Record<string,unknown>)=>shopping<ShoppingList>(`/lists/${id}`,'PATCH',value);
export const deleteShoppingList=(id:string)=>request(`/shopping/lists/${id}`,{method:'DELETE'});
export const duplicateShoppingList=(id:string)=>shopping<ShoppingList>(`/lists/${id}/duplicate`,'POST');
export const addShoppingItem=(listId:string,value:Record<string,unknown>)=>shopping<ShoppingItem>(`/lists/${listId}/items`,'POST',value);
export const updateShoppingItem=(listId:string,id:string,value:Record<string,unknown>)=>shopping<ShoppingItem>(`/lists/${listId}/items/${id}`,'PATCH',value);
export const deleteShoppingItem=(listId:string,id:string)=>request(`/shopping/lists/${listId}/items/${id}`,{method:'DELETE'});
export const startShopping=(listId:string)=>shopping<ShoppingSession>(`/lists/${listId}/sessions`,'POST');
export const getShoppingSession=(id:string)=>shopping<ShoppingSession>(`/sessions/${id}`);
export const updateSessionItem=(sessionId:string,id:string,value:Record<string,unknown>)=>shopping<ShoppingSession>(`/sessions/${sessionId}/items/${id}`,'PATCH',value);
export const addSessionItem=(sessionId:string,value:Record<string,unknown>)=>shopping<ShoppingSession>(`/sessions/${sessionId}/items`,'POST',value);
export const finishShopping=(id:string,value:{shop:string;payment_method:string;record_expense:boolean;carry_forward:boolean})=>shopping<ShoppingSession>(`/sessions/${id}/finish`,'POST',value);
export async function uploadShoppingReceipt(id:string,asset:{uri:string;name:string;mimeType?:string;file?:File}):Promise<ShoppingSession>{
  const token=await SecureStore.getItemAsync(TOKEN_KEY);
  const form=new FormData();
  form.append('receipt',asset.file??({uri:asset.uri,name:asset.name,type:asset.mimeType??'application/octet-stream'} as unknown as Blob));
  let response:Response;
  try{response=await fetch(`${API_BASE_URL}/shopping/sessions/${encodeURIComponent(id)}/receipt`,{method:'POST',headers:{Accept:'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:form});}
  catch{throw new ApiError('Could not upload the receipt. Check your connection.');}
  const body=await response.json().catch(()=>({})) as {data?:ShoppingSession;message?:string;errors?:Record<string,string[]>};
  if(!response.ok||!body.data)throw new ApiError(body.errors?Object.values(body.errors).flat()[0]:body.message??'Could not upload the receipt.',response.status);
  return body.data;
}
export const getShoppingHistory=()=>shopping<ShoppingSession[]>('/history');
export const getShoppingSuggestions=()=>shopping<{name:string;last_actual_unit_cents:number|null;frequency:number}[]>('/suggestions');
export const getShoppingSummary=()=>shopping<{budget_cents:number;estimated_cents:number;spent_cents:number;remaining_cents:number}>('/summary');
export const getPlannedPurchases=()=>shopping<PlannedPurchase[]>('/planned');
export const createPlannedPurchase=(value:Record<string,unknown>)=>shopping<PlannedPurchase>('/planned','POST',value);
export const updatePlannedPurchase=(id:string,value:Record<string,unknown>)=>shopping<PlannedPurchase>(`/planned/${id}`,'PATCH',value);
export const contributePlannedPurchase=(id:string,amount_cents:number)=>shopping<PlannedPurchase>(`/planned/${id}/contributions`,'POST',{amount_cents});
export const movePlannedPurchase=(id:string,listId:string)=>shopping<ShoppingList>(`/planned/${id}/move`,'POST',{list_id:listId});
