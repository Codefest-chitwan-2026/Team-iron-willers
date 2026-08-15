import React, { useState, useEffect } from 'react';
import { BookOpen, FileText, HelpCircle, Calendar, Layers, Bookmark, Compass, Video, ExternalLink, Download, Copy, Check, Eye, X, Filter, Search, Sparkles } from 'lucide-react';
import LottieSticker from '../components/LottieSticker';
import pikachuAnimation from '../lottie/Pikachu.json';
import searchDuckAnimation from '../lottie/searchduck.json';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

const RESOURCE_CATEGORIES = [
  { id: 'books', name: 'Books', icon: BookOpen, desc: 'Access your books and study materials', color: '#2563eb' },
  { id: 'notes', name: 'Notes', icon: FileText, desc: 'Access your notes and study materials', color: '#10b981' },
  { id: 'practice', name: 'Practice Questions', icon: HelpCircle, desc: 'Access your practice questions and study materials', color: '#f59e0b' },
  { id: 'pastyear', name: 'Past Year Questions', icon: Calendar, desc: 'Access your past year questions and study materials', color: '#8b5cf6' },
  { id: 'unit', name: 'Unit Questions', icon: Layers, desc: 'Access your unit questions and study materials', color: '#ec4899' },
  { id: 'reference', name: 'Reference Materials', icon: Bookmark, desc: 'Access your reference materials and study materials', color: '#06b6d4' },
  { id: 'guides', name: 'Study Guides', icon: Compass, desc: 'Access your study guides and study materials', color: '#f97316' },
  { id: 'videos', name: 'Video Lectures', icon: Video, desc: 'Access your video lectures and study materials', color: '#ef4444' },
];

