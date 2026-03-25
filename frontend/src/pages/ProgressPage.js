import React, { useState, useEffect } from 'react';
import { getMyProgress, addProgressLog, deleteProgressLog } from '../utils/api';
import SidebarLayout from '../components/SidebarLayout';

const METRICS=['weight','chest','waist','hips','bicep'];
const METRIC_LABELS={weight:'Weight (kg)',chest:'Chest (cm)',waist:'Waist (cm)',hips:'Hips (cm)',bicep:'Bicep (cm)'};
const METRIC_COLORS={weight:'#e8ff00',chest:'#44ff88',waist:'#ff4444',hips:'#ff9500',bicep:'#00cfff'};
const EMPTY={date:new Date().toISOString().slice(0,10),weight:'',chest:'',waist:'',hips:'',bicep:'',note:''};

const ChartLine = ({ logs, metric }) => {
  const vals = logs.map(l=>l[metric]).filter(Boolean);
  if(vals.length<2) return <div style={{color:'var(--text-dim)',fontSize:13,padding:'20px 0'}}>Need at least 2 entries to show chart.</div>;
  const min=Math.min(...vals)-2, max=Math.max(...vals)+2;
  const W=500,H=120;
  const x=(i)=>(i/(vals.length-1))*(W-40)+20;
  const y=(v)=>H-20-((v-min)/(max-min))*(H-40);
  const color=METRIC_COLORS[metric];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:120}}>
      <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"
        points={vals.map((v,i)=>`${x(i)},${y(v)}`).join(' ')} />
      {vals.map((v,i)=>(
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r="4" fill={color}/>
          <text x={x(i)} y={y(v)-10} textAnchor="middle" fill={color} fontSize="11" fontFamily="Bebas Neue">{v}</text>
        </g>
      ))}
      {logs.map((l,i)=>(
        <text key={i} x={x(i)} y={H-4} textAnchor="middle" fill="#555" fontSize="10">{l.date?.slice(5)}</text>
      ))}
    </svg>
  );
};

