import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, Users, WifiOff, Trash2 } from 'lucide-react';

const CHANNEL_NAME = 'vigyansathi-classroom-chat';
const STORAGE_KEY = 'vigyansathi_chat_history';
const MAX_MESSAGES = 200;

const loadHistory = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
};

const saveHistory = (msgs) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(msgs.slice(-MAX_MESSAGES)));
};

const Chatroom = ({ username = 'Explorer' }) => {
  const [messages, setMessages] = useState(loadHistory);
  const [inputText, setInputText] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const channelRef = useRef(null);
  const messagesEndRef = useRef(null);
  const userIdRef = useRef(`user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);

  // Setup BroadcastChannel
  useEffect(() => {
    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = channel;
      setIsConnected(true);

      channel.onmessage = (event) => {
        const data = event.data;

        if (data.type === 'message') {
          setMessages(prev => {
            const updated = [...prev, data.payload];
            saveHistory(updated);
            return updated;
          });
        } else if (data.type === 'join') {
          setOnlineUsers(prev => new Set([...prev, data.username]));
        } else if (data.type === 'leave') {
          setOnlineUsers(prev => {
            const next = new Set(prev);
            next.delete(data.username);
            return next;
          });
        } else if (data.type === 'ping') {
          channel.postMessage({ type: 'pong', username, userId: userIdRef.current });
          setOnlineUsers(prev => new Set([...prev, data.username]));
        } else if (data.type === 'pong') {
          setOnlineUsers(prev => new Set([...prev, data.username]));
        }
      };

      channel.postMessage({ type: 'join', username, userId: userIdRef.current });
      channel.postMessage({ type: 'ping', username, userId: userIdRef.current });

      const pingInterval = setInterval(() => {
        channel.postMessage({ type: 'ping', username, userId: userIdRef.current });
      }, 5000);

      return () => {
        channel.postMessage({ type: 'leave', username, userId: userIdRef.current });
        clearInterval(pingInterval);
        channel.close();
        setIsConnected(false);
      };
    } catch {
      setIsConnected(false);
    }
  }, [username]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !channelRef.current) return;

    const msg = {
      id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      sender: username,
      text: inputText.trim(),
      timestamp: new Date().toISOString(),
      userId: userIdRef.current,
    };

    setMessages(prev => {
      const updated = [...prev, msg];
      saveHistory(updated);
      return updated;
    });

    channelRef.current.postMessage({ type: 'message', payload: msg });
    setInputText('');
  };

  const clearHistory = () => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const formatTime = (iso) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  };

  const getAvatarColor = (name) => {
    const colors = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#0284c7', '#f97316'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 200px)', maxHeight: '700px', gap: '12px' }}>
      {/* Header */}
      <div className="glass-card" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <MessageCircle size={20} color="var(--accent-blue)" />
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Classroom Chat</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
              {isConnected ? (
                <>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-emerald)' }} />
                  <span style={{ fontSize: '0.65rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>Connected (Offline Mode)</span>
                </>
              ) : (
                <>
                  <WifiOff size={10} color="var(--accent-rose)" />
                  <span style={{ fontSize: '0.65rem', color: 'var(--accent-rose)', fontWeight: 600 }}>BroadcastChannel unavailable</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onlineUsers.size > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '20px', background: 'var(--bg-primary)', border: '1px solid var(--card-border)' }}>
              <Users size={12} color="var(--text-secondary)" />
              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{onlineUsers.size + 1}</span>
            </div>
          )}
          <button onClick={clearHistory} className="btn-icon" style={{ width: '32px', height: '32px' }} title="Clear chat history">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div style={{ padding: '10px 16px', background: 'rgba(37, 99, 235, 0.08)', border: '1px solid rgba(37, 99, 235, 0.2)', borderRadius: '14px', flexShrink: 0 }}>
        <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
          💡 This chatroom works <strong style={{ color: 'var(--accent-blue)' }}>100% offline</strong> between browser tabs on the same device using BroadcastChannel API. Open another tab to test. No internet, no server, no cloud — messages stay local.
        </p>
      </div>

      {/* Messages Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '12px',
        background: 'var(--bg-primary)',
        border: '1px solid var(--card-border)',
        borderRadius: '16px',
      }}>
        {messages.length === 0 && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '8px' }}>
            <MessageCircle size={32} color="var(--text-muted)" />
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>No messages yet</p>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Start chatting! Open another tab to test.</p>
          </div>
        )}

        {messages.map((msg) => {
          const isMe = msg.userId === userIdRef.current;
          const avatarColor = getAvatarColor(msg.sender);

          return (
            <div key={msg.id} style={{
              display: 'flex',
              flexDirection: isMe ? 'row-reverse' : 'row',
              alignItems: 'flex-end',
              gap: '8px',
            }}>
              {/* Avatar */}
              <div style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: avatarColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.7rem', fontWeight: 800, color: '#ffffff', flexShrink: 0,
              }}>
                {msg.sender.charAt(0).toUpperCase()}
              </div>

              {/* Bubble */}
              <div style={{
                maxWidth: '70%',
                padding: '10px 14px',
                borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: isMe ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                color: isMe ? '#ffffff' : 'var(--text-primary)',
                border: `1px solid ${isMe ? 'transparent' : 'var(--card-border)'}`,
                boxShadow: isMe ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
              }}>
                {!isMe && (
                  <div style={{ fontSize: '0.65rem', fontWeight: 700, color: avatarColor, marginBottom: '3px' }}>
                    {msg.sender}
                  </div>
                )}
                <div style={{ fontSize: '0.85rem', lineHeight: 1.5, wordBreak: 'break-word' }}>
                  {msg.text}
                </div>
                <div style={{ fontSize: '0.6rem', color: isMe ? 'rgba(255,255,255,0.75)' : 'var(--text-muted)', marginTop: '4px', textAlign: isMe ? 'right' : 'left' }}>
                  {formatTime(msg.timestamp)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} style={{
        display: 'flex', gap: '8px', flexShrink: 0,
        padding: '12px 16px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '20px',
      }}>
        <input
          type="text"
          placeholder="Type a message..."
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          className="input-dark"
          style={{ flex: 1 }}
        />
        <button type="submit" disabled={!inputText.trim()} className="btn-primary" style={{ padding: '12px 18px' }}>
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

export default Chatroom;
