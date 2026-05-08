const express = require('express');
const router = express.Router();
const { getAllPosts, getPostBySlug, createPost, updatePost, deletePost, addComment, updateComment, deleteComment } = require('../controllers/postController');

router.get('/', getAllPosts);
router.get('/:slug', getPostBySlug);
router.post('/', createPost);
router.put('/:id', updatePost);
router.delete('/:id', deletePost);
router.post('/:id/comments', addComment);
router.put('/:id/comments/:commentId', updateComment);
router.delete('/:id/comments/:commentId', deleteComment);

module.exports = router;
