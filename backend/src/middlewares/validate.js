import { ApiError } from '../utils/ApiError.js'

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const parsed = schema.safeParse(req[source])
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }))
    return next(new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', details))
  }
  req[source === 'query' ? 'validatedQuery' : source === 'params' ? 'validatedParams' : 'validatedBody'] = parsed.data
  return next()
}
