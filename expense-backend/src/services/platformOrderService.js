const { Op, fn, col, where: sqlWhere } = require("sequelize");
const sequelize = require("../config/db");
const { Expense, User } = require("../models/associations");
const {
  SUPPORTED_PLATFORMS,
  normalizePlatformName,
  parseDateInput,
} = require("./orderParserService");

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const EXPENSE_PROJECTION = [
  "id",
  "userId",
  "amount",
  "description",
  "category",
  "date",
  "note",
  "createdAt",
];

const DEFAULT_PAGE_LIMIT = 50;
const MAX_PAGE_LIMIT = 200;

const round2 = (num) => Number(Number(num || 0).toFixed(2));

const buildOrderNote = ({ orderId, source }) => {
  const parts = [];
  if (orderId) parts.push(`Order ID: ${orderId}`);
  if (source) parts.push(`Source: ${source}`);
  return parts.join(" | ").slice(0, 250) || null;
};

const extractOrderIdFromNote = (note) => {
  const match = String(note || "").match(/Order ID:\s*([^|\s]+)/i);
  return match ? match[1].trim() : null;
};

const getCalendarMeta = (ymdDate) => {
  const normalized = parseDateInput(ymdDate);
  if (!normalized) {
    return {
      date: String(ymdDate || ""),
      day: null,
      dayOfMonth: null,
      month: null,
      monthNumber: null,
      monthKey: null,
      year: null,
    };
  }

  const [year, monthNumber, dayOfMonth] = normalized.split("-").map(Number);
  const dt = new Date(Date.UTC(year, monthNumber - 1, dayOfMonth));

  return {
    date: normalized,
    day: WEEKDAYS[dt.getUTCDay()],
    dayOfMonth,
    month: MONTHS[monthNumber - 1],
    monthNumber,
    monthKey: `${year}-${String(monthNumber).padStart(2, "0")}`,
    year,
  };
};

const enrichExpenseWithCalendar = (expense) => {
  const plain =
    typeof expense.get === "function" ? expense.get({ plain: true }) : expense;
  const calendar = getCalendarMeta(plain.date);

  return {
    id: plain.id,
    userId: plain.userId,
    platform: plain.category,
    category: plain.category,
    amount: round2(plain.amount),
    description: plain.description,
    note: plain.note,
    ...calendar,
    createdAt: plain.createdAt,
  };
};

const createEmptyPlatformTotals = () => {
  const map = {};
  for (const platform of SUPPORTED_PLATFORMS) {
    map[platform] = { total: 0, count: 0 };
  }
  return map;
};

const addToPlatformBucket = (bucket, platform, amount, count = 1) => {
  if (!bucket[platform]) {
    bucket[platform] = { total: 0, count: 0 };
  }
  bucket[platform].total = round2(bucket[platform].total + Number(amount || 0));
  bucket[platform].count += Number(count || 0);
};

