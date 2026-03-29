'use client';

import { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import toast from 'react-hot-toast';
import { CATEGORIES, UNITS } from '@/lib/constants';

interface FormState {
  item_name: string;
  category_id: string;
  quantity: string;
  unit: string;
  perishability_days: string;
  estimated_value_usd: string;
  donor_name: string;
  pickup_address: string;
  notes: string;
}

const EMPTY: FormState = {
  item_name: '', category_id: CATEGORIES[0].id, quantity: '',
  unit: CATEGORIES[0].unit, perishability_days: String(CATEGORIES[0].perishability_days),
  estimated_value_usd: '', donor_name: '', pickup_address: '', notes: '',
};

export default function AddDonationPage() {
  const [form, setForm]           = useState<FormState>(EMPTY);
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastItem, setLastItem]   = useState('');

  function setField(k: keyof FormState, v: string) {
    setForm(f => ({ ...f, [k]: v }));
  }

  function handleCategoryChange(catId: string) {
    const cat = CATEGORIES.find(c => c.id === catId);
    setForm(f => ({
      ...f,
      category_id:       catId,
      unit:              cat?.unit ?? f.unit,
      perishability_days: cat ? String(cat.perishability_days) : f.perishability_days,
    }));
  }

  async function handleSubmit() {
    if (!form.item_name || !form.quantity) {
      toast.error('Item name and quantity are required.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_name:           form.item_name,
          category_id:         form.category_id || null,
          quantity:            parseFloat(form.quantity),
          unit:                form.unit,
          perishability_days:  parseInt(form.perishability_days),
          estimated_value_usd: parseFloat(form.estimated_value_usd || '0'),
          pickup_address:      form.pickup_address || null,
          notes:               form.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to save donation.');
      setLastItem(form.item_name);
      setForm(EMPTY);
      setSubmitted(true);
      toast.success('Donation logged successfully!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  const selectedCat = CATEGORIES.find(c => c.id === form.category_id);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <div className="page-header">
          <div>
            <div className="page-title">Log Donation</div>
            <div className="page-subtitle">Record incoming food, supplies, or aid packages</div>
          </div>
        </div>

        <div className="page-body">
          {submitted && (
            <div className="alert alert-success">
              <span>✓</span>
              <div>
                <strong>{lastItem} logged successfully.</strong>
                {' '}It is now available in the matching pool.
                <div style={{ marginTop: 8 }}>
                  <button className="btn btn-sm btn-secondary" onClick={() => setSubmitted(false)}>
                    + Add Another
                  </button>
                </div>
              </div>
            </div>
          )}

          {!submitted && (
            <div style={{ maxWidth: 640 }}>
              <div className="alert alert-info">
                <span>ℹ️</span>
                Perishability auto-fills from the category default. Override as needed.
              </div>

              <div className="card">
                <div className="card-header">
                  <div className="card-title">
                    {selectedCat?.icon ?? '📦'} Donation Details
                  </div>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">Category <span className="req">*</span></label>
                    <select
                      className="form-input"
                      value={form.category_id}
                      onChange={e => handleCategoryChange(e.target.value)}
                    >
                      {CATEGORIES.map(c => (
                        <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Item Name <span className="req">*</span></label>
                    <input
                      className="form-input"
                      type="text"
                      placeholder="e.g. Organic Fuji Apples"
                      value={form.item_name}
                      onChange={e => setField('item_name', e.target.value)}
                    />
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Quantity <span className="req">*</span></label>
                      <input
                        className="form-input"
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="0"
                        value={form.quantity}
                        onChange={e => setField('quantity', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Unit</label>
                      <select
                        className="form-input"
                        value={form.unit}
                        onChange={e => setField('unit', e.target.value)}
                      >
                        {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Days Until Expiry</label>
                      <input
                        className="form-input"
                        type="number"
                        min="1"
                        value={form.perishability_days}
                        onChange={e => setField('perishability_days', e.target.value)}
                      />
                      {selectedCat && (
                        <div className="form-hint">
                          Default for {selectedCat.name}: {selectedCat.perishability_days}d
                        </div>
                      )}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Est. Value (USD)</label>
                      <input
                        className="form-input"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={form.estimated_value_usd}
                        onChange={e => setField('estimated_value_usd', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Donor / Organization</label>
                    <input
                      className="form-input"
                      type="text"
                      placeholder="Name or organization"
                      value={form.donor_name}
                      onChange={e => setField('donor_name', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Pickup Address</label>
                    <input
                      className="form-input"
                      type="text"
                      placeholder="Street address for collection"
                      value={form.pickup_address}
                      onChange={e => setField('pickup_address', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      placeholder="Storage requirements, allergens, special handling..."
                      value={form.notes}
                      onChange={e => setField('notes', e.target.value)}
                    />
                  </div>

                  <button
                    className="btn btn-primary btn-lg"
                    onClick={handleSubmit}
                    disabled={loading || !form.item_name || !form.quantity}
                  >
                    {loading ? <span className="spinner" /> : null}
                    {loading ? 'Saving…' : '✓ Log Donation'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