const Resources = ({ isOnline = true }) => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [classFilter, setClassFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/resources`);
      if (res.ok) {
        const data = await res.json();
        setResources(data);
      }
    } catch (e) {
      console.warn('Failed to load online resources, running offline');
    }
    setLoading(false);
  };

  const getCategoryCount = (catId) => {
    return resources.filter(r => r.category === catId && (classFilter === 'all' || r.class_level === classFilter || r.class_level === 'both')).length;
  };

  const handleCopyLink = (link, id) => {
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getYouTubeEmbedUrl = (url) => {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}?autoplay=1` : url;
  };

  const filteredResources = resources.filter(r => {
    const matchesCat = selectedCategory ? r.category === selectedCategory : true;
    const matchesClass = classFilter === 'all' || r.class_level === classFilter || r.class_level === 'both';
    const matchesSearch = !searchQuery.trim() || r.title.toLowerCase().includes(searchQuery.toLowerCase()) || (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesClass && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div className="glass-card" style={{ padding: '24px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Class 11 & 12 Academic Library
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              Textbooks, CDC Notes, Solution PDF Guides, and Video Lectures
            </p>
          </div>

          <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-primary)', padding: '4px', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
            {[
              { id: 'all', label: 'All Classes' },
              { id: '11', label: 'Class 11' },
              { id: '12', label: 'Class 12' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setClassFilter(tab.id)}
                style={{
                  padding: '6px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700,
                  border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                  background: classFilter === tab.id ? 'var(--btn-primary-bg)' : 'transparent',
                  color: classFilter === tab.id ? '#ffffff' : 'var(--text-secondary)',
                  transition: 'all 0.2s ease'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search books, notes, topics..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="input-dark"
              style={{ paddingLeft: '40px', paddingRight: searchQuery.trim() ? '46px' : '14px', borderRadius: '12px' }}
            />
            {searchQuery.trim() && (
              <div style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', width: '34px', height: '34px', pointerEvents: 'none', opacity: 0.9 }}>
                <LottieSticker data={searchDuckAnimation} style={{ width: '34px', height: '34px' }} />
              </div>
            )}
          </div>

          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory(null)}
              className="btn-outline"
              style={{ padding: '8px 14px', fontSize: '0.78rem' }}
            >
              ← Back to Quick Access
            </button>
          )}
        </div>
      </div>

      {!selectedCategory && !searchQuery.trim() && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Quick Access</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{resources.length} Total Items Available</span>
          </div>

          <div className="resource-grid">
            {RESOURCE_CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const count = getCategoryCount(cat.id);
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className="glass-card"
                  style={{
                    padding: '16px 12px', cursor: 'pointer', display: 'flex', flexDirection: 'column',
                    justify: 'space-between', gap: '12px', border: '1px solid var(--card-border)',
                    transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.2s ease',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = cat.color; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--card-border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <div>
                    <div style={{
                      width: '38px', height: '38px', borderRadius: '10px',
                      background: `${cat.color}15`, border: `1.5px solid ${cat.color}40`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px'
                    }}>
                      <Icon size={18} color={cat.color} />
                    </div>

                    <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px 0', lineHeight: 1.2 }}>
                      {cat.name}
                    </h4>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {cat.desc}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--card-border)' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                      {count} items
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: cat.color, display: 'flex', alignItems: 'center', gap: '2px' }}>
                      Browse →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(selectedCategory || searchQuery.trim()) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {selectedCategory ? RESOURCE_CATEGORIES.find(c => c.id === selectedCategory)?.name : 'Search Results'}
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Showing {filteredResources.length} items
            </span>
          </div>

          {filteredResources.length === 0 ? (
            <div className="glass-card" style={{ padding: '36px 24px', textAlign: 'center' }}>
              <div style={{ width: '110px', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px auto' }}>
                <LottieSticker data={pikachuAnimation} style={{ width: '110px', height: '110px' }} />
              </div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>No Resources Found</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                {searchQuery.trim() ? `No materials matching "${searchQuery}"` : 'No study materials added to this section yet.'}
              </p>
            </div>
          ) : (
            <div className="resource-grid">
              {filteredResources.map(item => {
                const catObj = RESOURCE_CATEGORIES.find(c => c.id === item.category);
                const Icon = catObj?.icon || FileText;
                const isVideo = item.category === 'videos' || item.link.includes('youtube.com') || item.link.includes('youtu.be');

                return (
                  <div key={item.id} className="glass-card" style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px', border: '1px solid var(--card-border)' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <span style={{
                          fontSize: '0.6rem', fontWeight: 800, padding: '2px 6px', borderRadius: '6px',
                          background: 'rgba(37, 99, 235, 0.1)', color: 'var(--accent-blue)', textTransform: 'uppercase'
                        }}>
                          Class {item.class_level === 'both' ? '11 & 12' : item.class_level}
                        </span>
                        <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: `${catObj?.color || '#2563eb'}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Icon size={14} color={catObj?.color || '#2563eb'} />
                        </div>
                      </div>

                      <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px 0', lineHeight: 1.25 }}>
                        {item.title}
                      </h4>
                      {item.description && (
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '6px', paddingTop: '8px', borderTop: '1px solid var(--card-border)' }}>
                      <button
                        onClick={() => setPreviewItem(item)}
                        className="btn-primary"
                        style={{ flex: 1, padding: '6px 8px', fontSize: '0.72rem', justifyContent: 'center' }}
                      >
                        {isVideo ? <Video size={12} /> : <Eye size={12} />} {isVideo ? 'Watch' : 'Preview'}
                      </button>

                      <button
                        onClick={() => handleCopyLink(item.link, item.id)}
                        className="btn-outline"
                        style={{ padding: '6px', width: '30px', height: '30px', justifyContent: 'center' }}
                        title="Copy Material Link"
                      >
                        {copiedId === item.id ? <Check size={12} color="var(--accent-emerald)" /> : <Copy size={12} />}
                      </button>

                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-outline"
                        style={{ padding: '6px', width: '30px', height: '30px', justifyContent: 'center', textDecoration: 'none' }}
                        title="Open Link Directly"
                      >
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {previewItem && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: '12px'
        }}>
          <div className="glass-card" style={{
            width: '100%', maxWidth: '850px', height: '85vh',
            display: 'flex', flexDirection: 'column', borderRadius: '20px',
            overflow: 'hidden', border: '1px solid var(--card-border)'
          }}>
            {/* Modal Header */}
            <div style={{ padding: '14px 16px', background: 'var(--card-bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--card-border)' }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  {previewItem.title}
                </h3>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  Class {previewItem.class_level} · {previewItem.subject}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => handleCopyLink(previewItem.link, previewItem.id)}
                  className="btn-outline"
                  style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                >
                  {copiedId === previewItem.id ? '✓ Copied' : 'Copy Link'}
                </button>
                <button
                  onClick={() => setPreviewItem(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Body Frame */}
            <div style={{ flex: 1, background: '#000000', position: 'relative' }}>
              {(previewItem.category === 'videos' || previewItem.link.includes('youtube.com') || previewItem.link.includes('youtu.be')) ? (
                <iframe
                  src={getYouTubeEmbedUrl(previewItem.link)}
                  title={previewItem.title}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <iframe
                  src={`https://docs.google.com/gview?url=${encodeURIComponent(previewItem.link)}&embedded=true`}
                  title={previewItem.title}
                  style={{ width: '100%', height: '100%', border: 'none', background: '#ffffff' }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Resources;