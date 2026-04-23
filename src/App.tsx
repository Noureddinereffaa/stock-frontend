import { useState, useEffect } from 'react';
import Login from './Login';
import AdminDashboard from './AdminDashboard';
import WorkerView from './WorkerView';
import { getProducts, getWorkers, getHistory, login as apiLogin } from './api';
import './index.css';

// =====================
// SHARED TYPES
// =====================
export type Product = {
  id: number;
  name: string;
  stock: number;
  unit: string;
  alertThreshold: number;
  image?: string;
};

export type Transaction = {
  id: number;
  worker: string;
  product: string;
  qty: number;
  type: 'consume' | 'add';
  date: string;
  createdAt?: string;
};

export type Worker = {
  id: number;
  name: string;
  username: string;
  password?: string;
  active: boolean;
  createdAt?: string;
};

// =====================
// APP ROOT
// =====================
export default function App() {
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('session_user');
    return saved ? JSON.parse(saved) : null;
  });
  
  // Shared state from DB
  const [products, setProducts] = useState<Product[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [history, setHistory] = useState<Transaction[]>([]);
  
  const [loading, setLoading] = useState(false);

  // Load data initially and upon login
  const loadData = async () => {
    try {
      const [p, w, h] = await Promise.all([
        getProducts(),
        getWorkers(),
        getHistory()
      ]);
      setProducts(p);
      setWorkers(w);
      setHistory(h);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  // ---- Auth ----
  const handleLogin = async (credentials: { username: string; password: string }) => {
    try {
      setLoading(true);
      const data = await apiLogin(credentials);
      setUser(data);
      localStorage.setItem('session_user', JSON.stringify(data));
      return true;
    } catch (err) {
      console.error(err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return <Login onLogin={handleLogin} isLoading={loading} />;
  }

  return (
    <>
      {user.role === 'admin' ? (
        <AdminDashboard
          products={products}
          workers={workers}
          history={history}
          onLogout={() => { setUser(null); localStorage.removeItem('session_user'); }}
          refreshData={loadData}
        />
      ) : (
        <WorkerView
          user={user}
          products={products}
          setProducts={setProducts}
          setHistory={setHistory}
          onLogout={() => { setUser(null); localStorage.removeItem('session_user'); }}
          refreshData={loadData}
        />
      )}
    </>
  );
}
