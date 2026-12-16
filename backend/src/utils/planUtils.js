function toLocalDateStr(val) {
  if (!val) return '';
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return '';
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

function isPlanExpired(user) {
  if (!user || !user.plan_end_date) return false;
  const endStr = toLocalDateStr(user.plan_end_date);
  if (!endStr || !/^\d{4}-\d{2}-\d{2}$/.test(endStr)) return false;
  const todayStr = toLocalDateStr(new Date());
  return endStr < todayStr;
}

module.exports = {
  toLocalDateStr,
  isPlanExpired,
};
