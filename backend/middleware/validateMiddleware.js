export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      return res.status(400).json({
        success: false,
        message: issues[0]?.message || 'Validation failed',
        errors: issues,
      });
    }
    req.validatedBody = result.data;
    next();
  };
}
