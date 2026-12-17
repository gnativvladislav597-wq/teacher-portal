export interface SqlResult {
  columns: string[];
  rows: Array<Array<string | number | null>>;
  message?: string;
}

export interface SqlTask {
  title: string;
  query: string;
}

export const SQL_TASKS: SqlTask[] = [
  {
    title: "Вивести всіх студентів",
    query: "SELECT * FROM students;",
  },
  {
    title: "Студенти з балом 80 і вище (відсортовано)",
    query: "SELECT name, score FROM students WHERE score >= 80 ORDER BY score DESC;",
  },
  {
    title: "З’єднати студентів із назвами груп (JOIN)",
    query:
      "SELECT s.name, g.name AS grp, s.score FROM students s JOIN groups g ON g.id = s.group_id;",
  },
  {
    title: "Середній бал і кількість студентів по групах",
    query:
      "SELECT g.name AS grp, COUNT(s.id) AS total, AVG(s.score) AS avg_score FROM students s JOIN groups g ON g.id = s.group_id GROUP BY g.name;",
  },
  {
    title: "Усі дисципліни коледжу",
    query: "SELECT code, title, hours FROM disciplines ORDER BY hours DESC;",
  },
];

interface TableStore {
  groups: Array<Record<string, string | number | null>>;
  students: Array<Record<string, string | number | null>>;
  disciplines: Array<Record<string, string | number | null>>;
}

function getSeedTables(): TableStore {
  return {
    groups: [
      { id: 1, name: "К-31", specialty: "121 Інженерія ПЗ" },
      { id: 2, name: "ВП-21", specialty: "Веб-розробка" },
      { id: 3, name: "К-41", specialty: "121 Інженерія ПЗ" },
    ],
    students: [
      { id: 1, name: "Петренко Артем", group_id: 1, score: 92 },
      { id: 2, name: "Гнатюк Денис", group_id: 1, score: 75 },
      { id: 3, name: "Коваль Віталій", group_id: 1, score: 98 },
      { id: 4, name: "Андрієнко Маркіян", group_id: 2, score: 85 },
      { id: 5, name: "Василенко Софія", group_id: 2, score: 93 },
      { id: 6, name: "Бабій Максим", group_id: 3, score: 88 },
    ],
    disciplines: [
      { id: 1, code: "WEB", title: "WEB-технології та WEB-дизайн", hours: 120 },
      { id: 2, code: "INF", title: "Інформатика", hours: 90 },
      { id: 3, code: "DB", title: "Організація баз даних та знань", hours: 105 },
    ],
  };
}

function stripSqlComments(sql: string): string {
  return sql
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .trim();
}

function resolveField(row: Record<string, string | number | null>, expr: string): string | number | null {
  const clean = expr.trim();
  if (clean in row) return row[clean];
  const dotIdx = clean.indexOf(".");
  if (dotIdx !== -1) {
    const shortName = clean.slice(dotIdx + 1);
    if (clean in row) return row[clean];
    if (shortName in row) return row[shortName];
  }
  const num = Number(clean);
  if (!Number.isNaN(num) && clean !== "") return num;
  if ((clean.startsWith("'") && clean.endsWith("'")) || (clean.startsWith('"') && clean.endsWith('"'))) {
    return clean.slice(1, -1);
  }
  return null;
}

