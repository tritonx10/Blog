import { useState, useEffect } from 'react';
import { Send, User, Trash2, Edit3, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotification } from '../context/NotificationContext';

export default function CommentSection({ comments = [], onSubmit, onDelete, onUpdate }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [userId, setUserId] = useState(null);
  const notify = useNotification();
  
  const isAdmin = typeof window !== 'undefined' && localStorage.getItem('admin_token') === 'admin_authenticated';
  const CHAR_LIMIT = 1000;

  useEffect(() => {
    let id = localStorage.getItem('commenter_id');
    if (!id) {
      id = 'user_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('commenter_id', id);
    }
    setUserId(id);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (text.length > CHAR_LIMIT) {
      notify.error(`Comment is too long (${text.length}/${CHAR_LIMIT} characters)`);
      return;
    }

    // Secondary validation for name (alphabetic only)
    if (name.trim() && !/^[a-zA-Z\s]*$/.test(name)) {
      notify.error('Name must only contain alphabetic characters.');
      return;
    }
    
    setLoading(true);
    try {
      await onSubmit({ name: name.trim(), text, userId });
      setText('');
      setName('');
      notify.success('Thought penned successfully.');
    } catch (err) {
      notify.error('Failed to post comment.');
    } finally {
      setLoading(false);
    }
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    // If it's valid, update state
    if (/^[a-zA-Z\s]*$/.test(val) && val.length <= 20) {
      setName(val);
    } else {
      // If it's invalid (non-alphabetic or > 20), don't update but notify
      if (val.length > 20) {
        notify.error('Name must be 20 characters or less.');
      } else if (!/^[a-zA-Z\s]*$/.test(val)) {
        notify.error('Name can only contain alphabetic characters.');
      }
    }
  };

  const startEdit = (comment) => {
    setEditingId(comment._id);
    setEditText(comment.text);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleUpdate = async (commentId) => {
    if (!editText.trim()) return;
    if (editText.length > CHAR_LIMIT) {
      notify.error(`Comment is too long (${editText.length}/${CHAR_LIMIT} characters)`);
      return;
    }

    setLoading(true);
    try {
      await onUpdate(commentId, { text: editText, userId });
      setEditingId(null);
      setEditText('');
      notify.success('Comment updated.');
    } catch (err) {
      notify.error('Failed to update comment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-16 pt-12 border-t border-parchment-dark">
      <h3 className="font-heading text-2xl text-ink mb-8 flex items-center gap-3">
        Reader Thoughts <span className="text-sm px-2 py-1 bg-parchment-dark text-brown rounded-full font-sans">{comments.length}</span>
      </h3>
      
      {!editingId && (
        <form onSubmit={handleSubmit} className="mb-12 bg-white/50 p-6 rounded-2xl border border-parchment-dark shadow-sm">
          <div className="mb-4">
            <input
              type="text"
              placeholder="Your Name"
              className="form-input w-full md:w-1/3 bg-transparent border-b-2 border-parchment-dark focus:border-gold rounded-none px-0 py-2"
              value={name}
              onChange={handleNameChange}
              maxLength={21} // Allow one extra char so the handler can catch and notify
              disabled={loading}
            />
          </div>
          <div className="relative">
            <textarea
              placeholder="Leave a thoughtful review or comment..."
              className="form-input w-full min-h-[100px] resize-y bg-transparent pr-12"
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              disabled={loading}
            />
            <div className="absolute bottom-3 right-14 text-[10px] text-brown-lighter font-sans">
              {text.length}/{CHAR_LIMIT}
            </div>
            <button 
              type="submit" 
              disabled={loading || !text.trim() || text.length > CHAR_LIMIT}
              className="absolute bottom-3 right-3 p-2 bg-ink text-gold rounded-xl hover:bg-gold hover:text-ink transition-colors disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </div>
        </form>
      )}

      <div className="space-y-6">
        {comments.length === 0 ? (
          <p className="text-center text-brown-light italic py-8">No thoughts penned yet. Be the first to leave a mark.</p>
        ) : (
          comments.map((comment, idx) => {
            const isOwner = comment.userId === userId;
            const canManage = isAdmin || isOwner;
            const isEditing = editingId === comment._id;

            return (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                key={comment._id || idx} 
                className={`p-5 rounded-2xl border transition-all duration-300 ${isEditing ? 'bg-white border-gold shadow-warm ring-1 ring-gold/20' : 'bg-white/40 border-parchment-dark/50 hover:border-parchment-dark'}`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gold/20 text-gold-dark flex items-center justify-center flex-shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <h4 className="font-sans font-medium text-ink flex items-center gap-2">
                        {comment.name || 'Anonymous Reader'}
                        {isOwner && <span className="text-[10px] px-1.5 py-0.5 bg-gold/10 text-gold-dark rounded-md uppercase tracking-wider">You</span>}
                      </h4>
                      <p className="text-[10px] text-brown-lighter font-sans">
                        {new Date(comment.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                        {comment.updatedAt && <span className="ml-2 italic">(edited)</span>}
                      </p>
                    </div>
                  </div>

                  {!isEditing && canManage && (
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => startEdit(comment)}
                        className="p-1.5 text-brown-lighter hover:text-gold transition-colors"
                        title="Edit Comment"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button 
                        onClick={() => onDelete(comment._id)}
                        className="p-1.5 text-brown-lighter hover:text-red-500 transition-colors"
                        title="Delete Comment"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="pl-11">
                    <textarea
                      className="form-input w-full min-h-[80px] bg-parchment/30 border-gold/30 focus:border-gold rounded-xl p-3 text-sm"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      autoFocus
                    />
                    <div className="flex items-center justify-between mt-2">
                      <div className="text-[10px] text-brown-lighter font-sans">
                        {editText.length}/{CHAR_LIMIT}
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={cancelEdit}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs font-sans text-brown-lighter hover:text-ink transition-colors"
                        >
                          <X size={14} /> Cancel
                        </button>
                        <button 
                          onClick={() => handleUpdate(comment._id)}
                          disabled={loading || !editText.trim() || editText.length > CHAR_LIMIT}
                          className="flex items-center gap-1 px-4 py-1.5 bg-ink text-gold rounded-lg text-xs font-sans hover:bg-gold hover:text-ink transition-colors disabled:opacity-50"
                        >
                          <Check size={14} /> Save Changes
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="font-body text-brown leading-relaxed pl-11 whitespace-pre-wrap">{comment.text}</p>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