// Optimized batch persistence: 1 duplicate-check query + 1 bulkCreate + 1 atomic User.increment
const savePlatformOrders = async (userId, parsedOrders, options = {}) => {
  const allowDuplicate = Boolean(options.allowDuplicate);

  return sequelize.transaction(async (t) => {
    const userExists = await User.findByPk(userId, {
      attributes: ["id"],
      raw: true,
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!userExists) {
      const err = new Error("User not found.");
      err.statusCode = 404;
      throw err;
    }

    const existingByOrderKey = new Map();

    if (!allowDuplicate) {
      const ordersWithId = parsedOrders.filter((o) => Boolean(o.orderId));
      if (ordersWithId.length > 0) {
        const uniquePlatforms = [...new Set(ordersWithId.map((o) => o.platform))];
        const uniqueOrderIds = [...new Set(ordersWithId.map((o) => o.orderId))];

        // Single batch lookup instead of N+1 Expense.findOne calls
        const existingRows = await Expense.findAll({
          attributes: ["id", "category", "note"],
          where: {
            userId,
            category: { [Op.in]: uniquePlatforms },
            [Op.or]: uniqueOrderIds.map((oid) => ({
              note: { [Op.like]: `%Order ID: ${oid}%` },
            })),
          },
          raw: true,
          transaction: t,
        });

        for (const row of existingRows) {
          const oid = extractOrderIdFromNote(row.note);
          if (oid) {
            existingByOrderKey.set(`${row.category}::${oid}`, row.id);
          }
        }
      }
    }

    const skipped = [];
    const rowsToInsert = [];
    const seenBatchKeys = new Set();
    let addedTotal = 0;

    for (const order of parsedOrders) {
      if (!allowDuplicate && order.orderId) {
        const key = `${order.platform}::${order.orderId}`;
        if (existingByOrderKey.has(key) || seenBatchKeys.has(key)) {
          skipped.push({
            reason: "Duplicate orderId",
            orderId: order.orderId,
            platform: order.platform,
            existingExpenseId: existingByOrderKey.get(key) || null,
          });
          continue;
        }
        seenBatchKeys.add(key);
      }

      addedTotal = round2(addedTotal + Number(order.amount));
      rowsToInsert.push({
        userId,
        amount: order.amount,
        description: order.description,
        category: order.platform,
        date: order.date,
        note: buildOrderNote(order),
      });
    }

    let created = [];
    if (rowsToInsert.length > 0) {
      // Single bulk INSERT instead of N separate INSERT queries
      const inserted = await Expense.bulkCreate(rowsToInsert, {
        transaction: t,
        returning: true,
      });
      created = inserted.map(enrichExpenseWithCalendar);

      // Atomic SQL increment avoids JS read-modify-write lost updates
      await User.increment(
        { totalExpense: addedTotal },
        { where: { id: userId }, transaction: t },
      );
    }

    return { created, skipped, addedTotal };
  });
};

const resolvePlatformFilter = (platformParam) => {
  if (!platformParam || String(platformParam).toLowerCase() === "all") {
    return [...SUPPORTED_PLATFORMS];
  }

  const requested = String(platformParam)
    .split(",")
    .map((p) => normalizePlatformName(p))
    .filter(Boolean);

  if (requested.length === 0) {
    const err = new Error(
      `Invalid platform filter. Supported platforms: ${SUPPORTED_PLATFORMS.join(", ")}.`,
    );
    err.statusCode = 400;
    throw err;
  }

  return [...new Set(requested)];
};

const resolveMonthNumber = (monthParam) => {
  const raw = String(monthParam || "").trim();
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= 12) {
    return num;
  }
  const lower = raw.toLowerCase();
  const idx = MONTHS.findIndex(
    (m) => m.toLowerCase() === lower || m.slice(0, 3).toLowerCase() === lower,
  );
  return idx >= 0 ? idx + 1 : null;
};

const resolveDayFilter = (dayParam) => {
  const raw = String(dayParam || "").trim();
  const numDay = Number(raw);
  if (Number.isInteger(numDay) && numDay >= 1 && numDay <= 31) {
    return { type: "dayOfMonth", value: numDay };
  }
  const lower = raw.toLowerCase();
  const weekdayIdx = WEEKDAYS.findIndex(
    (w) => w.toLowerCase() === lower || w.slice(0, 3).toLowerCase() === lower,
  );
  if (weekdayIdx >= 0) {
    // MySQL DAYOFWEEK(): 1 = Sunday .. 7 = Saturday
    return { type: "dayOfWeek", value: weekdayIdx + 1 };
  }
  const err = new Error(
    "Invalid day filter. Use weekday name (e.g. Sunday) or day of month (1-31).",
  );
  err.statusCode = 400;
  throw err;
};

const buildOrderWhereClause = (userId, filters = {}) => {
  const platforms = resolvePlatformFilter(filters.platform);
  const where = {
    userId,
    category: { [Op.in]: platforms },
  };
  const andConditions = [];

  const { date, year, month, startDate, endDate, day } = filters;

  if (date) {
    const normalized = parseDateInput(date);
    if (!normalized) {
      const err = new Error("Invalid date filter. Use YYYY-MM-DD.");
      err.statusCode = 400;
      throw err;
    }
    where.date = { [Op.eq]: normalized };
  } else if (startDate || endDate) {
    const range = {};
    if (startDate) {
      const s = parseDateInput(startDate);
      if (!s) {
        const err = new Error("Invalid startDate filter. Use YYYY-MM-DD.");
        err.statusCode = 400;
        throw err;
      }
      range[Op.gte] = s;
    }
    if (endDate) {
      const e = parseDateInput(endDate);
      if (!e) {
        const err = new Error("Invalid endDate filter. Use YYYY-MM-DD.");
        err.statusCode = 400;
        throw err;
      }
      range[Op.lte] = e;
    }
    where.date = range;
  } else if (month) {
    const monthStr = String(month).trim();
    const ymMatch = monthStr.match(/^(\d{4})-(\d{1,2})$/);
    if (ymMatch) {
      const y = Number(ymMatch[1]);
      const m = Number(ymMatch[2]);
      if (m < 1 || m > 12) {
        const err = new Error("Invalid month filter.");
        err.statusCode = 400;
        throw err;
      }
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const mm = String(m).padStart(2, "0");
      where.date = {
        [Op.between]: [`${y}-${mm}-01`, `${y}-${mm}-${String(lastDay).padStart(2, "0")}`],
      };
    } else {
      const mNum = resolveMonthNumber(monthStr);
      if (!mNum) {
        const err = new Error("Invalid month filter.");
        err.statusCode = 400;
        throw err;
      }
      if (year) {
        const y = Number(year);
        if (!Number.isInteger(y) || y < 1970 || y > 2100) {
          const err = new Error("Invalid year filter.");
          err.statusCode = 400;
          throw err;
        }
        const lastDay = new Date(Date.UTC(y, mNum, 0)).getUTCDate();
        const mm = String(mNum).padStart(2, "0");
        where.date = {
          [Op.between]: [`${y}-${mm}-01`, `${y}-${mm}-${String(lastDay).padStart(2, "0")}`],
        };
      } else {
        andConditions.push(sqlWhere(fn("MONTH", col("date")), mNum));
      }
    }
  } else if (year) {
    const y = Number(year);
    if (!Number.isInteger(y) || y < 1970 || y > 2100) {
      const err = new Error("Invalid year filter.");
      err.statusCode = 400;
      throw err;
    }
    where.date = { [Op.between]: [`${y}-01-01`, `${y}-12-31`] };
  }

  // Push day-of-month / weekday filters into SQL instead of filtering rows in Node.js
  if (day) {
    const dayFilter = resolveDayFilter(day);
    if (dayFilter.type === "dayOfMonth") {
      andConditions.push(sqlWhere(fn("DAYOFMONTH", col("date")), dayFilter.value));
    } else {
      andConditions.push(sqlWhere(fn("DAYOFWEEK", col("date")), dayFilter.value));
    }
  }

  if (andConditions.length > 0) {
    where[Op.and] = andConditions;
  }

  return where;
};