function evalWhere(row: Record<string, string | number | null>, whereClause: string): boolean {
  const orParts = whereClause.split(/\s+OR\s+/i);
  return orParts.some((orPart) => {
    const andParts = orPart.split(/\s+AND\s+/i);
    return andParts.every((cond) => {
      const likeMatch = cond.match(/^([\w.]+)\s+LIKE\s+['"](.+)['"]$/i);
      if (likeMatch) {
        const val = String(resolveField(row, likeMatch[1]) ?? "").toLowerCase();
        const pattern = likeMatch[2].toLowerCase().replace(/%/g, ".*").replace(/_/g, ".");
        return new RegExp(`^${pattern}$`).test(val);
      }
      const match = cond.match(/^([\w.]+)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/);
      if (!match) return true;
      const left = resolveField(row, match[1]);
      const op = match[2];
      const right = resolveField(row, match[3]);
      if (left === null || right === null) return false;
      const lNum = typeof left === "number" ? left : Number(left);
      const rNum = typeof right === "number" ? right : Number(right);
      const bothNum = !Number.isNaN(lNum) && !Number.isNaN(rNum) && typeof left !== "string" || (typeof left === "number" && typeof right === "number");

      const a = bothNum ? lNum : String(left).toLowerCase();
      const b = bothNum ? rNum : String(right).toLowerCase();
      switch (op) {
        case "=":
          return a === b;
        case "!=":
        case "<>":
          return a !== b;
        case ">":
          return a > b;
        case "<":
          return a < b;
        case ">=":
          return a >= b;
        case "<=":
          return a <= b;
        default:
          return false;
      }
    });
  });
}

function computeAgg(fn: string, arg: string, rows: Array<Record<string, string | number | null>>): number {
  const upper = fn.toUpperCase();
  if (upper === "COUNT") {
    if (arg.trim() === "*") return rows.length;
    return rows.filter((r) => resolveField(r, arg) !== null).length;
  }
  const nums = rows
    .map((r) => resolveField(r, arg))
    .filter((v): v is number => typeof v === "number");
  if (!nums.length) return 0;
  if (upper === "SUM") return nums.reduce((a, b) => a + b, 0);
  if (upper === "AVG") return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
  if (upper === "MIN") return Math.min(...nums);
  if (upper === "MAX") return Math.max(...nums);
  return 0;
}

export function executeSqlQuery(rawSql: string): SqlResult {
  const cleaned = stripSqlComments(rawSql).replace(/;+\s*$/, "");
  if (!cleaned) {
    throw new Error("Введіть SQL-запит.");
  }

  const tables = getSeedTables();
  const selectMatch = cleaned.match(
    /^SELECT\s+([\s\S]+?)\s+FROM\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?([\s\S]*)$/i
  );
  if (!selectMatch) {
    throw new Error("Підтримуються запити SELECT ... FROM ... (включно з JOIN, WHERE, GROUP BY, ORDER BY, LIMIT).");
  }

  const selectColsRaw = selectMatch[1].trim();
  const baseTableName = selectMatch[2].toLowerCase() as keyof TableStore;
  const baseAlias = (selectMatch[3] && !/^(JOIN|INNER|LEFT|WHERE|GROUP|ORDER|LIMIT)$/i.test(selectMatch[3])
    ? selectMatch[3]
    : baseTableName
  ).toLowerCase();

  let remainder = selectMatch[4].trim();
  if (selectMatch[3] && /^(JOIN|INNER|LEFT|WHERE|GROUP|ORDER|LIMIT)$/i.test(selectMatch[3])) {
    remainder = `${selectMatch[3]} ${remainder}`.trim();
  }

  const baseTable = tables[baseTableName];
  if (!baseTable) {
    throw new Error(`Таблицю "${selectMatch[2]}" не знайдено. Доступні: groups, students, disciplines.`);
  }

  let workingRows: Array<Record<string, string | number | null>> = baseTable.map((row) => {
    const prefixed: Record<string, string | number | null> = { ...row };
    Object.entries(row).forEach(([k, v]) => {
      prefixed[`${baseAlias}.${k}`] = v;
      prefixed[`${baseTableName}.${k}`] = v;
    });
    return prefixed;
  });

  // Handle JOIN
  const joinMatch = remainder.match(
    /^(?:INNER\s+|LEFT\s+)?JOIN\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?\s+ON\s+([\w.]+)\s*=\s*([\w.]+)([\s\S]*)$/i
  );
  if (joinMatch) {
    const joinTableName = joinMatch[1].toLowerCase() as keyof TableStore;
    const joinAlias = (joinMatch[2] || joinTableName).toLowerCase();
    const joinTable = tables[joinTableName];
    if (!joinTable) {
      throw new Error(`Таблицю "${joinMatch[1]}" не знайдено.`);
    }
    const leftKey = joinMatch[3];
    const rightKey = joinMatch[4];
    remainder = joinMatch[5].trim();

    const joined: Array<Record<string, string | number | null>> = [];
    for (const lRow of workingRows) {
      for (const rRow of joinTable) {
        const rPrefixed: Record<string, string | number | null> = {};
        Object.entries(rRow).forEach(([k, v]) => {
          rPrefixed[`${joinAlias}.${k}`] = v;
          rPrefixed[`${joinTableName}.${k}`] = v;
          if (!(k in lRow)) rPrefixed[k] = v;
        });
        const merged = { ...lRow, ...rPrefixed };
        if (resolveField(merged, leftKey) === resolveField(merged, rightKey)) {
          joined.push(merged);
        }
      }
    }
    workingRows = joined;
  }

  // Extract WHERE, GROUP BY, ORDER BY, LIMIT
  let whereClause = "";
  let groupByClause = "";
  let orderByClause = "";
  let limitNum: number | null = null;

  const limitMatch = remainder.match(/\s*LIMIT\s+(\d+)\s*$/i);
  if (limitMatch) {
    limitNum = parseInt(limitMatch[1], 10);
    remainder = remainder.slice(0, limitMatch.index).trim();
  }

  const orderMatch = remainder.match(/\s*ORDER\s+BY\s+([\s\S]+)$/i);
  if (orderMatch) {
    orderByClause = orderMatch[1].trim();
    remainder = remainder.slice(0, orderMatch.index).trim();
  }

  const groupMatch = remainder.match(/\s*GROUP\s+BY\s+([\s\S]+)$/i);
  if (groupMatch) {
    groupByClause = groupMatch[1].trim();
    remainder = remainder.slice(0, groupMatch.index).trim();
  }

  const whereMatch = remainder.match(/^WHERE\s+([\s\S]+)$/i);
  if (whereMatch) {
    whereClause = whereMatch[1].trim();
  }

  if (whereClause) {
    workingRows = workingRows.filter((row) => evalWhere(row, whereClause));
  }

  const colSpecs =
    selectColsRaw === "*"
      ? Object.keys(baseTable[0] ?? {}).map((k) => ({ expr: k, alias: k }))
      : selectColsRaw.split(",").map((part) => {
          const asMatch = part.trim().match(/^([\s\S]+?)\s+AS\s+(\w+)$/i);
          if (asMatch) {
            return { expr: asMatch[1].trim(), alias: asMatch[2].trim() };
          }
          const clean = part.trim();
          const dot = clean.lastIndexOf(".");
          return { expr: clean, alias: dot !== -1 && !clean.includes("(") ? clean.slice(dot + 1) : clean };
        });

  const hasAgg = colSpecs.some((c) => /^(COUNT|AVG|SUM|MIN|MAX)\(/i.test(c.expr));

  let resultObjects: Array<Record<string, string | number | null>> = [];

  if (groupByClause || hasAgg) {
    const groupsMap = new Map<string, Array<Record<string, string | number | null>>>();
    for (const row of workingRows) {
      const key = groupByClause ? String(resolveField(row, groupByClause) ?? "NULL") : "__ALL__";
      const arr = groupsMap.get(key) ?? [];
      arr.push(row);
      groupsMap.set(key, arr);
    }

    for (const [, groupRows] of groupsMap.entries()) {
      const out: Record<string, string | number | null> = {};
      for (const spec of colSpecs) {
        const aggMatch = spec.expr.match(/^(COUNT|AVG|SUM|MIN|MAX)\(([^)]+)\)$/i);
        if (aggMatch) {
          out[spec.alias] = computeAgg(aggMatch[1], aggMatch[2], groupRows);
        } else {
          out[spec.alias] = resolveField(groupRows[0], spec.expr);
        }
      }
      resultObjects.push(out);
    }
  } else {
    resultObjects = workingRows.map((row) => {
      const out: Record<string, string | number | null> = {};
      for (const spec of colSpecs) {
        out[spec.alias] = resolveField(row, spec.expr);
      }
      return out;
    });
  }

  if (orderByClause) {
    const parts = orderByClause.split(/\s+/);
    const field = parts[0];
    const desc = (parts[1] || "").toUpperCase() === "DESC";
    resultObjects.sort((a, b) => {
      const av = resolveField(a, field) ?? "";
      const bv = resolveField(b, field) ?? "";
      if (av === bv) return 0;
      const cmp = av > bv ? 1 : -1;
      return desc ? -cmp : cmp;
    });
  }

  if (limitNum !== null) {
    resultObjects = resultObjects.slice(0, limitNum);
  }

  const columns = colSpecs.map((c) => c.alias);
  const rows = resultObjects.map((obj) => columns.map((col) => obj[col] ?? null));
  return { columns, rows };
}
