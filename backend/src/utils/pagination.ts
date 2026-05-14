import { PaginationQuery } from '../validators/common';

export function paginationArgs(q: PaginationQuery) {
  return { skip: (q.page - 1) * q.pageSize, take: q.pageSize };
}

export function paginatedResponse<T>(data: T[], total: number, q: PaginationQuery) {
  return {
    data,
    pagination: {
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    },
  };
}
