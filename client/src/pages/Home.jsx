import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getPosts, getBooks, getArticles, getSetting } from '../lib/api';
import PostCard from '../components/PostCard';
import BookCard from '../components/BookCard';
import { GridSkeleton, Spinner } from '../components/Loader';
import { ArrowRight, Feather, BookOpen, Quote } from 'lucide-react';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: 'easeOut' },
};

export default function Home() {
  const [latestPosts, setLatestPosts] = useState([]);
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [authorUpdates, setAuthorUpdates] = useState('');
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingBooks, setLoadingBooks] = useState(true);

  useEffect(() => {
    Promise.all([
      getPosts({ status: 'Published', limit: 3 }),
      getArticles({ status: 'Published', limit: 3 })
    ])
      .then(([postsRes, articlesRes]) => {
        const posts = postsRes.data.posts.map(p => ({ ...p, _postType: 'blog' }));
        const articles = articlesRes.data.articles.map(a => ({ ...a, _postType: 'articles' }));
        const combined = [...posts, ...articles]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 3);
        setLatestPosts(combined);
      })
      .finally(() => setLoadingPosts(false));
      
    getBooks({ status: 'Published', limit: 6 })
      .then((res) => setFeaturedBooks(res.data.books))
      .finally(() => setLoadingBooks(false));

    getSetting('author_updates')
      .then(res => setAuthorUpdates(res.data?.value || ''));
  }, []);

  return (
    <div className="flex flex-col">
      {/* ── Hero ────────────────────────────── */}
      <section className="relative min-h-[80vh] sm:min-h-[90vh] pt-12 pb-12 sm:py-20 flex flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-parchment via-parchment-dark/30 to-parchment shadow-[0_10px_30px_-15px_rgba(0,0,0,0.1)] z-10">
        {/* Decorative blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-16 left-10 w-64 h-64 rounded-full bg-gold/5 blur-3xl" />
          <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full bg-sage/8 blur-3xl" />
        </div>

        <div className="hidden sm:block" /> {/* Spacer for centering - desktop only */}

        <div className="relative text-center px-6 max-w-3xl mx-auto flex flex-col items-center gap-7">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-14 h-14 rounded-full bg-gold/15 flex items-center justify-center"
          >
            <Feather size={26} className="text-gold" />
          </motion.div>

          <motion.h1
            {...fadeUp}
            className="font-heading text-5xl md:text-7xl text-ink leading-[1.1] tracking-tight"
          >
            Words That Live <br />
            <span className="italic text-gold">Between Pages</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="font-body text-xl text-brown-lighter leading-relaxed max-w-xl"
          >
            A space for poetry, stories, reflections, and the quiet magic of
            literature. Welcome to my literary corner.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45, duration: 0.6 }}
            className="flex items-center gap-4 flex-wrap justify-center"
          >
            <Link to="/blog" className="btn-gold">Read the Blog</Link>
            <Link to="/books" className="btn-outline">Explore Books</Link>
          </motion.div>
        </div>

        {/* Scroll hint - Positioned relatively at the bottom */}
        <div className="mt-8 sm:mt-12 flex flex-col items-center gap-1.5 text-brown-lighter/60">
          <span className="font-sans text-xs tracking-widest uppercase">Scroll</span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 1.6 }}
            className="w-px h-10 bg-gradient-to-b from-gold to-transparent drop-shadow-[0_0_10px_rgba(212,175,55,0.8)]"
          />
        </div>
      </section>

      {/* ── Latest Posts ────────────────────── */}
      <section className="py-20 px-4 sm:px-6 max-w-6xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10 flex items-end justify-between"
        >
          <div>
            <h2 className="section-title">Latest from the Author</h2>
            <p className="section-subtitle">Fresh words, warm stories</p>
          </div>
          <Link to="/blog" className="hidden sm:flex items-center gap-1.5 text-gold font-sans text-sm hover:gap-2.5 transition-all">
            View all <ArrowRight size={15} />
          </Link>
        </motion.div>

        {loadingPosts ? (
          <GridSkeleton count={3} />
        ) : latestPosts.length === 0 ? (
          <EmptyState icon={<Feather size={32} className="text-gold/40" />} message="No posts yet — check back soon!" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {latestPosts.map((post, i) => (
              <motion.div
                key={post._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
              >
                <PostCard post={post} type={post._postType || 'blog'} />
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-6 sm:hidden text-center">
          <Link to="/blog" className="btn-outline">View all posts</Link>
        </div>
      </section>

      {/* ── Divider ornament ────────────────── */}
      <div className="flex items-center gap-4 px-6 max-w-6xl mx-auto w-full">
        <div className="flex-1 h-px bg-parchment-dark" />
        <span className="text-gold/50 font-heading text-xl">✦</span>
        <div className="flex-1 h-px bg-parchment-dark" />
      </div>

      {/* ── Books ───────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 max-w-6xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10 flex items-end justify-between"
        >
          <div>
            <h2 className="section-title">Books & Writings</h2>
            <p className="section-subtitle">Longer works and collected stories</p>
          </div>
          <Link to="/books" className="hidden sm:flex items-center gap-1.5 text-gold font-sans text-sm hover:gap-2.5 transition-all">
            View all <ArrowRight size={15} />
          </Link>
        </motion.div>

        {loadingBooks ? (
          <GridSkeleton count={3} />
        ) : featuredBooks.length === 0 ? (
          <EmptyState icon={<BookOpen size={32} className="text-gold/40" />} message="No books yet — coming soon!" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredBooks.map((book, i) => (
              <motion.div
                key={book._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
              >
                <BookCard book={book} />
              </motion.div>
            ))}
          </div>
        )}
        
        <div className="mt-6 sm:hidden text-center">
          <Link to="/books" className="btn-outline">View all books</Link>
        </div>
      </section>

      {/* ── Author Updates ──────────────────── */}
      {authorUpdates && (
        <section className="py-12 px-4 bg-[#FDFBF7] border-t border-parchment-dark relative overflow-hidden shadow-[0_-15px_35px_-15px_rgba(0,0,0,0.08)] z-10">
          <div className="max-w-4xl mx-auto relative z-10">
            <div className="relative bg-white/20 backdrop-blur-sm border border-parchment-dark rounded-[2rem] p-8 md:p-10 text-center">
              <Quote className="absolute top-6 left-6 text-gold/5" size={60} />
              <Quote className="absolute bottom-6 right-6 text-gold/5 rotate-180" size={60} />

              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
              >
                <div className="flex items-center justify-center gap-3 mb-6">
                  <div className="w-8 h-px bg-gold/30" />
                  <h2 className="font-heading text-[10px] uppercase tracking-[0.4em] text-gold-dark">Author's Note</h2>
                  <div className="w-8 h-px bg-gold/30" />
                </div>

                <h3 className="font-heading text-3xl md:text-4xl text-brown mb-8 leading-tight">
                  I've got Updates for you...
                </h3>

                <div className="font-sans text-lg md:text-xl text-brown/80 leading-relaxed mb-10 whitespace-pre-wrap max-w-2xl mx-auto">
                  {authorUpdates.split(/(\s+)/).map((part, i) => {
                    const urlRegex = /(https?:\/\/[^\s]+)/g;
                    if (part.match(urlRegex)) {
                      return <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline break-all">{part}</a>;
                    }
                    return part;
                  })}
                </div>

                <div className="flex items-center justify-center gap-4">
                  <div className="w-12 h-px bg-gold/50" />
                  <span className="font-heading text-2xl text-gold-dark italic">Suhani Gupta</span>
                  <div className="w-12 h-px bg-gold/50" />
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function EmptyState({ icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-brown-lighter">
      {icon}
      <p className="font-body italic">{message}</p>
    </div>
  );
}
