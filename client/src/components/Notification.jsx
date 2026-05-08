import { motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X, HelpCircle } from 'lucide-react';

export default function Notification({ type, message, onClose, onConfirm, onCancel }) {
  const isConfirm = type === 'confirm';

  const icons = {
    success: <CheckCircle2 className="text-sage" size={20} />,
    error: <AlertCircle className="text-red-500" size={20} />,
    info: <Info className="text-gold" size={20} />,
    confirm: <HelpCircle className="text-gold" size={24} />,
  };

  if (isConfirm) {
    return (
      <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-parchment border border-parchment-dark p-8 rounded-3xl shadow-warm-lg max-w-sm w-full text-center"
        >
          <div className="w-16 h-16 bg-gold/10 text-gold rounded-full flex items-center justify-center mx-auto mb-6">
            {icons.confirm}
          </div>
          <h3 className="font-heading text-2xl text-ink mb-3">Wait a moment</h3>
          <p className="font-body text-brown-lighter mb-8">{message}</p>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 px-6 py-3 rounded-full font-sans text-sm font-medium text-brown-lighter border border-parchment-dark hover:bg-parchment-dark transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 px-6 py-3 rounded-full font-sans text-sm font-medium bg-ink text-gold hover:bg-gold hover:text-ink transition-all duration-300"
            >
              Confirm
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
      className="pointer-events-auto flex items-center gap-3 p-4 bg-white border border-parchment-dark rounded-2xl shadow-warm overflow-hidden relative group"
    >
      <div className="flex-shrink-0">
        {icons[type]}
      </div>
      <p className="font-sans text-sm text-brown flex-grow pr-4">{message}</p>
      <button 
        onClick={onClose}
        className="text-brown-lighter hover:text-ink transition-colors"
      >
        <X size={16} />
      </button>
      
      {/* Progress bar for auto-close */}
      <motion.div 
        initial={{ width: '100%' }}
        animate={{ width: 0 }}
        transition={{ duration: 4, ease: "linear" }}
        className="absolute bottom-0 left-0 h-0.5 bg-gold/30"
      />
    </motion.div>
  );
}
