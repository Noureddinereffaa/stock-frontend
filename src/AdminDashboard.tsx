import React, { useState } from 'react';
import type { Product, Transaction, Worker } from './App';
import { createProduct, updateProduct, deleteProduct, createWorker, updateWorker, deleteWorker, addTransaction } from './api';

type Tab = 'stock' | 'products' | 'history' | 'workers' | 'reports';

type Props = {
  products: Product[];
  workers: Worker[];
  history: Transaction[];
  onLogout: () => void;
  refreshData: () => Promise<void>;
};

export default function AdminDashboard({ products, workers, history, onLogout, refreshData }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('stock');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ------- Product Form State -------
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formUnit, setFormUnit] = useState('قطعة');
  const [formAlert, setFormAlert] = useState('5');
  const [customUnit, setCustomUnit] = useState('');
  const [formImage, setFormImage] = useState<string | undefined>(undefined);

  // ------- Stock Adjust State -------
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState<'add' | 'set'>('add');

  // ------- Delete confirm -------
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // ------- Worker Form State -------
  const [showWorkerForm, setShowWorkerForm] = useState(false);
  const [editWorker, setEditWorker] = useState<Worker | null>(null);
  const [wName, setWName] = useState('');
  const [wUsername, setWUsername] = useState('');
  const [wPassword, setWPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [deleteWorkerId, setDeleteWorkerId] = useState<number | null>(null);
  const [workerError, setWorkerError] = useState('');

  // ------- Reports State -------
  const [reportPeriod, setReportPeriod] = useState<'today' | 'week' | 'month' | 'all'>('all');

  // ===========================
  // PRODUCT FUNCTIONS
  // ===========================
  const openAddForm = () => {
    setEditProduct(null);
    setFormName(''); setFormStock(''); setFormUnit('قطعة'); setFormAlert('5'); setCustomUnit(''); setFormImage(undefined);
    setShowForm(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return alert('حجم الصورة كبير جداً. الحد الأقصى 5MB');
    const reader = new FileReader();
    reader.onload = () => setFormImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const openEditForm = (p: Product) => {
    setEditProduct(p);
    setFormName(p.name);
    setFormStock(String(p.stock));
    setFormUnit(['لتر', 'كيلوغرام', 'قطعة', 'علبة'].includes(p.unit) ? p.unit : 'أخرى');
    setCustomUnit(['لتر', 'كيلوغرام', 'قطعة', 'علبة'].includes(p.unit) ? '' : p.unit);
    setFormAlert(String(p.alertThreshold));
    setFormImage(p.image);
    setShowForm(true);
  };

  const saveProduct = async () => {
    if (!formName.trim()) return alert('يرجى إدخال اسم المنتج');
    if (!formStock || isNaN(Number(formStock))) return alert('يرجى إدخال كمية صحيحة');
    const finalUnit = formUnit === 'أخرى' ? customUnit : formUnit;
    
    try {
      setIsSubmitting(true);
      const payload = {
        name: formName,
        stock: Number(formStock),
        unit: finalUnit,
        alertThreshold: Number(formAlert),
        image: formImage
      };

      if (editProduct) {
        await updateProduct(editProduct.id, payload);
      } else {
        await createProduct(payload);
        await addTransaction({ worker: 'المدير', product: formName, qty: Number(formStock), type: 'add', date: new Date().toLocaleString('ar-DZ') });
      }
      await refreshData();
      setShowForm(false);
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      setIsSubmitting(true);
      await deleteProduct(id);
      await refreshData();
      setDeleteId(null);
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdjust = async () => {
    if (!adjustProduct || !adjustQty || isNaN(Number(adjustQty))) return;
    const qty = Number(adjustQty);
    try {
      setIsSubmitting(true);
      const newStock = adjustType === 'add' ? adjustProduct.stock + qty : qty;
      await updateProduct(adjustProduct.id, { stock: newStock });
      await addTransaction({ worker: 'المدير', product: adjustProduct.name, qty, type: 'add', date: new Date().toLocaleString('ar-DZ') });
      await refreshData();
      setAdjustProduct(null);
      setAdjustQty('');
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===========================
  // WORKER FUNCTIONS
  // ===========================
  const openAddWorker = () => {
    setEditWorker(null);
    setWName(''); setWUsername(''); setWPassword('');
    setWorkerError('');
    setShowPass(false);
    setShowWorkerForm(true);
  };

  const openEditWorker = (w: Worker) => {
    setEditWorker(w);
    setWName(w.name);
    setWUsername(w.username);
    setWPassword(w.password || '');
    setWorkerError('');
    setShowPass(false);
    setShowWorkerForm(true);
  };

  const saveWorker = async () => {
    setWorkerError('');
    if (!wName.trim()) return setWorkerError('يرجى إدخال الاسم الكامل');
    if (!wUsername.trim()) return setWorkerError('يرجى إدخال اسم المستخدم');
    if (!wPassword.trim() || wPassword.length < 3) return setWorkerError('كلمة المرور يجب أن تكون 3 أحرف على الأقل');

    const isDuplicate = workers.some(w => w.username === wUsername.trim() && w.id !== editWorker?.id);
    if (isDuplicate) return setWorkerError('اسم المستخدم هذا مستخدم بالفعل، اختر اسماً آخر');

    try {
      setIsSubmitting(true);
      const payload = { name: wName, username: wUsername, password: wPassword, active: true };
      if (editWorker) {
        await updateWorker(editWorker.id, payload);
      } else {
        await createWorker(payload);
      }
      await refreshData();
      setShowWorkerForm(false);
    } catch (err) {
      setWorkerError('خطأ في الاتصال بالخادم');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleWorkerStatus = async (id: number) => {
    const worker = workers.find(w => w.id === id);
    if (!worker) return;
    try {
      await updateWorker(id, { active: !worker.active });
      await refreshData();
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    }
  };

  const handleDeleteWorker = async (id: number) => {
    try {
      setIsSubmitting(true);
      await deleteWorker(id);
      await refreshData();
      setDeleteWorkerId(null);
    } catch (err) {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setIsSubmitting(false);
    }
  };

  const lowStock = products.filter(p => p.stock <= p.alertThreshold);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* ---- SIDEBAR ---- */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <span>🎨</span>
          <h3>لوحة المدير</h3>
        </div>
        {[
          { key: 'stock',    icon: '📦', label: 'المخزون الحالي' },
          { key: 'products', icon: '⚙️', label: 'إدارة المنتجات' },
          { key: 'workers',  icon: '👥', label: 'حسابات الموظفين' },
          { key: 'history',  icon: '📋', label: 'سجل الحركات' },
          { key: 'reports',  icon: '📊', label: 'التقارير' },
        ].map(tab => (
          <button
            key={tab.key}
            className={`sidebar-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key as Tab)}
          >
            <span>{tab.icon}</span> {tab.label}
            {tab.key === 'workers' && <span className="sidebar-badge">{workers.length}</span>}
          </button>
        ))}
        <div style={{ flexGrow: 1 }} />
        <button onClick={onLogout} className="sidebar-btn logout-btn">
          <span>🚪</span> تسجيل الخروج
        </button>
      </div>

      {/* ---- MAIN CONTENT ---- */}
      <div className="main-content">
        {/* ====== TAB: STOCK ====== */}
        {activeTab === 'stock' && (
          <div>
            <div className="page-header">
              <h2>المخزون الحالي</h2>
              <p>نظرة شاملة على كميات جميع المواد</p>
            </div>
            {lowStock.length > 0 && (
              <div className="alert-banner">
                ⚠️ تنبيه: {lowStock.length} منتج وصل لمستوى منخفض! ({lowStock.map(p => p.name).join('، ')})
              </div>
            )}
            <div className="grid">
              {products.map(p => (
                <div key={p.id} className={`card ${p.stock <= p.alertThreshold ? 'card-danger' : ''}`}>
                  <div className="product-img-wrap">
                    {p.image ? <img src={p.image} alt={p.name} className="product-img" /> : <div className="product-img-placeholder">📦</div>}
                  </div>
                  <div className="card-status-icon">{p.stock <= p.alertThreshold ? '⚠️' : '✅'}</div>
                  <h3>{p.name}</h3>
                  <div className={`stock-value ${p.stock <= p.alertThreshold ? 'alert-low' : ''}`}>
                    {p.stock} <span style={{ fontSize: '16px' }}>{p.unit}</span>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '4px 0 12px' }}>
                    حد التنبيه: {p.alertThreshold} {p.unit}
                  </p>
                  <button className="btn-sm" onClick={() => { setAdjustProduct(p); setAdjustQty(''); setAdjustType('add'); }}>
                    ➕ تعديل الكمية
                  </button>
                </div>
              ))}
            </div>

            {/* Adjust Modal */}
            {adjustProduct && (
              <div className="modal-overlay" onClick={() => setAdjustProduct(null)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                  <h3>تعديل مخزون: {adjustProduct.name}</h3>
                  <p>الكمية الحالية: <strong>{adjustProduct.stock} {adjustProduct.unit}</strong></p>
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
                    <button className={`btn-toggle ${adjustType === 'add' ? 'active' : ''}`} onClick={() => setAdjustType('add')}>➕ إضافة للمخزون</button>
                    <button className={`btn-toggle ${adjustType === 'set' ? 'active' : ''}`} onClick={() => setAdjustType('set')}>✏️ تعيين كمية جديدة</button>
                  </div>
                  <input type="number" placeholder={adjustType === 'add' ? `الكمية المضافة (${adjustProduct.unit})` : `الكمية الجديدة (${adjustProduct.unit})`} className="input-field" value={adjustQty} onChange={e => setAdjustQty(e.target.value)} disabled={isSubmitting} />
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn" onClick={handleAdjust} disabled={isSubmitting}>{isSubmitting ? 'جاري الحفظ...' : 'حفظ التغيير'}</button>
                    <button className="btn btn-danger" onClick={() => setAdjustProduct(null)}>إلغاء</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====== TAB: PRODUCTS ====== */}
        {activeTab === 'products' && (
          <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div><h2>إدارة المنتجات</h2><p>إضافة، تعديل وحذف مواد المخزن</p></div>
              <button className="btn" style={{ width: 'auto' }} onClick={openAddForm}>➕ إضافة منتج جديد</button>
            </div>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>الصورة</th><th>اسم المادة</th><th>الكمية</th><th>وحدة</th><th>حد التنبيه</th><th>الحالة</th><th>الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p, i) => (
                    <tr key={p.id}>
                      <td>{i + 1}</td>
                      <td>{p.image ? <img src={p.image} alt={p.name} className="table-product-img" /> : <div className="table-product-placeholder">📦</div>}</td>
                      <td><strong>{p.name}</strong></td>
                      <td className={p.stock <= p.alertThreshold ? 'alert-low' : ''}>{p.stock}</td>
                      <td>{p.unit}</td>
                      <td>{p.alertThreshold}</td>
                      <td><span className={`badge ${p.stock <= p.alertThreshold ? 'badge-danger' : 'badge-success'}`}>{p.stock <= p.alertThreshold ? '⚠️ منخفض' : '✅ متوفر'}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button className="btn-sm btn-edit" onClick={() => openEditForm(p)}>✏️ تعديل</button>
                          <button className="btn-sm btn-del" onClick={() => setDeleteId(p.id)}>🗑️ حذف</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {products.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>لا توجد منتجات بعد.</p>}
            </div>

            {/* Product Form Modal */}
            {showForm && (
              <div className="modal-overlay" onClick={() => setShowForm(false)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                  <h3>{editProduct ? '✏️ تعديل المنتج' : '➕ إضافة منتج جديد'}</h3>
                  <label>صورة المنتج / المادة (اختياري)</label>
                  <div className="img-upload-area" onClick={() => document.getElementById('img-input')?.click()}>
                    {formImage ? <img src={formImage} alt="معاينة" className="img-preview" /> : (
                      <div className="img-upload-placeholder">
                        <span style={{ fontSize: '36px' }}>🖼️</span>
                        <p>انقر لاختيار صورة من جهازك</p>
                        <small>PNG, JPG, WEBP — الحد الأقصى 5MB</small>
                      </div>
                    )}
                    <input id="img-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                  </div>
                  {formImage && (
                    <button type="button" onClick={() => setFormImage(undefined)} style={{ background: 'none', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', fontSize: '13px', alignSelf: 'flex-start' }}>
                      🗑️ حذف الصورة
                    </button>
                  )}
                  <label>اسم المادة / المنتج</label>
                  <input type="text" className="input-field" value={formName} onChange={e => setFormName(e.target.value)} disabled={isSubmitting} />
                  <label>الكمية الأولية</label>
                  <input type="number" className="input-field" value={formStock} onChange={e => setFormStock(e.target.value)} disabled={isSubmitting} />
                  <label>وحدة القياس</label>
                  <select className="input-field" value={formUnit} onChange={e => setFormUnit(e.target.value)} disabled={isSubmitting}>
                    <option value="قطعة">قطعة</option><option value="لتر">لتر</option><option value="كيلوغرام">كيلوغرام</option><option value="علبة">علبة</option><option value="أخرى">أخرى (اكتب يدوياً)</option>
                  </select>
                  {formUnit === 'أخرى' && <input type="text" placeholder="اكتب وحدة القياس..." className="input-field" value={customUnit} onChange={e => setCustomUnit(e.target.value)} disabled={isSubmitting} />}
                  <label>حد التنبيه (الإنذار عند هذه الكمية)</label>
                  <input type="number" className="input-field" value={formAlert} onChange={e => setFormAlert(e.target.value)} disabled={isSubmitting} />
                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button className="btn" onClick={saveProduct} disabled={isSubmitting}>{isSubmitting ? 'جاري الحفظ...' : (editProduct ? 'حفظ التعديلات' : 'إضافة المنتج')}</button>
                    <button className="btn btn-danger" onClick={() => setShowForm(false)}>إلغاء</button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Product Confirm */}
            {deleteId && (
              <div className="modal-overlay" onClick={() => setDeleteId(null)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                  <h3>⚠️ تأكيد الحذف</h3>
                  <p>هل أنت متأكد أنك تريد حذف هذا المنتج نهائياً من المخزن؟</p>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn btn-danger" onClick={() => handleDeleteProduct(deleteId)} disabled={isSubmitting}>{isSubmitting ? 'جاري الحذف...' : 'نعم، احذف'}</button>
                    <button className="btn" onClick={() => setDeleteId(null)}>إلغاء</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====== TAB: WORKERS ====== */}
        {activeTab === 'workers' && (
          <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div><h2>حسابات الموظفين</h2><p>إنشاء وإدارة صلاحيات وصول العمال للنظام</p></div>
              <button className="btn" style={{ width: 'auto' }} onClick={openAddWorker}>👤 إضافة موظف جديد</button>
            </div>

            <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
              <div className="stat-card"><div className="stat-icon">👥</div><div><div className="stat-value">{workers.length}</div><div className="stat-label">إجمالي الموظفين</div></div></div>
              <div className="stat-card"><div className="stat-icon" style={{ color: 'var(--success-color)' }}>✅</div><div><div className="stat-value" style={{ color: 'var(--success-color)' }}>{workers.filter(w => w.active).length}</div><div className="stat-label">موظفون نشطون</div></div></div>
              <div className="stat-card"><div className="stat-icon" style={{ color: 'var(--danger-color)' }}>🔒</div><div><div className="stat-value" style={{ color: 'var(--danger-color)' }}>{workers.filter(w => !w.active).length}</div><div className="stat-label">موظفون موقوفون</div></div></div>
            </div>

            <div className="table-container">
              <table>
                <thead><tr><th>#</th><th>الاسم الكامل</th><th>اسم المستخدم</th><th>كلمة المرور</th><th>تاريخ الإنشاء</th><th>الحالة</th><th>الإجراءات</th></tr></thead>
                <tbody>
                  {workers.map((w, i) => (
                    <tr key={w.id} style={{ opacity: w.active ? 1 : 0.55 }}>
                      <td>{i + 1}</td>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><div className="avatar">{w.name.charAt(0)}</div><strong>{w.name}</strong></div></td>
                      <td><code className="code-tag">{w.username}</code></td>
                      <td><code className="code-tag">{w.password}</code></td>
                      <td style={{ color: 'var(--text-muted)' }}>{w.createdAt}</td>
                      <td><span className={`badge ${w.active ? 'badge-success' : 'badge-danger'}`}>{w.active ? '✅ نشط' : '🔒 موقوف'}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button className="btn-sm btn-edit" onClick={() => openEditWorker(w)}>✏️ تعديل</button>
                          <button className={`btn-sm ${w.active ? 'btn-warn' : 'btn-ok'}`} onClick={() => toggleWorkerStatus(w.id)}>{w.active ? '🔒 إيقاف' : '✅ تفعيل'}</button>
                          <button className="btn-sm btn-del" onClick={() => setDeleteWorkerId(w.id)}>🗑️ حذف</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {workers.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>لا يوجد موظفون بعد.</p>}
            </div>

            {/* Worker Form Modal */}
            {showWorkerForm && (
              <div className="modal-overlay" onClick={() => setShowWorkerForm(false)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                  <h3>{editWorker ? '✏️ تعديل حساب الموظف' : '👤 إضافة موظف جديد'}</h3>
                  {workerError && <div className="form-error">⚠️ {workerError}</div>}
                  <label>الاسم الكامل للموظف</label>
                  <input type="text" className="input-field" value={wName} onChange={e => setWName(e.target.value)} disabled={isSubmitting} />
                  <label>اسم المستخدم (للدخول للنظام)</label>
                  <input type="text" className="input-field" value={wUsername} onChange={e => setWUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} disabled={isSubmitting} />
                  <label>كلمة المرور</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showPass ? 'text' : 'password'} className="input-field" value={wPassword} onChange={e => setWPassword(e.target.value)} style={{ paddingLeft: '50px' }} disabled={isSubmitting} />
                    <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }}>{showPass ? '🙈' : '👁️'}</button>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
                    <button className="btn" onClick={saveWorker} disabled={isSubmitting}>{isSubmitting ? 'جاري الحفظ...' : (editWorker ? 'حفظ التعديلات' : 'إنشاء الحساب')}</button>
                    <button className="btn btn-danger" onClick={() => setShowWorkerForm(false)}>إلغاء</button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Worker Confirm */}
            {deleteWorkerId && (
              <div className="modal-overlay" onClick={() => setDeleteWorkerId(null)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                  <h3>⚠️ تأكيد الحذف</h3>
                  <p>هل أنت متأكد من حذف حساب هذا الموظف؟ لن يتمكن من الدخول للنظام بعد الحذف.</p>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn btn-danger" onClick={() => handleDeleteWorker(deleteWorkerId)} disabled={isSubmitting}>{isSubmitting ? 'جاري الحذف...' : 'نعم، احذف الحساب'}</button>
                    <button className="btn" onClick={() => setDeleteWorkerId(null)}>إلغاء</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====== TAB: REPORTS ====== */}
        {activeTab === 'reports' && (() => {
          const now = new Date();
          const filtered = history.filter(h => {
            if (h.type !== 'consume') return false;
            if (reportPeriod === 'all') return true;
            
            // Note: Since we recently added createdAt to the App state, existing transactions might not have it in the local array if not re-fetched properly.
            // We'll parse it. If unavailable, fallback to string parsing or just include it.
            let tDate = new Date();
            if (h.createdAt) {
              tDate = new Date(h.createdAt);
            } else {
              // Attempt to parse 'DD/MM/YYYY' ar-DZ string if possible, else skip filtering correctly for old data
              tDate = new Date(); 
            }
            
            const diffDays = (now.getTime() - tDate.getTime()) / (1000 * 3600 * 24);
            if (reportPeriod === 'today') return diffDays <= 1;
            if (reportPeriod === 'week') return diffDays <= 7;
            if (reportPeriod === 'month') return diffDays <= 30;
            return true;
          });

          const map = new Map<string, { qty: number, unit: string }>();
          filtered.forEach(h => {
            const p = products.find(prod => prod.name === h.product);
            const unit = p ? p.unit : 'قطعة';
            if (!map.has(h.product)) map.set(h.product, { qty: 0, unit });
            map.get(h.product)!.qty += h.qty;
          });
          const reportData = Array.from(map.entries())
            .map(([name, data]) => ({ name, qty: data.qty, unit: data.unit }))
            .sort((a, b) => b.qty - a.qty);

          const totalConsumed = reportData.reduce((sum, item) => sum + item.qty, 0);

          return (
            <div>
              <div className="page-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h2>التقارير الشاملة</h2>
                    <p>إحصائيات استهلاك المواد خلال فترات زمنية محددة</p>
                  </div>
                  <button className="btn print-hide" style={{ width: 'auto', background: '#0f172a' }} onClick={() => window.print()}>
                    🖨️ طباعة التقرير (PDF)
                  </button>
                </div>
              </div>

              <div className="print-hide" style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button className={`btn-toggle ${reportPeriod === 'today' ? 'active' : ''}`} onClick={() => setReportPeriod('today')}>اليوم</button>
                <button className={`btn-toggle ${reportPeriod === 'week' ? 'active' : ''}`} onClick={() => setReportPeriod('week')}>هذا الأسبوع</button>
                <button className={`btn-toggle ${reportPeriod === 'month' ? 'active' : ''}`} onClick={() => setReportPeriod('month')}>هذا الشهر</button>
                <button className={`btn-toggle ${reportPeriod === 'all' ? 'active' : ''}`} onClick={() => setReportPeriod('all')}>كل الأوقات</button>
              </div>

              <div className="grid">
                <div className="card" style={{ border: '2px solid var(--primary-color)' }}>
                  <div className="card-icon">📤</div>
                  <h3>إجمالي المواد المسحوبة</h3>
                  <p className="stock-value">{totalConsumed.toLocaleString()}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>عنصر خلال الفترة المحددة</p>
                </div>
              </div>

              <div className="table-container">
                <h3 style={{ marginBottom: '16px' }}>تفاصيل الاستهلاك حسب المنتج</h3>
                <table>
                  <thead><tr><th>الترتيب</th><th>المنتج</th><th>الكمية المستهلكة</th><th>الوحدة</th></tr></thead>
                  <tbody>
                    {reportData.map((item, index) => (
                      <tr key={item.name}>
                        <td style={{ fontWeight: 'bold', color: 'var(--text-muted)' }}>#{index + 1}</td>
                        <td><strong>{item.name}</strong></td>
                        <td style={{ color: 'var(--danger-color)', fontWeight: 'bold' }}>{item.qty}</td>
                        <td>{item.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {reportData.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>لا توجد عمليات سحب في هذه الفترة.</p>}
              </div>
            </div>
          );
        })()}

        {/* ====== TAB: HISTORY ====== */}
        {activeTab === 'history' && (
          <div>
            <div className="page-header">
              <h2>سجل الحركات</h2>
              <p>جميع عمليات السحب والإضافة بتفصيلها الكامل</p>
            </div>
            <div className="table-container">
              <table>
                <thead><tr><th>المنفذ</th><th>المادة</th><th>العملية</th><th>الكمية</th><th>التاريخ والوقت</th></tr></thead>
                <tbody>
                  {history.map(h => (
                    <tr key={h.id}>
                      <td><strong>{h.worker}</strong></td>
                      <td>{h.product}</td>
                      <td><span className={`badge ${h.type === 'consume' ? 'badge-danger' : 'badge-success'}`}>{h.type === 'consume' ? '📤 سحب' : '📥 إضافة'}</span></td>
                      <td style={{ fontWeight: 'bold', color: h.type === 'consume' ? 'var(--danger-color)' : 'var(--success-color)' }}>{h.type === 'consume' ? '-' : '+'}{h.qty}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{h.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {history.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>لا توجد سجلات بعد.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
