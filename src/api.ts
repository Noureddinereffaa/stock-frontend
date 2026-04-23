import axios from 'axios';
import type { Product, Worker, Transaction } from './App';

// We can read from localStorage for custom server URL, or fallback to environment var, or localhost
const getApiUrl = () => {
  return localStorage.getItem('API_URL') || import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
};

export const api = axios.create({
  baseURL: getApiUrl(),
  headers: {
    'Content-Type': 'application/json'
  }
});

// Auth
export const login = async (credentials: { username: string; password: string }) => {
  const { data } = await api.post('/login', credentials);
  return data; // returns { id, name, role }
};

// Workers
export const getWorkers = async () => {
  const { data } = await api.get<Worker[]>('/workers');
  return data;
};
export const createWorker = async (worker: Partial<Worker>) => {
  const { data } = await api.post<Worker>('/workers', worker);
  return data;
};
export const updateWorker = async (id: number, worker: Partial<Worker>) => {
  const { data } = await api.put<Worker>(`/workers/${id}`, worker);
  return data;
};
export const deleteWorker = async (id: number) => {
  await api.delete(`/workers/${id}`);
};

// Products
export const getProducts = async () => {
  const { data } = await api.get<Product[]>('/products');
  return data;
};
export const createProduct = async (product: Partial<Product>) => {
  const { data } = await api.post<Product>('/products', product);
  return data;
};
export const updateProduct = async (id: number, product: Partial<Product>) => {
  const { data } = await api.put<Product>(`/products/${id}`, product);
  return data;
};
export const deleteProduct = async (id: number) => {
  await api.delete(`/products/${id}`);
};

// History (Transactions)
export const getHistory = async () => {
  const { data } = await api.get<Transaction[]>('/history');
  return data;
};
export const addTransaction = async (tx: Partial<Transaction>) => {
  const { data } = await api.post<Transaction>('/history', tx);
  return data;
};
