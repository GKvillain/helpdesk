export function authorize(...allowedRoles) {
  return (req, res, next) => {
    // Check whether the user has an allowed role
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden: Insufficient permissions",
      });
    }

    next();
  };
}
