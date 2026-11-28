import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

// Add Authorization header for admin actions
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Posts ──────────────────────────────────────────────
export const getPosts = (params) => api.get('/posts', { params });
export const getPostBySlug = (slug) => api.get(`/posts/${slug}`);
export const createPost = (data) => api.post('/posts', data);
export const updatePost = (id, data) => api.put(`/posts/${id}`, data);
export const deletePost = (id) => api.delete(`/posts/${id}`);
export const addPostComment = (id, data) => api.post(`/posts/${id}/comments`, data);
export const deletePostComment = (id, commentId, userId) => api.delete(`/posts/${id}/comments/${commentId}`, { data: { userId } });
export const updatePostComment = (id, commentId, data) => api.put(`/posts/${id}/comments/${commentId}`, data);

// ── Articles ───────────────────────────────────────────
export const getArticles = (params) => api.get('/articles', { params });
export const getArticleBySlug = (slug) => api.get(`/articles/${slug}`);
export const createArticle = (data) => api.post('/articles', data);
export const updateArticle = (id, data) => api.put(`/articles/${id}`, data);
export const deleteArticle = (id) => api.delete(`/articles/${id}`);
export const addArticleComment = (id, data) => api.post(`/articles/${id}/comments`, data);
export const deleteArticleComment = (id, commentId, userId) => api.delete(`/articles/${id}/comments/${commentId}`, { data: { userId } });
export const updateArticleComment = (id, commentId, data) => api.put(`/articles/${id}/comments/${commentId}`, data);

// ── Books ──────────────────────────────────────────────
export const getBooks = (params) => api.get('/books', { params });
export const getBookBySlug = (slug) => api.get(`/books/${slug}`);
export const createBook = (data) => api.post('/books', data);
export const updateBook = (id, data) => api.put(`/books/${id}`, data);
export const deleteBook = (id) => api.delete(`/books/${id}`);
export const addBookComment = (id, data) => api.post(`/books/${id}/comments`, data);
export const deleteBookComment = (id, commentId, userId) => api.delete(`/books/${id}/comments/${commentId}`, { data: { userId } });
export const updateBookComment = (id, commentId, data) => api.put(`/books/${id}/comments/${commentId}`, data);

// ── Feedbacks ──────────────────────────────────────────
export const getFeedbacks = () => api.get('/feedbacks');
export const deleteFeedback = (type, id, commentId) => api.delete(`/feedbacks/${type}/${id}/${commentId}`);

// ── Admin & Settings ──────────────────────────────────
export const adminLogin = (email, password) => api.post('/admin/login', { email, password });
export const verifyAdmin = () => api.get('/admin/verify');
export const getSetting = (key) => api.get(`/settings/${key}`);
export const updateSetting = (key, value) => api.put(`/settings/${key}`, { value });

export default api;
