import { useState } from 'react';
import type { Product, Transaction } from './App';
import { updateProduct, addTransaction } from './api';

type Props = {
  user: { id: number; name: string; role: string };
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setHistory: React.Dispatch<React.SetStateAction<Transaction[]>>;
  onLogout: () => void;
  refreshData: () => Promise<void>;
};

export default function WorkerView({ user, products, onLogout, refreshData }: Props) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [consumeQty, setConsumeQty] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConsume = async () => {
    if (!selectedProduct || !consumeQty || isNaN(Number(consumeQty))) return;
    const qty = Number(consumeQty);
    if (qty <= 0) { alert('يرجى إدخال كمية أكبر من صفر'); return; }

    const product = products.find(p => p.id === selectedProduct.id);
    if (!product) return;
    if (product.stock < qty) {
      alert(`⚠️ الكمية الموجودة غير كافية! المتوفر: ${product.stock} ${product.unit}`);
      return;
    }

    try {
      setIsSubmitting(true);
      // 1. Update stock in DB
      await updateProduct(product.id, { stock: product.stock - qty });
      
      // 2. Add transaction record
      await addTransaction({
        worker: user.name,
        product: selectedProduct.name,
        qty,
        type: 'consume',
        date: new Date().toLocaleString('ar-DZ'),
      });

      // 3. Refresh data globally
      await refreshData();

      setSuccessMsg(`✅ تم تسجيل سحب ${qty} ${selectedProduct.unit} من (${selectedProduct.name})`);
      setSelectedProduct(null);
      setConsumeQty('');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء الاتصال بالخادم.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color)' }}>
      {/* Header */}
      <div className="worker-header">
        <div className="worker-avatar">{user.name.charAt(0)}</div>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, fontSize: '20px' }}>مرحباً، {user.name} 👋</h2>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>اختر المادة التي تحتاجها من المخزن</p>
        </div>
        <button onClick={onLogout} className="btn btn-danger" style={{ width: 'auto', padding: '10px 16px', fontSize: '14px' }}>
          🚪 خروج
        </button>
      </div>

      <div className="container">
        {successMsg && <div className="success-banner">{successMsg}</div>}

        <h3 style={{ marginBottom: '16px', color: 'var(--text-muted)', fontWeight: 600, fontSize: '15px' }}>
          المواد المتوفرة في المخزن ({products.length} صنف)
        </h3>

        <div className="worker-grid">
          {products.map(p => {
            const isLow = p.stock <= p.alertThreshold;
            const isSelected = selectedProduct?.id === p.id;
            return (
              <div
                key={p.id}
                className={`worker-card ${isSelected ? 'worker-card-selected' : ''} ${isLow ? 'worker-card-low' : ''}`}
                onClick={() => { setSelectedProduct(p); setConsumeQty(''); }}
              >
                <div className="worker-img-wrap">
                  {p.image
                    ? <img src={p.image} alt={p.name} className="worker-img" />
                    : <div className="worker-img-placeholder">📦</div>
                  }
                </div>
                <div className="worker-card-body">
                  <h3 className="worker-product-name">{p.name}</h3>
                  <div className={`worker-stock ${isLow ? 'alert-low' : ''}`}>
                    {p.stock}<span className="worker-unit"> {p.unit}</span>
                  </div>
                  {isLow && <div className="worker-low-badge">⚠️ كمية منخفضة</div>}
                </div>
                {isSelected && <div className="worker-selected-mark">✓</div>}
              </div>
            );
          })}

          {products.length === 0 && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>📦</div>
              <p>لا توجد منتجات في المخزن بعد.<br />تواصل مع المدير لإضافة المواد.</p>
            </div>
          )}
        </div>

        {selectedProduct && (
          <div className="consume-panel">
            <div className="consume-panel-header">
              <span>📤 تسجيل سحب من المخزن</span>
              <button onClick={() => setSelectedProduct(null)} style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: 'var(--text-muted)' }}>×</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', margin: '16px 0' }}>
              {selectedProduct.image
                ? <img src={selectedProduct.image} alt={selectedProduct.name} style={{ width: 60, height: 60, borderRadius: 10, objectFit: 'cover' }} />
                : <div style={{ width: 60, height: 60, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>📦</div>
              }
              <div>
                <strong style={{ fontSize: '17px' }}>{selectedProduct.name}</strong>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px' }}>
                  المتوفر حالياً: <strong>{products.find(p => p.id === selectedProduct.id)?.stock} {selectedProduct.unit}</strong>
                </p>
              </div>
            </div>
            <label style={{ fontSize: '14px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
              الكمية التي استعملتها ({selectedProduct.unit})
            </label>
            <input
              type="number"
              placeholder={`مثال: 2 ${selectedProduct.unit}`}
              className="input-field"
              value={consumeQty}
              onChange={e => setConsumeQty(e.target.value)}
              autoFocus
              style={{ fontSize: '20px', fontWeight: '700', textAlign: 'center' }}
              disabled={isSubmitting}
            />
            <button onClick={handleConsume} className="btn" style={{ marginTop: '12px', fontSize: '18px' }} disabled={isSubmitting}>
              {isSubmitting ? 'جاري التأكيد...' : '✅ تأكيد السحب'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
