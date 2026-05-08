const authMiddleware = (req, res, next) => {
  // Destructive actions (POST, PUT, DELETE)
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
    
    // EXCEPTION: Allow comment actions to pass through the main auth check.
    // We will handle granular auth in the controller for comments.
    if (req.path.includes('/comments')) {
      return next();
    }

    // Basic check: looks for the admin token in Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || authHeader !== 'Bearer admin_authenticated') {
      return res.status(403).json({ error: 'Unauthorized: Admin access required' });
    }
  }
  next();
};

module.exports = authMiddleware;
