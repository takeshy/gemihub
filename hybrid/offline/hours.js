const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const rangeText = r => r.opens === "00:00" && r.closes === "00:00" ? "休業" : r.opens + "–" + r.closes;
const schedule = (shop, date) => {
  const weekday = days[new Date(date + "T12:00:00Z").getUTCDay()];
  const special = shop.exceptions.filter(s => s.validFrom <= date && date <= s.validThrough);
  const weekly = shop.weekly.filter(s => [s.dayOfWeek].flat().includes(weekday));
  return { special: special.length > 0, ranges: special.length ? special : weekly };
};

export function tokyoDateTime(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", year: "numeric",
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const fields = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return fields.year + "-" + fields.month + "-" + fields.day + "T" + fields.hour + ":" + fields.minute;
}

export function hoursAt(shop, local, english = false) {
  const unknown = english ? "Hours unknown" : "不明";
  const open = english ? "Scheduled to be open" : "営業予定";
  const [date, time] = local.split("T");
  if (!date || !time) return unknown;
  const today = schedule(shop, date);
  if (today.ranges.some(r => r.opens === "00:00" && r.closes === "00:00")) return english ? "Scheduled to be closed" : "休業";
  if (today.ranges.some(r => r.opens <= time && (r.closes < r.opens || time < r.closes))) return open;
  if (!today.special) {
    const previous = new Date(date + "T12:00:00Z");
    previous.setUTCDate(previous.getUTCDate() - 1);
    const yesterday = schedule(shop, previous.toISOString().slice(0, 10));
    if (yesterday.ranges.some(r => r.closes < r.opens && time < r.closes)) return open;
  }
  return today.ranges.length ? (english ? "Outside opening hours" : "営業時間外") : unknown;
}

export function scheduleText(shop, date, english = false) {
  const unknown = english ? "Unknown" : "不明";
  const closed = english ? "Closed" : "休業";
  const range = r => rangeText(r) === "休業" ? closed : rangeText(r);
  if (date) {
    const { ranges } = schedule(shop, date);
    if (ranges.some(r => rangeText(r) === "休業")) return closed;
    return ranges.map(range).join(english ? ", " : "、") || unknown;
  }
  const dayName = day => english ? day.slice(0, 3) : "日月火水木金土"[days.indexOf(day)];
  return [
    ...(shop.regular ? [shop.regular] : []),
    ...shop.weekly.map(r => [r.dayOfWeek].flat().map(dayName).join(english ? ", " : "・") + " " + range(r)),
    ...shop.exceptions.map(r => r.validFrom + " " + range(r)),
  ].join("\n") || unknown;
}