const parsePagination = (filters = {}) => {
  const pageRaw = Number(filters.page);
  const limitRaw = Number(filters.limit);
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
  const limit =
    Number.isInteger(limitRaw) && limitRaw >= 1
      ? Math.min(limitRaw, MAX_PAGE_LIMIT)
      : DEFAULT_PAGE_LIMIT;
  return { page, limit, offset: (page - 1) * limit };
};

const queryTotalsByPlatform = async (where) => {
  const grouped = await Expense.findAll({
    attributes: [
      "category",
      [fn("COUNT", col("id")), "count"],
      [fn("ROUND", fn("SUM", col("amount")), 2), "total"],
    ],
    where,
    group: ["category"],
    raw: true,
  });

  const totalsByPlatform = createEmptyPlatformTotals();
  let grandTotal = 0;
  let totalOrders = 0;

  for (const row of grouped) {
    const count = Number(row.count || 0);
    const total = round2(row.total || 0);
    addToPlatformBucket(totalsByPlatform, row.category, total, count);
    grandTotal = round2(grandTotal + total);
    totalOrders += count;
  }

  return { totalsByPlatform, grandTotal, totalOrders };
};

// Optimized listing: projection + raw:true + pagination + parallel DB-side totals
const getPlatformExpenses = async (userId, filters = {}) => {
  const where = buildOrderWhereClause(userId, filters);
  const { page, limit, offset } = parsePagination(filters);

  const [rows, totals] = await Promise.all([
    Expense.findAll({
      attributes: EXPENSE_PROJECTION,
      where,
      order: [
        ["date", "DESC"],
        ["createdAt", "DESC"],
      ],
      limit,
      offset,
      raw: true,
    }),
    queryTotalsByPlatform(where),
  ]);

  const expenses = rows.map(enrichExpenseWithCalendar);

  return {
    expenses,
    totalsByPlatform: totals.totalsByPlatform,
    grandTotal: totals.grandTotal,
    totalOrders: totals.totalOrders,
    pagination: {
      page,
      limit,
      totalRecords: totals.totalOrders,
      totalPages: Math.ceil(totals.totalOrders / limit) || 1,
    },
  };
};

