'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import toast from 'react-hot-toast';
import { CATEGORIES, UNITS, URGENCY_LABELS } from '@/lib/constants';
import type { Recipient } from '@/types';

interface FormState {
  recipient_id: string;
  item_name: string;
  category_id: string;
  quantity_needed: string;
  unit: string;
  urgency: number;
  urgency_reason: string;
  needed_by_days: string;
  notes: string;
}

const EMPTY: FormState = {
  recipient_id: '', item_name: '', category_id: CATEGORIES[0].id,
  quantity_needed: '', unit: CATEGORIES[0].unit,
  urgency: 3, urgency_reason: '', needed_by_days: '7', notes: '',
};

const URGENCY_COLORS: Record<number, string> = {
  1: '#5c7a6d', 2: '#9bb5a8', 3: '#4db8ff', 4: '#ffb340', 5: '#ff5757',
};

export default function AddDemandPage() {
  const [form, setForm]           = useState<FormState>(EMPTY);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastItem, setLastItem]   = useState('');

  useEffect(() => {
    fetch('/api/demand/recipients')
      .then(r => r.json())
      .then(d => {
        setRecipients(d.recipients ?? []);
        if (d.recipients?.length) setForm(f => ({ ...f, recipient_id: d.recipients[0].id }));
      })
      .catch(() => toast.error('Could not load recipients.'));
  }, []);

  function setField(k: keyof FormState, v: string | number) {
    setForm(f => ({ ...f, [k]: v }));
  }

  function handleCategoryChange(catId: string) {
    const cat = CATEGORIES.find(c => c.id === catId);
    setForm(f => ({ ...f, category_id: catId, unit: cat?.unit ?? f.unit }));
  }

  async function handleSubmit() {
    if (!form.recipient_id || !form.item_name || !form.quantity_needed) {
      toast.error('Recipient, item name, and quantity are required.');
      return;
    }
    if (form.urgency >= 4 && !form.urgency_reason.trim()) {
      toast.error('Urgency reason is required for High / Emergency level.');
      return;
    }
    setLoading(true);
    try {
      const neededBy = new Date();
      neededBy.setDate(neededBy.getDate() + parseInt(form.needed_by_days || '7'));

      const res = await fetch('/api/demand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_id:   form.recipient_id,
          item_name:      form.item_name,
          category_id:    form.category_id || null,
          quantity_needed: parseFloat(form.quantity_needed),
          unit:           form.unit,
          urgency:        form.urgency,
          urgency_reason: form.urgency_reason || null,
          needed_by:      neededBy.toISOString(),
          notes:          form.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to submit demand.');
      setLastItem(form.item_name);
      setForm(f => ({ ...EMPTY, recipient_id: f.recipient_id }));
      setSubmitted(true);
      toast.success('Demand request submitted!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  const selectedRecipient = recipients.find(r => r.id === form.recipient_id);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <div className="page-header">
          <div>
            <div className="page-title">Demand Request</div>
            <div className="page-subtitle">Submit a recipient's need for the next matching run</div>
          </div>
        </div>

        <div className="page-body">
          {submitted && (
            <div className="alert alert-success">
              <span>✓</span>
              <div>
                <strong>{lastItem} request submitted.</strong>{' '}
                It will be considered in the next allocation run.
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
              {/* Recipient card */}
              {selectedRecipient && (
                <div className="card" style={{ marginBottom: 18, background: 'var(--bg-3)' }}>
                  <div className="card-body" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ fontSize: 32 }}>🏘️</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{selectedRecipient.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                        {selectedRecipient.address} · {selectedRecipient.neighborhood} · Household: {selectedRecipient.household_size}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-3)', letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>Vulnerability</div>
                      <div style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 24,
                        fontWeight: 800,
                        color: selectedRecipient.vulnerability_score >= 8 ? 'var(--red)' : 'var(--amber)',
                      }}>
                        {selectedRecipient.vulnerability_score}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="card">
                <div className="card-header">
                  <div className="card-title">📋 Demand Details</div>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">Recipient <span className="req">*</span></label>
                    <select
                      className="form-input"
                      value={form.recipient_id}
                      onChange={e => setField('recipient_id', e.target.value)}
                    >
                      {recipients.length === 0 && <option value="">Loading recipients…</option>}
                      {recipients.map(r => (
                        <option key={r.id} value={r.id}>{r.name} — {r.neighborhood}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Category</label>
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
                      <label className="form-label">Item Needed <span className="req">*</span></label>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="e.g. Fresh vegetables"
                        value={form.item_name}
                        onChange={e => setField('item_name', e.target.value)}
                      />
                    </div>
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
                        value={form.quantity_needed}
                        onChange={e => setField('quantity_needed', e.target.value)}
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

                  <div className="form-group">
                    <label className="form-label">Urgency Level <span className="req">*</span></label>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      {([1,2,3,4,5] as const).map(u => (
                        <button
                          key={u}
                          type="button"
                          className={`btn btn-sm ${form.urgency === u ? 'btn-primary' : 'btn-ghost'}`}
                          style={form.urgency === u ? { background: URGENCY_COLORS[u], color: '#0a0f0d' } : {}}
                          onClick={() => setField('urgency', u)}
                        >
                          {u} — {URGENCY_LABELS[u]}
                        </button>
                      ))}
                    </div>
                    <div className="form-hint">5 = Emergency / immediate need. 1 = Routine restock.</div>
                  </div>

                  {form.urgency >= 4 && (
                    <div className="form-group">
                      <label className="form-label">Urgency Reason <span className="req">*</span></label>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="Describe the urgent situation"
                        value={form.urgency_reason}
                        onChange={e => setField('urgency_reason', e.target.value)}
                      />
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">Needed By (Days From Now)</label>
                    <input
                      className="form-input"
                      type="number"
                      min="1"
                      value={form.needed_by_days}
                      onChange={e => setField('needed_by_days', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      placeholder="Dietary restrictions, preferences, household notes…"
                      value={form.notes}
                      onChange={e => setField('notes', e.target.value)}
                    />
                  </div>

                  <button
                    className="btn btn-primary btn-lg"
                    onClick={handleSubmit}
                    disabled={loading || !form.recipient_id || !form.item_name || !form.quantity_needed}
                  >
                    {loading ? <span className="spinner" /> : null}
                    {loading ? 'Submitting…' : '✓ Submit Demand Request'}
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
