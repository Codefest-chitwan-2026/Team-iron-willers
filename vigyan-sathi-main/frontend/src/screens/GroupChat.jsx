import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Image, X, WifiOff, Users, Megaphone, Loader, ChevronDown } from 'lucide-react';
import LottieRaw from 'lottie-react';
import offlineDuckAnimation from '../lottie/offlineduck.json';
import LottieSticker from '../components/LottieSticker';
import pikachuAnimation from '../lottie/Pikachu.json';
const Lottie = LottieRaw.default || LottieRaw;
const offlineDuckData = offlineDuckAnimation.default || offlineDuckAnimation;

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';
const IMAGE_HOST = 'https://image-hosting.hemantabhattarai.com.np';

const GroupChat = ({ username = 'Student', isOnline = false, broadcasts = [] }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const pollRef = useRef(null);
  const isFirstLoad = useRef(true);
  const lastMessageIdRef = useRef(null);

  const scrollToBottom = (smooth = true) => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    setUserScrolledUp(false);
  };

  const handleScroll = () => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 120;
    setUserScrolledUp(!isNearBottom);
  };

  const fetchMessages = useCallback(async () => {
    if (!isOnline) return;
    try {
      const res = await fetch(`${API_BASE}/api/chat`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
        const maxId = data.length > 0 ? data.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) : 0;
        if (!isFirstLoad.current && lastMessageIdRef.current !== null && maxId > lastMessageIdRef.current) {
          const newest = data.filter(x => Number(x.id) > lastMessageIdRef.current && x.username !== username);
          if (newest.length > 0) {
            window.dispatchEvent(new Event('vigyansathi:newChatMessage'));
          }
        }
        lastMessageIdRef.current = maxId;
      }
    } catch (err) {
      console.warn('Failed to fetch chat messages');
    }
  }, [isOnline, username]);

  useEffect(() => {
    if (isOnline) {
      fetchMessages();
      pollRef.current = setInterval(fetchMessages, 1500);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [isOnline, fetchMessages]);

  useEffect(() => {
    if (isFirstLoad.current && messages.length > 0) {
      scrollToBottom(false);
      isFirstLoad.current = false;
    } else if (!userScrolledUp) {
      scrollToBottom(true);
    }
  }, [messages, broadcasts, userScrolledUp]);

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5000000) {
      alert('Image must be under 5MB');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const uploadImage = async (file) => {
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
      reader.onload = async (ev) => {
        try {
          const base64Data = ev.target.result;
          const res = await fetch(`${IMAGE_HOST}/upload`, {
            method: 'POST',
            body: base64Data
          });
          if (res.ok) {
            const imageId = await res.text();
            resolve(`${IMAGE_HOST}/${imageId.trim()}`);
          } else {
            reject(new Error('Upload failed'));
          }
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const sendMessage = async () => {
    if (!input.trim() && !imageFile) return;
    if (!isOnline) return;
    setLoading(true);

    let imageUrl = null;

    if (imageFile) {
      setUploading(true);
      try {
        imageUrl = await uploadImage(imageFile);
      } catch (err) {
        console.error('Image upload failed:', err);
        alert('Failed to upload image. Try again.');
        setUploading(false);
        setLoading(false);
        return;
      }
      setUploading(false);
    }

    try {
      await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(localStorage.getItem('vigyansathi_token') ? { Authorization: `Bearer ${localStorage.getItem('vigyansathi_token')}` } : {}) },
        body: JSON.stringify({
          username,
          message: input.trim(),
          image: imageUrl,
          reply_to: replyTo?.id || null,
        })
      });
      setInput('');
      setImagePreview(null);
      setImageFile(null);
      setReplyTo(null);
      await fetchMessages();
      scrollToBottom(true);
    } catch (err) {
      console.error('Failed to send message:', err);
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Merge broadcasts into messages timeline
  const allMessages = React.useMemo(() => {
    const broadcastMsgs = (broadcasts || []).map(b => ({
      id: `broadcast-${b.id}`,
      username: '📢 Admin Broadcast',
      message: b.message,
      image: null,
      reply_to: null,
      timestamp: b.created_at,
      isBroadcast: true,
      broadcastType: b.type || 'info',
    }));
    const chatMsgs = (messages || []).map(m => ({ ...m, isBroadcast: false }));
    return [...chatMsgs, ...broadcastMsgs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [messages, broadcasts]);

  // Offline State
  if (!isOnline) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '40px 24px', textAlign: 'center' }}>
        <div style={{ width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
          <Lottie animationData={offlineDuckData} loop={true} style={{ width: '140px', height: '140px' }} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>You're Offline</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, maxWidth: '320px', lineHeight: 1.5 }}>
          Group Discussion requires an internet connection. Connect to WiFi or mobile data to join the classroom chat.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 220px)', minHeight: '400px', position: 'relative' }}>
      {/* Chat Header */}
      <div className="glass-card" style={{ padding: '14px 18px', borderRadius: '16px 16px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.15)', border: '1.5px solid var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={18} color="var(--accent-blue)" />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Classroom Discussion</h4>
            <span style={{ fontSize: '0.68rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>● Realtime Connected · {allMessages.length} messages</span>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        style={{
          flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px',
          background: 'var(--bg-primary)', border: '1px solid var(--glass-border)', borderTop: 'none', borderBottom: 'none',
          position: 'relative',
        }}
      >
        {allMessages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ width: '96px', height: '96px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px auto' }}>
              <LottieSticker data={pikachuAnimation} style={{ width: '96px', height: '96px' }} />
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No messages yet. Start the discussion!</p>
          </div>
        )}
        {allMessages.map((msg) => {
          if (msg.isBroadcast) {
            return (
              <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '8px 0' }}>
                <div style={{
                  padding: '12px 20px', borderRadius: '16px', maxWidth: '90%', textAlign: 'center',
                  background: msg.broadcastType === 'alert' ? 'rgba(239, 68, 68, 0.1)' : msg.broadcastType === 'quiz' ? 'rgba(37, 99, 235, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  border: `1.5px solid ${msg.broadcastType === 'alert' ? 'rgba(239, 68, 68, 0.3)' : msg.broadcastType === 'quiz' ? 'rgba(37, 99, 235, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                  backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Megaphone size={14} color={msg.broadcastType === 'alert' ? '#ef4444' : msg.broadcastType === 'quiz' ? '#2563eb' : '#f59e0b'} />
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: msg.broadcastType === 'alert' ? '#ef4444' : msg.broadcastType === 'quiz' ? '#2563eb' : '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {msg.broadcastType === 'alert' ? 'Alert' : msg.broadcastType === 'quiz' ? 'Quiz Alert' : 'Announcement'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0, lineHeight: 1.4 }}>{msg.message}</p>
                  <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' }) : ''}
                  </div>
                </div>
              </div>
            );
          }

          const isOwn = msg.username === username;
          const repliedMsg = msg.reply_to ? allMessages.find(m => m.id === msg.reply_to) : null;
          return (
            <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isOwn ? 'flex-end' : 'flex-start', maxWidth: '80%', alignSelf: isOwn ? 'flex-end' : 'flex-start' }}>
              {repliedMsg && (
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', padding: '4px 10px', background: 'var(--glass-inner-bg)', borderRadius: '8px', marginBottom: '4px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderLeft: '2px solid var(--accent-blue)' }}>
                  ↩ {repliedMsg.username}: {repliedMsg.message || '📷 Image'}
                </div>
              )}
              <div style={{
                padding: '10px 14px', borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: isOwn ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                border: `1px solid ${isOwn ? 'transparent' : 'var(--glass-border)'}`,
                backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                color: isOwn ? '#ffffff' : 'var(--text-primary)',
                maxWidth: '100%',
              }}>
                {!isOwn && <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-blue)', marginBottom: '4px' }}>{msg.username}</div>}
                {msg.image && (
                  <a href={msg.image} target="_blank" rel="noopener noreferrer">
                    <img src={msg.image} alt="Shared" style={{ maxWidth: '240px', maxHeight: '200px', borderRadius: '10px', marginBottom: msg.message ? '6px' : 0, display: 'block', cursor: 'pointer' }} loading="lazy" />
                  </a>
                )}
                {msg.message && <p style={{ fontSize: '0.85rem', margin: 0, lineHeight: 1.4, wordBreak: 'break-word' }}>{msg.message}</p>}
                <div style={{ fontSize: '0.6rem', color: isOwn ? 'rgba(255,255,255,0.5)' : 'var(--text-muted)', marginTop: '4px', textAlign: 'right' }}>
                  {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </div>
              </div>
              <button onClick={() => setReplyTo(msg)} style={{ fontSize: '0.65rem', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 6px', fontFamily: 'inherit', marginTop: '2px' }}>Reply</button>
            </div>
          );
        })}
      </div>

      {/* Floating Scroll-to-Bottom Pill Button */}
      {userScrolledUp && (
        <button
          onClick={() => scrollToBottom(true)}
          style={{
            position: 'absolute', bottom: '70px', left: '50%', transform: 'translateX(-50%)',
            background: 'var(--btn-primary-bg)', color: '#ffffff', border: 'none',
            padding: '6px 14px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700,
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)', zIndex: 10, fontFamily: 'inherit'
          }}
        >
          <ChevronDown size={14} /> New Messages
        </button>
      )}

      {/* Reply Preview */}
      {replyTo && (
        <div style={{ padding: '8px 14px', background: 'var(--glass-inner-bg)', borderLeft: '3px solid var(--accent-blue)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          <span>↩ Replying to <strong>{replyTo.username}</strong>: {replyTo.message || '📷 Image'}</span>
          <button onClick={() => setReplyTo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '2px' }}><X size={14} /></button>
        </div>
      )}

      {/* Image Preview */}
      {imagePreview && (
        <div style={{ padding: '8px 14px', background: 'var(--glass-inner-bg)', display: 'flex', alignItems: 'center', gap: '10px', border: '1px solid var(--glass-border)', borderTop: 'none', borderBottom: 'none' }}>
          <img src={imagePreview} alt="Preview" style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', flex: 1 }}>Image attached — will upload to cloud</span>
          <button onClick={() => { setImagePreview(null); setImageFile(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-rose)', padding: '2px' }}><X size={14} /></button>
        </div>
      )}

      {/* Upload Progress */}
      {uploading && (
        <div style={{ padding: '8px 14px', background: 'rgba(37, 99, 235, 0.08)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem', color: 'var(--accent-blue)', fontWeight: 600, border: '1px solid var(--glass-border)', borderTop: 'none', borderBottom: 'none' }}>
          <Loader size={14} className="spin-animation" /> Uploading image...
        </div>
      )}

      {/* Input Bar */}
      <div className="glass-card" style={{ padding: '10px 14px', borderRadius: '0 0 16px 16px', display: 'flex', alignItems: 'center', gap: '8px', borderTop: 'none' }}>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageSelect} style={{ display: 'none' }} />
        <button onClick={() => fileInputRef.current?.click()} className="btn-icon" style={{ width: '36px', height: '36px', flexShrink: 0 }} title="Attach Image"><Image size={16} /></button>
        <input
          type="text"
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="input-dark"
          style={{ flex: 1, borderRadius: '20px', padding: '8px 14px' }}
        />
        <button onClick={sendMessage} disabled={loading || uploading || (!input.trim() && !imageFile)} className="btn-primary" style={{ width: '36px', height: '36px', padding: 0, borderRadius: '50%', flexShrink: 0, opacity: (!input.trim() && !imageFile) ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
};

export default GroupChat;