// Optimized summary: 100% MySQL-side SUM + COUNT + GROUP BY + raw:true (no raw row scans in Node)
const getPlatformSummary = async (userId, filters = {}) => {
  const where = buildOrderWhereClause(userId, filters);
  const groupBy = String(filters.groupBy || "all").toLowerCase();

  const needDate = groupBy === "all" || groupBy === "date";
  const needDay = groupBy === "all" || groupBy === "day";
  const needMonth = groupBy === "all" || groupBy === "month";
  const needYear = groupBy === "all" || groupBy === "year";

  const [platformTotals, dateRows, dayRows, monthRows, yearRows] = await Promise.all([
    queryTotalsByPlatform(where),
    needDate
      ? Expense.findAll({
          attributes: [
            "date",
            "category",
            [fn("COUNT", col("id")), "count"],
            [fn("ROUND", fn("SUM", col("amount")), 2), "total"],
          ],
          where,
          group: ["date", "category"],
          order: [["date", "DESC"]],
          raw: true,
        })
      : null,
    needDay
      ? Expense.findAll({
          attributes: [
            [fn("DAYOFWEEK", col("date")), "dayIndex"],
            "category",
            [fn("COUNT", col("id")), "count"],
            [fn("ROUND", fn("SUM", col("amount")), 2), "total"],
          ],
          where,
          group: [fn("DAYOFWEEK", col("date")), "category"],
          raw: true,
        })
      : null,
    needMonth
      ? Expense.findAll({
          attributes: [
            [fn("YEAR", col("date")), "year"],
            [fn("MONTH", col("date")), "monthNumber"],
            "category",
            [fn("COUNT", col("id")), "count"],
            [fn("ROUND", fn("SUM", col("amount")), 2), "total"],
          ],
          where,
          group: [fn("YEAR", col("date")), fn("MONTH", col("date")), "category"],
          order: [
            [fn("YEAR", col("date")), "DESC"],
            [fn("MONTH", col("date")), "DESC"],
          ],
          raw: true,
        })
      : null,
    needYear
      ? Expense.findAll({
          attributes: [
            [fn("YEAR", col("date")), "year"],
            "category",
            [fn("COUNT", col("id")), "count"],
            [fn("ROUND", fn("SUM", col("amount")), 2), "total"],
          ],
          where,
          group: [fn("YEAR", col("date")), "category"],
          order: [[fn("YEAR", col("date")), "DESC"]],
          raw: true,
        })
      : null,
  ]);

  const summary = {
    grandTotal: platformTotals.grandTotal,
    totalOrders: platformTotals.totalOrders,
    byPlatform: platformTotals.totalsByPlatform,
  };

  if (needDate && dateRows) {
    const dateMap = new Map();
    for (const row of dateRows) {
      const meta = getCalendarMeta(row.date);
      if (!dateMap.has(meta.date)) {
        dateMap.set(meta.date, {
          date: meta.date,
          day: meta.day,
          dayOfMonth: meta.dayOfMonth,
          month: meta.month,
          monthNumber: meta.monthNumber,
          year: meta.year,
          total: 0,
          count: 0,
          platforms: createEmptyPlatformTotals(),
        });
      }
      const entry = dateMap.get(meta.date);
      const count = Number(row.count || 0);
      const total = round2(row.total || 0);
      entry.total = round2(entry.total + total);
      entry.count += count;
      addToPlatformBucket(entry.platforms, row.category, total, count);
    }
    summary.byDate = [...dateMap.values()];
  }

  if (needDay && dayRows) {
    const dayMap = new Map(
      WEEKDAYS.map((day) => [
        day,
        { day, total: 0, count: 0, platforms: createEmptyPlatformTotals() },
      ]),
    );
    for (const row of dayRows) {
      const dayName = WEEKDAYS[Number(row.dayIndex) - 1];
      if (!dayName || !dayMap.has(dayName)) continue;
      const entry = dayMap.get(dayName);
      const count = Number(row.count || 0);
      const total = round2(row.total || 0);
      entry.total = round2(entry.total + total);
      entry.count += count;
      addToPlatformBucket(entry.platforms, row.category, total, count);
    }
    summary.byDay = [...dayMap.values()];
  }

  if (needMonth && monthRows) {
    const monthMap = new Map();
    for (const row of monthRows) {
      const year = Number(row.year);
      const monthNumber = Number(row.monthNumber);
      const monthKey = `${year}-${String(monthNumber).padStart(2, "0")}`;
      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, {
          monthKey,
          month: MONTHS[monthNumber - 1] || null,
          monthNumber,
          year,
          total: 0,
          count: 0,
          platforms: createEmptyPlatformTotals(),
        });
      }
      const entry = monthMap.get(monthKey);
      const count = Number(row.count || 0);
      const total = round2(row.total || 0);
      entry.total = round2(entry.total + total);
      entry.count += count;
      addToPlatformBucket(entry.platforms, row.category, total, count);
    }
    summary.byMonth = [...monthMap.values()];
  }

  if (needYear && yearRows) {
    const yearMap = new Map();
    for (const row of yearRows) {
      const year = Number(row.year);
      if (!yearMap.has(year)) {
        yearMap.set(year, {
          year,
          total: 0,
          count: 0,
          platforms: createEmptyPlatformTotals(),
        });
      }
      const entry = yearMap.get(year);
      const count = Number(row.count || 0);
      const total = round2(row.total || 0);
      entry.total = round2(entry.total + total);
      entry.count += count;
      addToPlatformBucket(entry.platforms, row.category, total, count);
    }
    summary.byYear = [...yearMap.values()];
  }

  return summary;
};

module.exports = {
  getCalendarMeta,
  enrichExpenseWithCalendar,
  savePlatformOrders,
  getPlatformExpenses,
  getPlatformSummary,
};
