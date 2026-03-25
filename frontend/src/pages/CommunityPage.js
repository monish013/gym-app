import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getCommunityFeed, postCommunity, likePost, deletePost,
  getDMs, sendDM, getDMContacts, getMembers
} from '../utils/api';
import SidebarLayout from '../components/SidebarLayout';

export default function CommunityPage() {
  const { user } = useAuth();
  const [tab, setTab]               = useState('community');
  const [posts, setPosts]           = useState([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [newPost, setNewPost]       = useState('');
  const [posting, setPosting]       = useState(false);
  const [postError, setPostError]   = useState('');
  const [dmContacts, setDmContacts] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [activeDM, setActiveDM]     = useState(null);
  const [dmMessages, setDmMessages] = useState([]);
  const [dmInput, setDmInput]       = useState('');
  const [dmError, setDmError]       = useState('');
  const [sending, setSending]       = useState(false);
  const [toast, setToast]           = useState('');
  const [showNewDM, setShowNewDM]   = useState(false);
  const messagesEndRef = useRef(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchFeed = useCallback(() => {
    setFeedLoading(true);
    getCommunityFeed()
      .then(r => setPosts(r.data.messages || []))
      .catch(() => setPosts([]))
      .finally(() => setFeedLoading(false));
  }, []);

  useEffect(() => {
    if (tab === 'community') fetchFeed();
    if (tab === 'dms') {
      getDMContacts().then(r => setDmContacts(r.data.contacts || [])).catch(() => {});
      getMembers().then(r => setAllMembers(r.data.members || [])).catch(() => {});
    }
  }, [tab, fetchFeed]);

  useEffect(() => {
    if (activeDM) {
      getDMs(activeDM._id).then(r => setDmMessages(r.data.messages || [])).catch(() => {});
    }
  }, [activeDM]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dmMessages]);

  const handlePost = async () => {
    if (!newPost.trim()) return;
    setPosting(true); setPostError('');
    try {
      const res = await postCommunity({ content: newPost.trim() });
      // Add new post at the END (latest), then re-sort by createdAt ascending
      setPosts(prev => [...prev, res.data.message]);
      setNewPost('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to post.';
      setPostError(err.response?.data?.blocked ? '🚫 ' + msg : msg);
    } finally { setPosting(false); }
  };

  const handleLike = async (postId) => {
    try {
      const res = await likePost(postId);
      setPosts(prev => prev.map(p =>
        p._id === postId
          ? { ...p, likes: res.data.liked
              ? [...(p.likes || []), user._id]
              : (p.likes || []).filter(id => id !== user._id) }
          : p
      ));
    } catch {}
  };

  const handleDelete = async (postId) => {
    try {
      await deletePost(postId);
      setPosts(prev => prev.filter(p => p._id !== postId));
      showToast('Post deleted.');
    } catch {}
  };

  // Share achievement to community
  const handleShareAchievement = async (text) => {
    try {
      const res = await postCommunity({ content: text });
      setPosts(prev => [...prev, res.data.message]);
      showToast('✓ Shared to community!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not share.');
    }
  };

  const handleSendDM = async () => {
    if (!dmInput.trim() || !activeDM) return;
    setSending(true); setDmError('');
    try {
      const res = await sendDM(activeDM._id, { content: dmInput.trim() });
      setDmMessages(prev => [...prev, res.data.message]);
      setDmInput('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send.';
      setDmError(err.response?.data?.blocked ? '🚫 ' + msg : msg);
    } finally { setSending(false); }
  };

  const timeAgo = (dateStr) => {
    const diff = (Date.now() - new Date(dateStr)) / 1000;
    if (diff < 60)    return 'just now';
    if (diff < 3600)  return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  };

  // Safe initials — works even if sender is just an ID string
  const getSenderInitials = (name) =>
    name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  const getSenderName = (sender) => {
    if (!sender) return 'Member';
    if (typeof sender === 'string') return 'Member'; // unpopulated ObjectId
    return sender.name || 'Member';
  };

  const getSenderId = (sender) => {
    if (!sender) return null;
    if (typeof sender === 'string') return sender;
    return sender._id;
  };

  // Display posts oldest → newest (chronological feed)
  const displayPosts = [...posts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return (
    <SidebarLayout title="Community">
      {toast && <div className="toast">{toast}</div>}

      <div className="prog-tabs" style={{ marginBottom: 20 }}>
        <button className={tab === 'community' ? 'active' : ''} onClick={() => setTab('community')}>🌍 Community Feed</button>
        <button className={tab === 'dms' ? 'active' : ''} onClick={() => setTab('dms')}>💬 Direct Messages</button>
        <button className={tab === 'share' ? 'active' : ''} onClick={() => setTab('share')}>🏆 Share Achievement</button>
      </div>

      {/* ── Community Feed ── */}
      {tab === 'community' && (
        <div className="community-layout">
          {/* Composer */}
          <div className="composer">
            <div className="composer-avatar">{getSenderInitials(user?.name)}</div>
            <div className="composer-right">
              <textarea
                className="composer-input"
                placeholder="Share something with the GymApp community... 💪"
                value={newPost}
                onChange={e => { setNewPost(e.target.value); setPostError(''); }}
                rows={3}
                maxLength={1000}
              />
              {postError && <div className="blocked-msg">{postError}</div>}
              <div className="composer-footer">
                <span className="char-count">{newPost.length}/1000</span>
                <button className="compose-btn" onClick={handlePost} disabled={posting || !newPost.trim()}>
                  {posting ? 'Posting...' : 'Post →'}
                </button>
              </div>
            </div>
          </div>

          <div className="policy-notice">
            🛡 Community guidelines: Be respectful. Inappropriate or 18+ content is automatically blocked.
          </div>

          {/* Feed */}
          <div className="posts-list">
            {feedLoading && (
              <div style={{ textAlign: 'center', padding: 32 }}><div className="spinner" /></div>
            )}

            {!feedLoading && displayPosts.length === 0 && (
              <div className="empty-state">
                <div style={{ fontSize: 40 }}>💬</div>
                <p>No posts yet. Be the first to share something!</p>
                <p style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 8 }}>
                  Post a workout update, share a tip, or celebrate a milestone.
                </p>
              </div>
            )}

            {displayPosts.map(post => {
              const senderId = getSenderId(post.sender);
              const isOwn    = senderId === user?._id || senderId === user?.id;
              const liked    = (post.likes || []).includes(user?._id) || (post.likes || []).includes(user?.id);
              const name     = getSenderName(post.sender);

              return (
                <div key={post._id} className={`post-card ${isOwn ? 'own' : ''}`}>
                  <div className="post-header">
                    <div className="post-avatar">{getSenderInitials(name)}</div>
                    <div>
                      <div className="post-author">{name}</div>
                      <div className="post-time">{timeAgo(post.createdAt)}</div>
                    </div>
                    {isOwn && (
                      <button className="post-delete" onClick={() => handleDelete(post._id)}>✕</button>
                    )}
                  </div>
                  <div className="post-content">{post.content}</div>
                  <div className="post-actions">
                    <button className={`post-like ${liked ? 'liked' : ''}`} onClick={() => handleLike(post._id)}>
                      {liked ? '❤️' : '🤍'} {(post.likes || []).length}
                    </button>
                    {!isOwn && post.sender && typeof post.sender !== 'string' && (
                      <button className="post-dm" onClick={() => {
                        setActiveDM(post.sender);
                        if (!dmContacts.find(c => c._id === senderId)) {
                          setDmContacts(prev => [...prev, post.sender]);
                        }
                        setTab('dms');
                      }}>
                        💬 Message
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Direct Messages ── */}
      {tab === 'dms' && (
        <div className="dm-layout">
          {/* Contacts */}
          <div className="dm-sidebar">
            <div className="dm-sidebar-header">
              <span>Messages</span>
              <button className="new-dm-btn" onClick={() => setShowNewDM(p => !p)}>+</button>
            </div>

            {showNewDM && (
              <div className="new-dm-list">
                <div style={{ padding: '8px 12px', fontSize: 11, color: 'var(--text-dim)', letterSpacing: 1, textTransform: 'uppercase' }}>
                  Start new conversation
                </div>
                {allMembers.length === 0 && (
                  <div style={{ padding: '12px 16px', color: 'var(--text-dim)', fontSize: 13 }}>
                    No other members yet.
                  </div>
                )}
                {allMembers.filter(m => m._id !== user?._id).map(m => (
                  <div key={m._id} className="dm-contact" onClick={() => {
                    setActiveDM(m);
                    if (!dmContacts.find(c => c._id === m._id)) setDmContacts(prev => [...prev, m]);
                    setShowNewDM(false);
                  }}>
                    <div className="dmc-ava">{getSenderInitials(m.name)}</div>
                    <div><div className="dmc-n">{m.name}</div><div className="dmc-e">{m.email}</div></div>
                  </div>
                ))}
              </div>
            )}

            {dmContacts.length === 0 && !showNewDM && (
              <div style={{ padding: '20px 16px', color: 'var(--text-dim)', fontSize: 13 }}>
                No conversations yet.<br />Click + to start one.
              </div>
            )}

            {dmContacts.map(c => (
              <div key={c._id} className={`dm-contact ${activeDM?._id === c._id ? 'active' : ''}`}
                onClick={() => setActiveDM(c)}>
                <div className="dmc-ava">{getSenderInitials(c.name)}</div>
                <div><div className="dmc-n">{c.name}</div><div className="dmc-e">{c.email}</div></div>
              </div>
            ))}
          </div>

          {/* Chat window */}
          <div className="dm-chat">
            {!activeDM ? (
              <div className="dm-empty">
                <div style={{ fontSize: 48 }}>💬</div>
                <p>Select a conversation or start a new one</p>
              </div>
            ) : (
              <>
                <div className="dm-chat-header">
                  <div className="dmc-ava">{getSenderInitials(activeDM.name)}</div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{activeDM.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{activeDM.email}</div>
                  </div>
                </div>

                <div className="dm-messages">
                  {dmMessages.length === 0 && (
                    <div className="dm-no-msgs">Start a conversation with {activeDM.name}</div>
                  )}
                  {dmMessages.map(msg => {
                    const msgSenderId = getSenderId(msg.sender);
                    const isOwn = msgSenderId === user?._id || msgSenderId === user?.id;
                    return (
                      <div key={msg._id} className={`dm-msg ${isOwn ? 'own' : 'other'}`}>
                        <div className="dm-bubble">{msg.content}</div>
                        <div className="dm-msg-time">{timeAgo(msg.createdAt)}</div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <div className="dm-input-area">
                  {dmError && <div className="blocked-msg">{dmError}</div>}
                  <div className="dm-input-row">
                    <input
                      type="text"
                      placeholder="Type a message..."
                      value={dmInput}
                      onChange={e => { setDmInput(e.target.value); setDmError(''); }}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSendDM()}
                      maxLength={1000}
                    />
                    <button onClick={handleSendDM} disabled={sending || !dmInput.trim()}>
                      {sending ? '...' : '→'}
                    </button>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 6 }}>
                    🛡 Messages are moderated for inappropriate content
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Share Achievement ── */}
      {tab === 'share' && (
        <div style={{ maxWidth: 540 }}>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: 28, letterSpacing: 1, marginBottom: 6 }}>
              Share an Achievement
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              Celebrate your milestones with the community. Pick one below to share.
            </p>
          </div>

          <div className="share-ach-grid">
            {[
              { icon: '🔥', label: 'Hit a new PR today!',           text: '🔥 Just hit a new personal record at the gym! Hard work pays off. #GymApp #PR' },
              { icon: '📅', label: 'Completed a class',             text: '📅 Just completed a class at GymApp! Feeling amazing. #FitnessGoals' },
              { icon: '💪', label: '7-day workout streak',          text: '💪 7 days straight at the gym! Consistency is key. #WeekWarrior #GymApp' },
              { icon: '⚖️', label: 'Reached my weight goal',        text: '⚖️ Hit my weight goal today! Months of hard work, diet, and dedication. #GymApp' },
              { icon: '🏆', label: 'Unlocked an achievement',       text: '🏆 Just unlocked a new achievement on GymApp! Crushing my fitness goals.' },
              { icon: '🥗', label: 'Sticking to nutrition plan',    text: '🥗 Day 7 of clean eating! Nutrition + training = results. #GymApp' },
              { icon: '🧘', label: 'Finished yoga session',         text: '🧘 Amazing yoga session today — mind and body feel refreshed. #FYTMNOX #Yoga' },
              { icon: '🎯', label: 'Joined Personal Training',      text: '🎯 Started personal training sessions at GymApp! Excited for this new chapter. 💪' },
            ].map((item, i) => (
              <div key={i} className="share-ach-card" onClick={() => {
                handleShareAchievement(item.text);
                setTab('community');
              }}>
                <span className="sac-icon">{item.icon}</span>
                <span className="sac-label">{item.label}</span>
                <span className="sac-arrow">Share →</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 20 }}>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 10 }}>Or write your own:</p>
            <textarea
              className="composer-input"
              placeholder="Write a custom achievement message..."
              id="customAchText"
              rows={3}
              maxLength={1000}
              style={{ width: '100%' }}
            />
            <button className="btn btn-primary" style={{ marginTop: 10, maxWidth: 200 }}
              onClick={() => {
                const el = document.getElementById('customAchText');
                if (el?.value?.trim()) {
                  handleShareAchievement(el.value.trim());
                  el.value = '';
                  setTab('community');
                }
              }}>
              Share to Community →
            </button>
          </div>
        </div>
      )}
    </SidebarLayout>
  );
}