export default function ProgressPage() {
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [activeMetric, setActiveMetric] = useState('weight');
  const [tab, setTab] = useState('chart');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  const showToast=(msg)=>{setToast(msg);setTimeout(()=>setToast(''),3000);};

  useEffect(()=>{
    getMyProgress().then(res=>{setLogs(res.data.logs||[]);}).catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if(!form.weight) return showToast('Weight is required.');
    try {
      const res = await addProgressLog(form);
      setLogs(prev=>[...prev,res.data.log].sort((a,b)=>new Date(a.date)-new Date(b.date)));
      setForm(EMPTY);
      setTab('chart');
      showToast('✓ Measurement saved!');
      if(res.data.newAchievements?.length>0) setTimeout(()=>showToast(`🏆 ${res.data.newAchievements[0].title}!`),1500);
    } catch(err){ showToast(err.response?.data?.message||'Failed to save.'); }
  };

  const handleDelete = async (id) => {
    try { await deleteProgressLog(id); setLogs(prev=>prev.filter(l=>l._id!==id)); showToast('Deleted.'); } catch {}
  };

  const sorted = [...logs].sort((a,b)=>new Date(a.date)-new Date(b.date));
  const latest = sorted[sorted.length-1];
  const first  = sorted[0];
  const getDelta=(m)=>{
    if(!latest||!first||sorted.length<2) return null;
    return (latest[m]-first[m]).toFixed(1);
  };

  return (
    <SidebarLayout title="Progress Tracker">
      {toast && <div className="toast">{toast}</div>}

      {latest&&(
        <div className="progress-summary">
          {METRICS.map(m=>{
            const d=getDelta(m);
            const isGood=(m==='waist'||m==='hips')?parseFloat(d)<0:parseFloat(d)>0;
            return (
              <div key={m} className={`ps-card ${activeMetric===m?'active':''}`}
                onClick={()=>setActiveMetric(m)} style={{'--psc':METRIC_COLORS[m]}}>
                <div className="psc-label">{METRIC_LABELS[m].split(' ')[0]}</div>
                <div className="psc-val" style={{color:METRIC_COLORS[m]}}>{latest[m]||'—'}</div>
                {d!==null&&<div className={`psc-delta ${isGood?'good':'bad'}`}>{parseFloat(d)>0?'▲':'▼'} {Math.abs(d)}</div>}
              </div>
            );
          })}
        </div>
      )}

      <div className="prog-tabs">
        <button className={tab==='chart'?'active':''} onClick={()=>setTab('chart')}>📈 Chart</button>
        <button className={tab==='log'?'active':''} onClick={()=>setTab('log')}>📋 History</button>
        <button className={tab==='add'?'active':''} onClick={()=>setTab('add')}>➕ Add Entry</button>
      </div>

      {tab==='chart'&&(
        <div>
          <div className="chart-card">
            <div className="chart-header">
              <h3>{METRIC_LABELS[activeMetric]} Over Time</h3>
              <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                {METRICS.map(m=>(
                  <button key={m} className="metric-chip"
                    style={activeMetric===m?{background:METRIC_COLORS[m],color:'#000',borderColor:METRIC_COLORS[m]}:{}}
                    onClick={()=>setActiveMetric(m)}>{m}</button>
                ))}
              </div>
            </div>
            {loading?<div className="spinner"/>:<ChartLine logs={sorted} metric={activeMetric}/>}
            {getDelta(activeMetric)!==null&&(
              <div className="chart-delta">Total change: <strong style={{color:METRIC_COLORS[activeMetric]}}>{parseFloat(getDelta(activeMetric))>0?'+':''}{getDelta(activeMetric)}</strong></div>
            )}
          </div>
        </div>
      )}

      {tab==='log'&&(
        <div className="users-table-wrap">
          {sorted.length===0?<div className="empty-state"><div>📊</div><p>No measurements yet.</p></div>:(
            <table>
              <thead><tr><th>Date</th><th>Weight</th><th>Chest</th><th>Waist</th><th>Hips</th><th>Bicep</th><th>Notes</th><th></th></tr></thead>
              <tbody>
                {[...sorted].reverse().map(log=>(
                  <tr key={log._id}>
                    <td>{log.date?.slice(0,10)}</td>
                    <td style={{color:METRIC_COLORS.weight}}>{log.weight} kg</td>
                    <td>{log.chest||'—'}</td>
                    <td>{log.waist||'—'}</td>
                    <td>{log.hips||'—'}</td>
                    <td style={{color:METRIC_COLORS.bicep}}>{log.bicep||'—'}</td>
                    <td style={{color:'var(--text-dim)',fontSize:12}}>{log.note}</td>
                    <td><button className="del-btn" onClick={()=>handleDelete(log._id)}>Del</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab==='add'&&(
        <div className="add-log-form">
          <h3 style={{fontFamily:'Bebas Neue,sans-serif',fontSize:24,marginBottom:20}}>Log Today's Measurements</h3>
          <form onSubmit={handleAdd}>
            <div className="log-form-grid">
              <div className="field"><label>Date</label><input type="date" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/></div>
              <div className="field"><label>Weight (kg) *</label><input type="number" step="0.1" placeholder="e.g. 75.5" value={form.weight} onChange={e=>setForm(p=>({...p,weight:e.target.value}))}/></div>
              <div className="field"><label>Chest (cm)</label><input type="number" step="0.1" placeholder="e.g. 96" value={form.chest} onChange={e=>setForm(p=>({...p,chest:e.target.value}))}/></div>
              <div className="field"><label>Waist (cm)</label><input type="number" step="0.1" placeholder="e.g. 82" value={form.waist} onChange={e=>setForm(p=>({...p,waist:e.target.value}))}/></div>
              <div className="field"><label>Hips (cm)</label><input type="number" step="0.1" placeholder="e.g. 96" value={form.hips} onChange={e=>setForm(p=>({...p,hips:e.target.value}))}/></div>
              <div className="field"><label>Bicep (cm)</label><input type="number" step="0.1" placeholder="e.g. 34" value={form.bicep} onChange={e=>setForm(p=>({...p,bicep:e.target.value}))}/></div>
            </div>
            <div className="field"><label>Notes</label><input type="text" placeholder="How are you feeling?" value={form.note} onChange={e=>setForm(p=>({...p,note:e.target.value}))}/></div>
            <button type="submit" className="btn btn-primary" style={{marginTop:8,maxWidth:240}}>Save Measurement →</button>
          </form>
        </div>
      )}
    </SidebarLayout>
  );
}
