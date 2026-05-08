const supabase = require('../lib/supabase');

exports.getAllFeedbacks = async (req, res) => {
  try {
    // Fetch all books, posts, and articles to aggregate comments
    const [booksRes, postsRes, articlesRes] = await Promise.all([
      supabase.from('books').select('id, title, comments'),
      supabase.from('posts').select('id, title, comments'),
      supabase.from('articles').select('id, title, comments')
    ]);

    if (booksRes.error) throw booksRes.error;
    if (postsRes.error) throw postsRes.error;
    if (articlesRes.error) throw articlesRes.error;

    const allFeedbacks = [];

    // Flatten Books comments
    booksRes.data.forEach(book => {
      if (Array.isArray(book.comments)) {
        book.comments.forEach(c => {
          allFeedbacks.push({
            ...c,
            sourceType: 'Book',
            sourceTitle: book.title,
            sourceId: book.id
          });
        });
      }
    });

    // Flatten Posts comments
    postsRes.data.forEach(post => {
      if (Array.isArray(post.comments)) {
        post.comments.forEach(c => {
          allFeedbacks.push({
            ...c,
            sourceType: 'Post',
            sourceTitle: post.title,
            sourceId: post.id
          });
        });
      }
    });

    // Flatten Articles comments
    articlesRes.data.forEach(article => {
      if (Array.isArray(article.comments)) {
        article.comments.forEach(c => {
          allFeedbacks.push({
            ...c,
            sourceType: 'Article',
            sourceTitle: article.title,
            sourceId: article.id
          });
        });
      }
    });

    // Sort by createdAt descending (latest first)
    allFeedbacks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ feedbacks: allFeedbacks });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteFeedback = async (req, res) => {
  const { type, id, commentId } = req.params;

  try {
    let tableName;
    if (type === 'Book') tableName = 'books';
    else if (type === 'Post') tableName = 'posts';
    else if (type === 'Article') tableName = 'articles';
    else return res.status(400).json({ message: 'Invalid source type' });

    // 1. Get current comments
    const { data: item, error: fetchError } = await supabase
      .from(tableName)
      .select('comments')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    // 2. Filter out the comment
    const updatedComments = (item.comments || []).filter(c => (c._id || c.id) !== commentId);

    // 3. Update the record
    const { data: updatedItem, error: updateError } = await supabase
      .from(tableName)
      .update({ comments: updatedComments })
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    res.json({ success: true, message: 'Feedback deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
