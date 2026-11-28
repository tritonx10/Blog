import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lock, LayoutDashboard, FileText, BookOpen, Plus, 
  Trash2, Edit3, Save, X, Eye, EyeOff, LogOut, Check, AlertCircle, ChevronDown, Upload,
  MessageSquare, Filter, Search, Feather, Settings
} from 'lucide-react';
import { 
  adminLogin, verifyAdmin, getPosts, getArticles, getBooks, getFeedbacks, deleteFeedback,
  getSetting, updateSetting,
  createPost, updatePost, deletePost, addPostComment, deletePostComment,
  createArticle, updateArticle, deleteArticle, addArticleComment, deleteArticleComment,
  createBook, updateBook, deleteBook, addBookComment, deleteBookComment
} from '../lib/api';
import TipTapEditor from '../components/TipTapEditor';
import { Spinner } from '../components/Loader';
import api from '../lib/api';

const TABS = [
  { id: 'posts', label: 'Blog Posts', icon: <Feather size={18} />, color: 'text-ink' },
  { id: 'articles', label: 'Articles', icon: <FileText size={18} />, color: 'text-amber-600' },
  { id: 'books', label: 'Books', icon: <BookOpen size={18} />, color: 'text-gold' },
  { id: 'feedbacks', label: 'Feedbacks', icon: <MessageSquare size={18} />, color: 'text-rose-400' },
  { id: 'settings', label: 'Settings', icon: <Settings size={18} />, color: 'text-slate-500' },
];

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState('posts');
  const [items, setItems] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });
  const [expandedChapterIndex, setExpandedChapterIndex] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [feedFilter, setFeedFilter] = useState('All');
  const [feedSearch, setFeedSearch] = useState('');
  const [authorUpdates, setAuthorUpdates] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // ── Helpers ──────────────────────────────────────────
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Check size (limit to 2MB for Base64 storage)
    if (file.size > 2 * 1024 * 1024) {
      alert('Image is too large. Please use an image under 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setEditingItem(prev => ({ ...prev, coverImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  // ── Auth ──────────────────────────────────────────────
  async function handleLogin(e) {
    if (e) e.preventDefault();
    setLoading(true);
    setLoginError('');
    try {
      const res = await adminLogin(email.trim(), password.trim());
      if (res.data.success) {
        setIsAuthenticated(true);
        localStorage.setItem('admin_token', res.data.token);
      }
    } catch (err) {
      setLoginError('Invalid password. Try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) return;
    verifyAdmin()
      .then(res => {
        if (res.data.valid) setIsAuthenticated(true);
        else localStorage.removeItem('admin_token');
      })
      .catch(() => {});
  }, []);

  function handleLogout() {
    localStorage.removeItem('admin_token');
    setIsAuthenticated(false);
  }

  // ── Data ──────────────────────────────────────────────
  async function fetchData() {
    setItemsLoading(true);
    try {
      let res;
      if (activeTab === 'posts') res = await getPosts({ limit: 100 });
      else if (activeTab === 'articles') res = await getArticles({ limit: 100 });
      else if (activeTab === 'books') res = await getBooks({ limit: 100 });
      else if (activeTab === 'feedbacks') {
        res = await getFeedbacks();
        setFeedbacks(res.data?.feedbacks || []);
        return;
      }
      else if (activeTab === 'settings') {
        res = await getSetting('author_updates');
        setAuthorUpdates(res.data?.value || '');
        return;
      }
      
      const data = res.data.posts || res.data.articles || res.data.books || [];
      setItems(data);
    } catch (err) {
      console.error('Failed to fetch items');
    } finally {
      setItemsLoading(false);
    }
  }

  async function handleSaveSettings() {
    setIsSavingSettings(true);
    setFormMsg({ type: '', text: '' });
    try {
      console.log('Saving settings for key:', 'author_updates');
      const res = await updateSetting('author_updates', authorUpdates);
      console.log('Settings saved response:', res.data);
      setFormMsg({ type: 'success', text: 'Settings saved successfully!' });
      // Clear message after 3 seconds
      setTimeout(() => setFormMsg({ type: '', text: '' }), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
      setFormMsg({ 
        type: 'error', 
        text: err.response?.data?.message || 'Failed to save settings. Please check your connection.' 
      });
    } finally {
      setIsSavingSettings(false);
    }
  }

  useEffect(() => {
    if (isAuthenticated) fetchData();
  }, [isAuthenticated, activeTab]);

  async function handleDeleteFeedback(type, id, commentId, confirmed = false) {
    if (!confirmed) {
      setConfirmDialog({ type: 'feedback', feedbackType: type, id, commentId });
      return;
    }
    try {
      await deleteFeedback(type, id, commentId);
      fetchData();
      setConfirmDialog(null);
    } catch (err) {
      alert('Failed to delete feedback.');
    }
  }

  // ── CRUD Ops ──────────────────────────────────────────
  async function handleDelete(id, confirmed = false) {
    if (!confirmed) {
      setConfirmDialog({ type: 'post', id });
      return;
    }
    
    try {
      if (activeTab === 'posts') await deletePost(id);
      else if (activeTab === 'articles') await deleteArticle(id);
      else if (activeTab === 'books') await deleteBook(id);
      fetchData();
    } catch (err) {
      console.error('Delete error:', err);
      const apiError = err.response?.data?.error;
      alert(`Delete failed: ${apiError || 'Unknown error'}`);
    }
  }

  function handleAdd() {
    setEditingItem({
      title: '', excerpt: '', synopsis: '', body: '', content: '',
      category: activeTab === 'posts' ? 'Reflections' : (activeTab === 'articles' ? 'Literary' : ''),
      genre: activeTab === 'books' ? 'Fiction' : '',
      status: 'Draft', coverImage: '', readTime: 5, year: new Date().getFullYear(),
      tags: [], featured: false, chapters: []
    });
    setIsFormOpen(true);
    setFormMsg({ type: '', text: '' });
  }

  function handleEdit(item) {
    setEditingItem({ ...item });
    setIsFormOpen(true);
    setFormMsg({ type: '', text: '' });
  }

  useEffect(() => {
    if (!isFormOpen) {
      setFormMsg({ type: '', text: '' });
      setExpandedChapterIndex(null);
    }
  }, [isFormOpen]);

  async function handleDeleteCommentFromAdmin(commentId, confirmed = false) {
    if (!confirmed) {
      setConfirmDialog({ type: 'comment', id: commentId });
      return;
    }
    try {
      let res;
      if (activeTab === 'posts') res = await deletePostComment(editingItem._id, commentId);
      else if (activeTab === 'articles') res = await deleteArticleComment(editingItem._id, commentId);
      else if (activeTab === 'books') res = await deleteBookComment(editingItem._id, commentId);
      
      setEditingItem(prev => ({ ...prev, comments: res.data.comments }));
    } catch (err) {
      alert('Failed to delete comment.');
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setLoading(true);
    setFormMsg({ type: '', text: '' });
    try {
      const isUpdate = !!editingItem._id;
      let res;
      
      const sanitizedItem = { ...editingItem };
      // Strip fields that don't belong to the current model
      if (activeTab === 'posts' || activeTab === 'articles') {
        delete sanitizedItem.synopsis;
        delete sanitizedItem.genre;
        delete sanitizedItem.year;
        delete sanitizedItem.chapters;
        delete sanitizedItem.externalLink;
        delete sanitizedItem.featured;
      } else if (activeTab === 'books') {
        delete sanitizedItem.body;
        delete sanitizedItem.excerpt;
        delete sanitizedItem.readTime;
      }

      if (activeTab === 'posts') {
        res = isUpdate ? await updatePost(editingItem._id, sanitizedItem) : await createPost(sanitizedItem);
      } else if (activeTab === 'articles') {
        res = isUpdate ? await updateArticle(editingItem._id, sanitizedItem) : await createArticle(sanitizedItem);
      } else if (activeTab === 'books') {
        res = isUpdate ? await updateBook(editingItem._id, sanitizedItem) : await createBook(sanitizedItem);
      }

      setFormMsg({ type: 'success', text: `Successfully ${isUpdate ? 'updated' : 'created'}!` });
      setTimeout(() => {
        setIsFormOpen(false);
        fetchData();
      }, 1500);
    } catch (err) {
      console.error('Save error:', err);
      const apiError = err.response?.data?.error;
      const apiMsg = err.response?.data?.message;
      let errorText = 'Save failed. Please check your internet connection and Atlas settings.';
      if (apiMsg) {
         errorText = typeof apiMsg === 'string' ? apiMsg : JSON.stringify(apiMsg);
      } else if (apiError) {
         errorText = typeof apiError === 'string' ? apiError : (apiError.message || JSON.stringify(apiError));
      } else if (err.message) {
         errorText = err.message;
      }

      setFormMsg({ 
        type: 'error', 
        text: errorText 
      });
    } finally {
      setLoading(false);
    }
  }

  // ── Render ────────────────────────────────────────────
  if (!isAuthenticated) return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md card p-8 text-center"
      >
        <div className="w-16 h-16 rounded-full bg-gold/15 flex items-center justify-center mx-auto mb-6">
          <Lock size={28} className="text-gold" />
        </div>
        <h1 className="font-heading text-3xl text-ink mb-2">Admin Gate</h1>
        <p className="font-body text-brown-lighter mb-8 italic">Please enter the secret candle-light passphrase.</p>
        
        <form onSubmit={handleLogin} className="space-y-4 text-left">
          <div>
            <label className="block text-xs font-sans font-medium text-brown-lighter uppercase tracking-wider mb-2">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
              className="w-full px-4 py-3 bg-parchment-dark/30 border border-parchment-dark rounded-xl focus:outline-none focus:border-gold transition-colors font-sans text-brown"
              placeholder="admin@example.com"
              disabled={loading}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-sans font-medium text-brown-lighter uppercase tracking-wider mb-2">Passphrase</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-parchment-dark/30 border border-parchment-dark rounded-xl focus:outline-none focus:border-gold transition-colors font-sans text-brown"
              placeholder="••••••••"
              disabled={loading}
            />
          </div>
          {loginError && <p className="text-red-500 text-sm italic">{loginError}</p>}
          <button type="submit" className="btn-gold w-full mt-2 flex items-center justify-center gap-2" disabled={loading}>
            {loading ? <Spinner size="sm" className="" /> : 'Enter Sanctuary'}
          </button>
        </form>
      </motion.div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 w-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <LayoutDashboard size={20} className="text-gold" />
            <h1 className="font-heading text-4xl text-ink">Dashboard</h1>
          </div>
          <p className="font-body text-brown-lighter italic">Managing your literary world.</p>
        </div>
        <div className="flex items-center gap-3">
          {activeTab !== 'feedbacks' && (
            <button onClick={handleAdd} className="btn-gold flex items-center gap-2">
              <Plus size={18} /> New {activeTab === 'books' ? 'Book' : (activeTab === 'articles' ? 'Article' : 'Post')}
            </button>
          )}
          <button onClick={handleLogout} className="btn-outline text-brown hover:border-brown hover:bg-brown hover:text-white flex items-center gap-2">
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="relative flex items-center bg-white/50 p-1.5 rounded-2xl border border-parchment-dark mb-10 overflow-hidden">
        {/* Animated Slider Bubble */}
        <motion.div 
          className="absolute h-8 bg-gold shadow-sm rounded-xl z-0"
          initial={false}
          animate={{ 
            width: `calc(${100 / TABS.length}% - 12px)`,
            left: `calc(${TABS.findIndex(t => t.id === activeTab) * (100 / TABS.length)}% + 6px)` 
          }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
        
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative z-10 flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-sans font-medium transition-colors duration-300 ${
                isActive ? 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'text-brown-lighter hover:text-ink'
              }`}
            >
              <span className={`transition-colors duration-300 ${isActive ? 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' : tab.color}`}>
                {tab.icon}
              </span>
              <span className="hidden md:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Grid / Feedbacks View */}
      {itemsLoading ? (
        <div className="py-24"><Spinner /></div>
      ) : activeTab === 'feedbacks' ? (
        <div className="space-y-8">
          {/* Feedback Controls */}
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white/50 p-4 rounded-2xl border border-parchment-dark">
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
              <Filter size={16} className="text-brown-lighter mr-2 shrink-0" />
              {['All', 'Book', 'Post', 'Article'].map(f => (
                <button
                  key={f}
                  onClick={() => setFeedFilter(f)}
                  className={`px-4 py-1.5 rounded-full text-xs font-sans font-medium transition-all ${feedFilter === f ? 'bg-rose-400 text-white shadow-sm' : 'bg-parchment text-brown-lighter hover:bg-parchment-dark'}`}
                >
                  {f}s
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brown-lighter" size={16} />
              <input
                type="text"
                placeholder="Search feedback..."
                value={feedSearch}
                onChange={(e) => setFeedSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-parchment border border-parchment-dark rounded-xl focus:outline-none focus:border-rose-400 text-sm font-sans"
              />
            </div>
          </div>

          {/* Feedbacks List */}
          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence mode="popLayout">
              {(feedbacks || [])
                .filter(f => f && (feedFilter === 'All' || f.sourceType === feedFilter))
                .filter(f => {
                  const search = feedSearch.toLowerCase();
                  const name = (f.name || '').toLowerCase();
                  const text = (f.text || '').toLowerCase();
                  const title = (f.sourceTitle || '').toLowerCase();
                  return name.includes(search) || text.includes(search) || title.includes(search);
                })
                .map((f, idx) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.05 }}
                    key={f.id || f._id || `feed-${idx}`}
                    className="bg-white border border-parchment-dark rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group"
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-rose-400/30 group-hover:bg-rose-400 transition-colors" />
                    <div className="flex flex-col md:flex-row justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold uppercase tracking-wider ${
                            f.sourceType === 'Book' ? 'bg-gold/10 text-gold-dark' : 
                            f.sourceType === 'Post' ? 'bg-sage/10 text-sage-dark' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {f.sourceType}
                          </span>
                          <h4 className="font-heading text-sm text-brown-lighter">on "{f.sourceTitle}"</h4>
                        </div>
                        <p className="font-body text-ink text-lg leading-relaxed mb-4 whitespace-pre-wrap">
                          "{f.text}"
                        </p>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-parchment-dark flex items-center justify-center text-brown-lighter font-sans text-xs font-bold">
                            {(f.name || 'A')[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-sans text-sm font-medium text-ink">{f.name || 'Anonymous Reader'}</p>
                            <p className="font-sans text-[10px] text-brown-lighter uppercase tracking-widest">
                              {new Date(f.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex md:flex-col justify-end gap-2">
                        <button
                          onClick={() => handleDeleteFeedback(f.sourceType, f.sourceId, f._id || f.id)}
                          className="p-3 text-brown-lighter hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          title="Delete Feedback"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
            </AnimatePresence>
            {feedbacks.length === 0 && (
              <div className="py-20 text-center text-brown-lighter font-body italic border-2 border-dashed border-parchment-dark rounded-2xl">
                The silence is beautiful, but feedback is gold. No thoughts found.
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'settings' ? (
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="card p-8 border border-parchment-dark shadow-warm-lg">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                <Settings size={20} />
              </div>
              <div>
                <h3 className="font-heading text-xl text-ink">Author Updates</h3>
                <p className="font-sans text-sm text-brown-lighter">This text appears at the bottom of the homepage.</p>
              </div>
            </div>
            
            <textarea
              value={authorUpdates}
              onChange={(e) => setAuthorUpdates(e.target.value)}
              placeholder="What's on your mind? Share an update with your readers..."
              className="w-full h-48 p-4 bg-parchment border border-parchment-dark rounded-xl focus:outline-none focus:border-gold font-body text-lg leading-relaxed resize-none"
            />
            
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex-1">
                {formMsg.text && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2 text-sm font-medium"
                    style={{ color: formMsg.type === 'success' ? '#008000' : '#ef4444' }}
                  >
                    {formMsg.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
                    {formMsg.text}
                  </motion.div>
                )}
              </div>
              <button 
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="btn-gold flex items-center justify-center gap-2 px-8 min-w-[160px]"
              >
                {isSavingSettings ? <Spinner size="sm" className="py-0" /> : <Save size={18} />}
                Save Changes
              </button>
            </div>
          </div>
          
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-6 flex gap-4 items-start">
            <AlertCircle className="text-amber-500 shrink-0 mt-1" size={20} />
            <div className="text-sm text-amber-800 font-sans leading-relaxed">
              <p className="font-bold mb-1">Author's Tip</p>
              Updates are a great way to share news about upcoming books, recent inspirations, or just a warm greeting to your readers. Keep it personal and welcoming!
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div key={item._id} className="card p-5 flex flex-col gap-4 border border-parchment-dark">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-heading text-lg text-ink line-clamp-2">{item.title}</h3>
                <span className={`badge ${item.status === 'Published' ? 'bg-sage/20 text-sage-dark' : 'bg-gold/15 text-gold-dark'}`}>
                  {item.status}
                </span>
              </div>
              <p className="font-body text-brown-lighter text-sm line-clamp-3 italic">
                {item.excerpt || item.synopsis || 'No summary provided.'}
              </p>
              <div className="mt-auto pt-4 flex items-center justify-end gap-2 border-t border-parchment-dark">
                <button
                  onClick={() => handleEdit(item)}
                  className="p-2 text-brown-lighter hover:text-gold transition-colors"
                  title="Edit"
                >
                  <Edit3 size={18} />
                </button>
                <button
                  onClick={() => handleDelete(item._id)}
                  className="p-2 text-brown-lighter hover:text-red-500 transition-colors"
                  title="Delete"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <div className="md:col-span-2 lg:col-span-3 py-20 text-center text-brown-lighter font-body italic border-2 border-dashed border-parchment-dark rounded-2xl">
              No items here yet. Light your first candle.
            </div>
          )}
        </div>
      )}

      {/* Form Overlay */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-brown/40 backdrop-blur-sm p-4 overflow-hidden">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="w-full max-w-4xl bg-parchment rounded-2xl shadow-warm-lg overflow-hidden flex flex-col max-h-[95vh] focus-within:ring-0"
            >
              <form onSubmit={handleSave} className="flex flex-col min-h-0">
                {/* Header */}
                <div className="px-4 sm:px-8 py-4 sm:py-5 border-b border-parchment-dark flex items-center justify-between sticky top-0 bg-parchment z-10">
                  <h2 className="font-heading text-xl sm:text-2xl text-ink leading-tight">
                    {editingItem._id ? 'Edit' : 'Create New'} {activeTab === 'books' ? 'Book' : (activeTab === 'articles' ? 'Article' : 'Post')}
                  </h2>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button type="submit" disabled={loading} className="btn-gold flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 text-sm sm:text-base">
                       {loading ? <Spinner size="sm" className="" /> : <><Save size={18} className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /> <span className="hidden sm:inline">Save Changes</span><span className="sm:hidden">Save</span></>}
                    </button>
                    <button type="button" onClick={() => setIsFormOpen(false)} className="p-1.5 sm:p-2 text-brown-lighter hover:text-ink">
                      <X size={20} className="sm:w-6 sm:h-6" />
                    </button>
                  </div>
                </div>

                {/* Main Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 sm:space-y-8">
                  {formMsg.text && (
                    <div className={`p-4 rounded-xl flex items-center gap-3 ${formMsg.type === 'success' ? 'bg-sage/10 text-sage-dark' : 'bg-red-500/10 text-red-500'}`}>
                      {formMsg.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
                      <span className="font-sans text-sm font-medium">{formMsg.text}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Left Column */}
                    <div className="space-y-6">
                      <div>
                        <label className="form-label">Title</label>
                        <input
                          type="text"
                          required
                          value={editingItem.title}
                          onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                          className="form-input"
                          placeholder="Untitled Masterpiece"
                        />
                      </div>

                      {activeTab !== 'books' ? (
                        <div>
                          <label className="form-label">Excerpt (Summary)</label>
                          <textarea
                            rows={3}
                            required={activeTab !== 'books'}
                            value={editingItem.excerpt}
                            onChange={(e) => setEditingItem({ ...editingItem, excerpt: e.target.value })}
                            className="form-input"
                            placeholder="A brief taste (auto-generated if left blank)..."
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="form-label">Synopsis</label>
                          <textarea
                            rows={3}
                            value={editingItem.synopsis}
                            required={activeTab === 'books'}
                            onChange={(e) => setEditingItem({ ...editingItem, synopsis: e.target.value })}
                            className="form-input"
                            placeholder="The complete arc of the story..."
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        {activeTab === 'posts' && (
                          <div>
                            <label className="form-label">Category</label>
                            <input
                              type="text"
                              list="post-categories"
                              value={editingItem.category}
                              onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                              className="form-input"
                              placeholder="Type or select category"
                            />
                            <datalist id="post-categories">
                              <option value="Poetry" />
                              <option value="Reflections" />
                              <option value="Stories" />
                              <option value="Reviews" />
                            </datalist>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {['Poetry', 'Reflections', 'Stories', 'Reviews'].map(c => (
                                <button key={c} type="button" onClick={() => setEditingItem({ ...editingItem, category: c })}
                                  className={`text-[10px] px-2 py-1 rounded-md font-sans font-bold transition-all ${editingItem.category === c ? 'bg-gold text-white' : 'bg-parchment-dark text-brown-lighter hover:bg-gold/10 hover:text-gold'}`}>
                                  {c}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeTab === 'articles' && (
                          <div>
                            <label className="form-label">Category</label>
                            <input
                              type="text"
                              list="article-categories"
                              value={editingItem.category}
                              onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                              className="form-input"
                              placeholder="Type or select category"
                            />
                            <datalist id="article-categories">
                              <option value="Literary" />
                              <option value="Opinion" />
                              <option value="Culture" />
                              <option value="Essays" />
                            </datalist>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {['Literary', 'Opinion', 'Culture', 'Essays'].map(c => (
                                <button key={c} type="button" onClick={() => setEditingItem({ ...editingItem, category: c })}
                                  className={`text-[10px] px-2 py-1 rounded-md font-sans font-bold transition-all ${editingItem.category === c ? 'bg-sage-dark text-white' : 'bg-parchment-dark text-brown-lighter hover:bg-sage/10 hover:text-sage-dark'}`}>
                                  {c}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeTab === 'books' && (
                          <div>
                            <label className="form-label">Genre</label>
                            <input
                              type="text"
                              list="book-genres"
                              value={editingItem.genre}
                              onChange={(e) => setEditingItem({ ...editingItem, genre: e.target.value })}
                              className="form-input"
                              placeholder="Fiction / Mythology"
                            />
                            <datalist id="book-genres">
                              <option value="Fiction" />
                              <option value="Non-Fiction" />
                              <option value="Mythology" />
                              <option value="Poetry" />
                              <option value="Biography" />
                            </datalist>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {['Fiction', 'Non-Fiction', 'Mythology', 'Poetry', 'Biography'].map(g => (
                                <button key={g} type="button" onClick={() => setEditingItem({ ...editingItem, genre: g })}
                                  className={`text-[10px] px-2 py-1 rounded-md font-sans font-bold transition-all ${editingItem.genre === g ? 'bg-gold text-white' : 'bg-parchment-dark text-brown-lighter hover:bg-gold/10 hover:text-gold'}`}>
                                  {g}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div>
                          <label className="form-label">Status</label>
                          <select
                            value={editingItem.status}
                            onChange={(e) => setEditingItem({ ...editingItem, status: e.target.value })}
                            className="form-input"
                          >
                            <option>Draft</option>
                            <option>Published</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-6">
                       <div>
                        <label className="form-label">Cover Image</label>
                        <div className="relative group">
                          {editingItem.coverImage ? (
                            <div className="relative rounded-xl overflow-hidden border border-parchment-dark shadow-sm bg-white">
                              <img src={editingItem.coverImage} className="w-full h-40 sm:h-48 object-cover" alt="Cover Preview" />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                <label className="cursor-pointer p-2 bg-white rounded-full text-brown hover:bg-gold hover:text-white transition-colors" title="Change Image">
                                  <Upload size={18} />
                                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                </label>
                                <button 
                                  type="button" 
                                  onClick={() => setEditingItem(prev => ({ ...prev, coverImage: '' }))}
                                  className="p-2 bg-white rounded-full text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                                  title="Remove Image"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <label className="flex flex-col items-center justify-center w-full h-40 sm:h-48 border-2 border-dashed border-parchment-dark rounded-xl bg-parchment/30 hover:bg-parchment/50 hover:border-gold transition-all cursor-pointer group">
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center mb-3 group-hover:bg-gold/20 transition-colors">
                                  <Upload size={20} className="text-gold" />
                                </div>
                                <p className="mb-1 text-sm text-brown font-sans font-medium">Upload Cover Image</p>
                                <p className="text-xs text-brown-lighter font-sans italic text-center px-4">JPG, PNG or WEBP (Max 2MB)</p>
                              </div>
                              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                            </label>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        {activeTab !== 'books' ? (
                          <div>
                            <label className="form-label">Read Time (min)</label>
                            <input
                              type="number"
                              value={editingItem.readTime}
                              onChange={(e) => setEditingItem({ ...editingItem, readTime: parseInt(e.target.value) })}
                              className="form-input"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="form-label">Year</label>
                            <input
                              type="number"
                              value={editingItem.year}
                              onChange={(e) => setEditingItem({ ...editingItem, year: parseInt(e.target.value) })}
                              className="form-input"
                            />
                          </div>
                        )}
                        {activeTab === 'books' && (
                          <div className="flex items-end pb-3">
                            <label className="flex items-center gap-2 cursor-pointer group">
                              <input
                                type="checkbox"
                                checked={editingItem.featured}
                                onChange={(e) => setEditingItem({ ...editingItem, featured: e.target.checked })}
                                className="w-5 h-5 rounded border-parchment-dark text-gold focus:ring-gold"
                              />
                              <span className="font-sans text-sm font-medium text-brown-lighter group-hover:text-gold transition-colors">Featured Book</span>
                            </label>
                          </div>
                        )}
                      </div>

                      {activeTab === 'books' && (
                        <div>
                          <label className="form-label">External Buy/Read Link</label>
                          <input
                            type="text"
                            value={editingItem.externalLink}
                            onChange={(e) => setEditingItem({ ...editingItem, externalLink: e.target.value })}
                            className="form-input"
                            placeholder="Amazon / GoodReads URL"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Body Editor (for Posts/Articles) */}
                  {activeTab !== 'books' && (
                    <div>
                      <label className="form-label">Body Content</label>
                      <TipTapEditor
                        key={editingItem._id || 'new'}
                        content={editingItem.body}
                        onChange={(html) => setEditingItem({ ...editingItem, body: html })}
                      />
                    </div>
                  )}

                  {/* Chapters Editor (for Books) */}
                  {activeTab === 'books' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <label className="form-label mb-0">Book Chapters</label>
                        <button
                          type="button"
                          onClick={() => {
                            const newIndex = editingItem.chapters?.length || 0;
                            setEditingItem({
                              ...editingItem,
                              chapters: [...(editingItem.chapters || []), { title: 'Untitled Chapter', content: '', order: newIndex + 1 }]
                            });
                            setExpandedChapterIndex(newIndex);
                          }}
                          className="text-xs font-sans font-medium text-gold hover:text-gold-dark flex items-center gap-1"
                        >
                          <Plus size={14} /> Add Chapter
                        </button>
                      </div>
                      
                      <div className="space-y-4">
                        {(editingItem.chapters || []).map((chap, i) => {
                          const isExpanded = expandedChapterIndex === i;
                          return (
                            <div key={i} className="border border-parchment-dark rounded-xl bg-white overflow-hidden">
                              <div 
                                className="flex items-center gap-4 p-5 cursor-pointer hover:bg-parchment/50 transition-colors"
                                onClick={() => setExpandedChapterIndex(isExpanded ? null : i)}
                              >
                                <span className="font-sans text-xs text-gold-dark font-medium">{String(i + 1).padStart(2, '0')}</span>
                                <div className="flex-1 font-heading text-lg text-ink">
                                  {chap.title || 'Untitled Chapter'}
                                </div>
                                <div className="flex items-center gap-3" onClick={e => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDialog({ type: 'chapter', index: i })}
                                    className="text-brown-lighter hover:text-red-500 p-2"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                  <motion.div
                                    animate={{ rotate: isExpanded ? 180 : 0 }}
                                    className="text-brown-lighter"
                                  >
                                    <ChevronDown size={18} />
                                  </motion.div>
                                </div>
                              </div>
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="px-5 pb-5 border-t border-parchment-dark/50 pt-5"
                                  >
                                    <div className="mb-4">
                                      <label className="form-label">Chapter Title</label>
                                      <input
                                        type="text"
                                        value={chap.title}
                                        onChange={(e) => {
                                          const newChaps = [...editingItem.chapters];
                                          newChaps[i].title = e.target.value;
                                          setEditingItem({ ...editingItem, chapters: newChaps });
                                        }}
                                        className="form-input"
                                        placeholder="Chapter Title"
                                      />
                                    </div>
                                    <div>
                                      <label className="form-label">Chapter Content</label>
                                      <TipTapEditor
                                        key={`chapter-${i}`}
                                        content={chap.content}
                                        onChange={(html) => {
                                          const newChaps = [...editingItem.chapters];
                                          newChaps[i].content = html;
                                          setEditingItem({ ...editingItem, chapters: newChaps });
                                        }}
                                      />
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {confirmDialog && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-brown/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-white rounded-2xl shadow-warm p-6 text-center"
            >
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4 text-red-500">
                <AlertCircle size={24} />
              </div>
              <h3 className="font-heading text-2xl text-ink mb-2">Delete this item?</h3>
              <p className="font-sans text-sm text-brown-lighter mb-6">
                This action is permanent and cannot be undone. Are you completely sure?
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setConfirmDialog(null)}
                  className="px-5 py-2.5 rounded-full font-sans text-sm font-medium border border-parchment-dark text-brown hover:bg-parchment transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (confirmDialog.type === 'post') {
                      handleDelete(confirmDialog.id, true);
                    } else if (confirmDialog.type === 'comment') {
                      handleDeleteCommentFromAdmin(confirmDialog.id, true);
                    } else if (confirmDialog.type === 'feedback') {
                      handleDeleteFeedback(confirmDialog.feedbackType, confirmDialog.id, confirmDialog.commentId, true);
                    } else if (confirmDialog.type === 'chapter') {
                      const newChaps = editingItem.chapters.filter((_, idx) => idx !== confirmDialog.index);
                      setEditingItem({ ...editingItem, chapters: newChaps });
                      if (expandedChapterIndex === confirmDialog.index) setExpandedChapterIndex(null);
                    }
                    setConfirmDialog(null);
                  }}
                  className="px-5 py-2.5 rounded-full font-sans text-sm font-medium bg-red-500 text-white hover:bg-red-600 transition-colors shadow-sm"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .form-label {
          display: block;
          text-xs;
          font-family: 'Inter', sans-serif;
          font-weight: 500;
          color: #8B6A50;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 0.5rem;
        }
        .form-input {
          width: 100%;
          padding: 0.75rem 1rem;
          background-color: #FAF6EF;
          border-width: 1px;
          border-color: #F0E9DC;
          border-radius: 0.75rem;
          font-family: 'Inter', sans-serif;
          font-size: 0.875rem;
          color: #3B2A1A;
          transition-property: all;
          transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
          transition-duration: 200ms;
        }
        .form-input:focus {
          outline: none;
          border-color: #C9A84C;
        }
      `}</style>
    </div>
  );
}
