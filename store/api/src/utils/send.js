export function send(res, data, status = 200) {
  return res.status(status).json(data);
}

export function sendList(res, { items, page, limit, total, hasMore, ...extra }) {
  return res.status(200).json({ items, page, limit, total, hasMore, ...extra });
}
