const { PAGINATION } = require('../config/constants')

function parsePagination(query = {}) {
  const rawPage = Number.parseInt(query.page, 10)
  const rawLimit = Number.parseInt(query.limit, 10)

  const page = rawPage >= 1
    ? rawPage
    : PAGINATION.DEFAULT_PAGE

  const limit = rawLimit >= 1
    ? Math.min(rawLimit, PAGINATION.MAX_LIMIT)
    : PAGINATION.DEFAULT_LIMIT

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  }
}

module.exports = parsePagination
