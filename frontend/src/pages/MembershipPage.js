import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { createOrder, verifyPayment, dummyConfirm, getMyMembership } from '../utils/api';
import SidebarLayout from '../components/SidebarLayout';

const BASE_PLANS = [
  { id:'day',     name:'Day Pass',    icon:'☀️', color:'#00cfff', price:{once:299},               billing:'once',    days:1,   description:'Full gym access for one day.', features:['Full gym access 1 day','All equipment','Locker and shower'], notIncluded:['Class booking','Personal training'] },
  { id:'monthly', name:'Monthly',     icon:'📆', color:'#e8ff00', price:{monthly:1299,yearly:999}, billing:'recurring',days:30, description:'Flexible month-to-month. Cancel anytime.', features:['Unlimited gym access','Unlimited classes','Progress tracking','Nutrition guide'], notIncluded:['Personal training'] },
  { id:'yearly',  name:'Annual',      icon:'🏆', color:'#ff9500', price:{monthly:999,yearly:749},  billing:'recurring',days:365,popular:true,description:'Best value — save 42%.', features:['Everything in Monthly','2 free PT sessions/mo','Priority booking','Dedicated locker','2 guest passes/mo'], notIncluded:[] },
  { id:'online',  name:'Online Only', icon:'💻', color:'#44ff88', price:{monthly:499,yearly:349},  billing:'recurring',days:30, description:'Train from home with live streams.', features:['200+ on-demand videos','Live stream 5x/week','App progress tracking'], notIncluded:['Physical gym access'] },
];

const ADDON_PLAN = {
  id:'pt', name:'Personal Training Add-On', icon:'🎯', color:'#ff44aa',
  price:{monthly:3999,yearly:2999}, billing:'recurring', days:30,
  description:'Add 1-on-1 coaching to any base plan.',
  features:['8 PT sessions/month','Custom workout plan','Form correction','Nutrition by trainer','WhatsApp trainer access'],
};

export default function MembershipPage() {
  const { membership, updateMembership } = useAuth();
  const [billing,     setBilling]     = useState('monthly');
  const [selectedBase, setSelectedBase] = useState(null);
  const [addonSelected, setAddonSelected] = useState(false);
  const [loading,     setLoading]     = useState(null);
  const [toast,       setToast]       = useState('');
  const [toastType,   setToastType]   = useState('success');
  const [history,     setHistory]     = useState([]);
  const [tab,         setTab]         = useState('plans');
  const [rzpWarning,  setRzpWarning]  = useState(false);
  const [dummyModal,  setDummyModal]  = useState(null); 

  const showToast = (msg, type = 'success') => { setToast(msg); setToastType(type); setTimeout(() => setToast(''), 4000); };

  useEffect(() => {
    getMyMembership().then(r => setHistory(r.data.history || [])).catch(() => {});
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => { try { document.body.removeChild(script); } catch {} };
  }, []);

  const getPrice = (plan) => {
    if (plan.billing === 'once') return plan.price.once;
    return billing === 'yearly' ? plan.price.yearly : plan.price.monthly;
  };

  const totalPrice = () => {
    if (!selectedBase) return 0;
    let p = getPrice(selectedBase);
    if (addonSelected) p += getPrice(ADDON_PLAN);
    if (billing === 'yearly' && selectedBase.billing !== 'once') p = p; // already monthly, multiply for display
    return p;
  };

  const handleBuyPlan = async (plan) => {
    setLoading(plan.id);
    try {
      const res = await createOrder({
        planId: plan.id,
        billingCycle: billing,
        addonPlanId: addonSelected ? ADDON_PLAN.id : undefined,
      });

      // ── DUMMY MODE: show simulated checkout ──────────────────────────────
      if (res.data.dummyMode) {
        setDummyModal({
          membershipId: res.data.membershipId,
          planName:     res.data.planName,
          amount:       res.data.amount / 100,
        });
        setLoading(null);
        return;
      }

      // ── REAL RAZORPAY ────────────────────────────────────────────────────
      const { orderId, amount, currency, membershipId, keyId, planName, userEmail, userName, userPhone } = res.data;

      if (!window.Razorpay) {
        showToast('Razorpay not loaded. Check your internet.', 'error');
        setLoading(null);
        return;
      }

      const rzp = new window.Razorpay({
        key: keyId, amount, currency,
        name: 'GymApp', description: planName, order_id: orderId,
        prefill: { name: userName, email: userEmail, contact: userPhone },
        theme: { color: '#e8ff00' },
        handler: async (response) => {
          try {
            const vRes = await verifyPayment({
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              membershipId,
            });
            updateMembership(vRes.data.membership);
            showToast('✓ Payment successful! Membership activated.');
            setTab('status');
            setSelectedBase(null);
            setAddonSelected(false);
            getMyMembership().then(r => setHistory(r.data.history || [])).catch(() => {});
          } catch (err) {
            showToast(err.response?.data?.message || 'Verification failed.', 'error');
          }
        },
        modal: { ondismiss: () => showToast('Payment cancelled.', 'error') },
      });
      rzp.on('payment.failed', r => showToast('Payment failed: ' + r.error.description, 'error'));
      rzp.open();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not initiate payment.', 'error');
    } finally { setLoading(null); }
  };

  // ── Dummy payment confirm ─────────────────────────────────────────────────
  const handleDummyConfirm = async (method) => {
    if (!dummyModal) return;
    try {
      const res = await dummyConfirm({ membershipId: dummyModal.membershipId, method });
      updateMembership(res.data.membership);
      setDummyModal(null);
      setSelectedBase(null);
      setAddonSelected(false);
      showToast(`✓ ${dummyModal.planName} activated! (Demo mode)`);
      setTab('status');
      getMyMembership().then(r => setHistory(r.data.history || [])).catch(() => {});
    } catch (err) {
      showToast(err.response?.data?.message || 'Confirmation failed.', 'error');
    }
  };

  const isActive  = membership?.status === 'active';
  const daysLeft  = membership?.endDate ? Math.max(0, Math.ceil((new Date(membership.endDate) - Date.now()) / 86400000)) : 0;
  const totalDays = membership?.plan?.billingCycle === 'yearly' ? 365 : 30;

  return (
    <>
    <SidebarLayout title="Membership">
      {toast && <div className={`toast ${toastType === 'error' ? 'toast-error' : ''}`}>{toast}</div>}

      <div className="prog-tabs" style={{ marginBottom: 24 }}>
        <button className={tab === 'plans'   ? 'active' : ''} onClick={() => setTab('plans')}>💳 Plans</button>
        <button className={tab === 'status'  ? 'active' : ''} onClick={() => setTab('status')}>✅ My Status</button>
        <button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>🧾 History</button>
      </div>

      {/* ── Razorpay not configured warning ── */}
      {rzpWarning && (
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          <strong>⚠ Payment gateway not configured.</strong><br />
          Add your Razorpay keys to <code>backend/.env</code>:<br />
          <code>RAZORPAY_KEY_ID=rzp_test_xxxx</code><br />
          <code>RAZORPAY_KEY_SECRET=xxxxxxxxxxxx</code><br />
          Get test keys free at{' '}
          <a href="https://razorpay.com" target="_blank" rel="noreferrer" style={{ color: 'var(--acid)' }}>razorpay.com</a>
          {' → Dashboard → Settings → API Keys'}
          <button style={{ float: 'right', background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: 18 }}
            onClick={() => setRzpWarning(false)}>✕</button>
        </div>
      )}

      {/* ── Plans Tab ── */}
      {tab === 'plans' && (
        <>
          <div className="membership-header">
            <div>
              <h2 style={{ fontFamily: 'Bebas Neue,sans-serif', fontSize: 32, letterSpacing: 1 }}>Choose Your Plan</h2>
              <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>🔒 Secured by Razorpay · UPI · Cards · NetBanking · Wallets</p>
            </div>
            <div className="billing-toggle">
              <button className={billing === 'monthly' ? 'active' : ''} onClick={() => setBilling('monthly')}>Monthly</button>
              <button className={billing === 'yearly'  ? 'active' : ''} onClick={() => setBilling('yearly')}>
                Yearly <span className="save-badge">Save 42%</span>
              </button>
            </div>
          </div>

          {/* Base Plans */}
          <div className="plans-grid">
            {BASE_PLANS.map(plan => {
              const price     = getPrice(plan);
              const isCurrent = isActive && membership?.plan?.id === plan.id;
              const isStaged  = selectedBase?.id === plan.id;

              return (
                <div key={plan.id}
                  className={`plan-card ${plan.popular ? 'popular' : ''} ${isCurrent ? 'selected' : ''} ${isStaged ? 'staged' : ''}`}
                  style={{ '--pc': plan.color }}>

                  {plan.popular  && <div className="popular-badge">⭐ Most Popular</div>}
                  {isCurrent     && <div className="popular-badge" style={{ background: '#44ff8822', color: '#44ff88', right: 16, left: 'auto' }}>✓ Active</div>}
                  {isStaged && !isCurrent && <div className="popular-badge" style={{ background: plan.color + '22', color: plan.color, right: 16, left: 'auto' }}>Selected</div>}

                  <div className="plan-icon">{plan.icon}</div>
                  <h3 className="plan-name" style={{ color: plan.color }}>{plan.name}</h3>
                  <p className="plan-desc">{plan.description}</p>

                  <div className="plan-price">
                    <span className="price-amt">₹{price}{plan.billing !== 'once' ? '/mo' : ''}</span>
                    {plan.billing === 'recurring' && billing === 'yearly' && (
                      <span className="price-savings">
                        Save {Math.round(((plan.price.monthly - plan.price.yearly) / plan.price.monthly) * 100)}%
                      </span>
                    )}
                    {plan.billing === 'recurring' && billing === 'yearly' && (
                      <span className="price-note">billed ₹{price * 12}/year</span>
                    )}
                  </div>

                  <div className="plan-features">
                    {plan.features.map((f, i) => <div key={i} className="pf-item"><span style={{ color: plan.color }}>✓</span> {f}</div>)}
                    {plan.notIncluded?.map((f, i) => <div key={i} className="pf-item muted"><span>✕</span> {f}</div>)}
                  </div>

                  <button className="plan-btn"
                    style={isCurrent ? { background: plan.color, color: '#000' } : isStaged ? { background: plan.color + '33', borderColor: plan.color, color: plan.color } : {}}
                    onClick={() => setSelectedBase(isStaged ? null : plan)}
                    disabled={isCurrent}>
                    {isCurrent ? '✓ Current Plan' : isStaged ? '✓ Selected — Deselect' : 'Select Plan'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* ── Personal Training Add-On ── */}
          <div className={`addon-section ${selectedBase ? 'enabled' : 'disabled'}`}>
            <div className="addon-header">
              <div>
                <h3 style={{ fontFamily: 'Bebas Neue,sans-serif', fontSize: 22, letterSpacing: 1 }}>
                  {ADDON_PLAN.icon} {ADDON_PLAN.name}
                </h3>
                <p style={{ color: selectedBase ? 'var(--text-muted)' : 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>
                  {selectedBase ? ADDON_PLAN.description : 'Select a base plan first to enable this add-on.'}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'Bebas Neue,sans-serif', fontSize: 28, color: ADDON_PLAN.color }}>
                  +₹{getPrice(ADDON_PLAN)}/mo
                </div>
                {billing === 'yearly' && (
                  <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>billed ₹{getPrice(ADDON_PLAN) * 12}/year</div>
                )}
              </div>
            </div>

            <div className="addon-features">
              {ADDON_PLAN.features.map((f, i) => (
                <div key={i} className="pf-item"><span style={{ color: ADDON_PLAN.color }}>✓</span> {f}</div>
              ))}
            </div>

            <label className={`addon-toggle ${!selectedBase ? 'locked' : ''}`}>
              <input
                type="checkbox"
                checked={addonSelected}
                disabled={!selectedBase}
                onChange={e => setAddonSelected(e.target.checked)}
              />
              <span className="addon-toggle-track" />
              <span style={{ fontSize: 14, fontWeight: 600, color: addonSelected ? ADDON_PLAN.color : 'var(--text-muted)' }}>
                {addonSelected ? 'Add-On Included' : 'Add Personal Training'}
              </span>
            </label>
          </div>

          {/* ── Order Summary + Pay ── */}
          {selectedBase && (
            <div className="order-summary">
              <h3 style={{ fontFamily: 'Bebas Neue,sans-serif', fontSize: 22, letterSpacing: 1, marginBottom: 14 }}>
                Order Summary
              </h3>
              <div className="os-row">
                <span>{selectedBase.name}</span>
                <span>₹{getPrice(selectedBase)}{selectedBase.billing !== 'once' ? '/mo' : ''}</span>
              </div>
              {addonSelected && (
                <div className="os-row">
                  <span>{ADDON_PLAN.name}</span>
                  <span>+₹{getPrice(ADDON_PLAN)}/mo</span>
                </div>
              )}
              {billing === 'yearly' && selectedBase.billing !== 'once' && (
                <div className="os-row muted">
                  <span>Annual billing</span>
                  <span>×12 months</span>
                </div>
              )}
              <div className="os-divider" />
              <div className="os-row total">
                <span>Total {billing === 'yearly' && selectedBase.billing !== 'once' ? '(yearly)' : ''}</span>
                <span>₹{billing === 'yearly' && selectedBase.billing !== 'once'
                  ? (totalPrice() * 12).toLocaleString('en-IN')
                  : totalPrice().toLocaleString('en-IN')}
                  {selectedBase.billing === 'once' ? '' : billing === 'yearly' ? '/year' : '/month'}
                </span>
              </div>
              <button
                className="btn btn-primary"
                style={{ marginTop: 16 }}
                onClick={() => handleBuyPlan(selectedBase)}
                disabled={loading === selectedBase.id}>
                {loading === selectedBase.id
                  ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Opening payment...</>
                  : `🔒 Pay ₹${billing === 'yearly' && selectedBase.billing !== 'once' ? (totalPrice() * 12).toLocaleString('en-IN') : totalPrice().toLocaleString('en-IN')} →`
                }
              </button>
              <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 8, textAlign: 'center' }}>
                UPI · Cards · NetBanking · Wallets · EMI — all secured by Razorpay
              </div>
            </div>
          )}

          <div className="plans-note">
            <span>🔒</span>
            <span>All payments end-to-end encrypted via Razorpay. Card data never stored on our servers.</span>
          </div>
        </>
      )}

      {/* ── Status Tab ── */}
      {tab === 'status' && (
        <div>
          {isActive ? (
            <div className="membership-status-card active">
              <div className="msc-header">
                <div><div className="msc-plan">{membership.plan.name}</div><div className="msc-badge">✓ Active</div></div>
                <div className="msc-days"><div className="msc-days-num">{daysLeft}</div><div className="msc-days-label">days left</div></div>
              </div>
              <div className="msc-bar">
                <div className="msc-fill" style={{ width: `${Math.min(100, Math.round(((totalDays - daysLeft) / totalDays) * 100))}%` }} />
              </div>
              <div className="msc-dates">
                <span>Started: {new Date(membership.startDate).toLocaleDateString('en-IN')}</span>
                <span>Expires: {new Date(membership.endDate).toLocaleDateString('en-IN')}</span>
              </div>
              <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div className="msc-info"><span>💰</span><span>₹{membership.amountPaid} paid</span></div>
                <div className="msc-info"><span>💳</span><span>{membership.paymentMethod || 'Razorpay'}</span></div>
                <div className="msc-info"><span>🔖</span><span>{membership.receiptNumber}</span></div>
              </div>
              {daysLeft <= 7 && (
                <div style={{ marginTop: 14, color: 'var(--orange)', fontSize: 13 }}>
                  ⚠ Expiring soon! Renew to avoid interruption.
                </div>
              )}
            </div>
          ) : (
            <div className="membership-status-card inactive">
              <div style={{ fontSize: 48, marginBottom: 12 }}>💳</div>
              <h3>No Active Membership</h3>
              <p>Purchase a plan to unlock all gym features.</p>
              <button className="btn btn-primary" style={{ marginTop: 20, maxWidth: 200 }} onClick={() => setTab('plans')}>
                View Plans →
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── History Tab ── */}
      {tab === 'history' && (
        <div className="users-table-wrap">
          {history.length === 0 ? (
            <div className="empty-state"><div>🧾</div><p>No payment history yet.</p></div>
          ) : (
            <table>
              <thead><tr><th>Plan</th><th>Amount</th><th>Status</th><th>Method</th><th>Date</th></tr></thead>
              <tbody>
                {history.map(h => (
                  <tr key={h._id}>
                    <td>{h.plan?.name}</td>
                    <td style={{ color: 'var(--acid)' }}>₹{h.amountPaid}</td>
                    <td><span className={`badge ${h.status === 'active' ? 'badge-green' : 'badge-red'}`}>{h.status}</span></td>
                    <td>{h.paymentMethod || '—'}</td>
                    <td>{new Date(h.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </SidebarLayout>

    {/* ── Dummy Payment Modal ── */}
    {dummyModal && (
      <div className="photo-modal-overlay" onClick={() => setDummyModal(null)}>
        <div className="photo-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>

          <div className="photo-modal-header">
            <h2>💳 Demo Checkout</h2>
            <button className="photo-modal-close" onClick={() => setDummyModal(null)}>✕</button>
          </div>

          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '16px 20px', marginBottom: 4 }}>
            <div style={{ fontSize: 12, color: 'var(--text-dim)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>Order Summary</div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{dummyModal.planName}</div>
            <div style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: 36, color: 'var(--acid)', marginTop: 4 }}>
              ₹{dummyModal.amount.toLocaleString('en-IN')}
            </div>
          </div>

          <div style={{ background: 'rgba(232,255,0,0.07)', border: '1px solid rgba(232,255,0,0.25)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: 12, color: 'var(--acid)', marginBottom: 4 }}>
            ⚠ Demo Mode — No real payment. Razorpay keys not configured.
          </div>

          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
            Choose a simulated payment method:
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { method: 'upi',        icon: '📱', label: 'UPI (GPay / PhonePe / Paytm)' },
              { method: 'card',       icon: '💳', label: 'Debit / Credit Card' },
              { method: 'netbanking', icon: '🏦', label: 'Net Banking' },
              { method: 'wallet',     icon: '👛', label: 'Wallet (Paytm / Mobikwik)' },
            ].map(({ method, icon, label }) => (
              <button key={method}
                onClick={() => handleDummyConfirm(method)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  background: 'var(--surface-2)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)', padding: '13px 18px',
                  color: 'var(--text)', fontSize: 14, fontWeight: 600,
                  cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#e8ff00'; e.currentTarget.style.background = 'rgba(232,255,0,0.06)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface-2)'; }}
              >
                <span style={{ fontSize: 22 }}>{icon}</span>
                <span>{label}</span>
                <span style={{ marginLeft: 'auto', color: 'var(--acid)', fontSize: 16 }}>→</span>
              </button>
            ))}
          </div>

          <div style={{ marginTop: 14, fontSize: 11, color: 'var(--text-dim)', textAlign: 'center' }}>
            To enable real payments: add <code style={{ background: 'var(--surface-3)', padding: '1px 5px', borderRadius: 3 }}>RAZORPAY_KEY_ID</code> and{' '}
            <code style={{ background: 'var(--surface-3)', padding: '1px 5px', borderRadius: 3 }}>RAZORPAY_KEY_SECRET</code> to <code style={{ background: 'var(--surface-3)', padding: '1px 5px', borderRadius: 3 }}>backend/.env</code>
          </div>
        </div>
      </div>
    )}
    </>
  );
}