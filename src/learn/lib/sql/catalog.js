// Keywords and common functions for the SQL editor's autocomplete (SQLite and PostgreSQL).
// Format: NAME | signature | description. A tag in [] says which engine has it.

const FUNCTIONS = `
COUNT|COUNT(* hoặc <expr>)|Đếm số dòng, hoặc số giá trị không NULL.
SUM|SUM(<expr>)|Tổng, bỏ qua NULL.
AVG|AVG(<expr>)|Trung bình, bỏ qua NULL.
MIN|MIN(<expr>)|Giá trị nhỏ nhất.
MAX|MAX(<expr>)|Giá trị lớn nhất.
COALESCE|COALESCE(<a>, <b>[, ...])|Giá trị đầu tiên không NULL.
NULLIF|NULLIF(<a>, <b>)|Trả về NULL khi a = b (hay dùng để tránh chia cho 0).
ROUND|ROUND(<number>[, <digits>])|Làm tròn.
ABS|ABS(<number>)|Giá trị tuyệt đối.
CAST|CAST(<expr> AS <type>)|Đổi kiểu dữ liệu, ví dụ CAST(x AS REAL).
LOWER|LOWER(<text>)|Viết thường.
UPPER|UPPER(<text>)|Viết hoa.
LENGTH|LENGTH(<text>)|Độ dài chuỗi.
TRIM|TRIM(<text>)|Bỏ khoảng trắng hai đầu.
REPLACE|REPLACE(<text>, <old>, <new>)|Thay chuỗi con.
SUBSTR|SUBSTR(<text>, <start>[, <length>])|Cắt chuỗi con (đếm từ 1).
INSTR|INSTR(<text>, <find>)|Vị trí chuỗi con [SQLite].
STRPOS|STRPOS(<text>, <find>)|Vị trí chuỗi con [PostgreSQL].
GROUP_CONCAT|GROUP_CONCAT(<expr>[, <sep>])|Nối các giá trị trong nhóm [SQLite].
STRING_AGG|STRING_AGG(<expr>, <sep>)|Nối các giá trị trong nhóm [PostgreSQL].
IFNULL|IFNULL(<a>, <b>)|b khi a là NULL [SQLite].
IIF|IIF(<condition>, <then>, <else>)|Rút gọn của CASE WHEN [SQLite].
DATE|DATE(<value>[, <modifier>...])|Lấy phần ngày, cộng trừ bằng modifier như '+1 month' [SQLite].
DATETIME|DATETIME(<value>[, <modifier>...])|Ngày giờ [SQLite].
STRFTIME|STRFTIME(<format>, <value>)|Định dạng ngày, ví dụ '%Y-%m' [SQLite].
JULIANDAY|JULIANDAY(<value>)|Số ngày Julian, trừ hai giá trị để ra số ngày [SQLite].
DATE_TRUNC|DATE_TRUNC('month', <value>)|Cắt ngày về đầu kỳ [PostgreSQL].
EXTRACT|EXTRACT(YEAR FROM <value>)|Lấy năm, tháng, ngày... [PostgreSQL].
TO_CHAR|TO_CHAR(<value>, <format>)|Định dạng ngày hoặc số, ví dụ 'YYYY-MM' [PostgreSQL].
NOW|NOW()|Thời điểm hiện tại [PostgreSQL].
ROW_NUMBER|ROW_NUMBER() OVER (...)|Số thứ tự dòng trong mỗi phân vùng.
RANK|RANK() OVER (...)|Hạng, đồng hạng thì nhảy số.
DENSE_RANK|DENSE_RANK() OVER (...)|Hạng, đồng hạng không nhảy số.
NTILE|NTILE(<n>) OVER (...)|Chia dòng thành n nhóm.
LAG|LAG(<expr>[, <offset>[, <default>]]) OVER (...)|Giá trị của dòng trước.
LEAD|LEAD(<expr>[, <offset>[, <default>]]) OVER (...)|Giá trị của dòng sau.
FIRST_VALUE|FIRST_VALUE(<expr>) OVER (...)|Giá trị đầu tiên trong khung cửa sổ.
LAST_VALUE|LAST_VALUE(<expr>) OVER (...)|Giá trị cuối cùng trong khung cửa sổ.
`;

const KEYWORDS = `SELECT, FROM, WHERE, GROUP BY, ORDER BY, HAVING, LIMIT, OFFSET, AS, DISTINCT,
JOIN, INNER JOIN, LEFT JOIN, RIGHT JOIN, FULL JOIN, CROSS JOIN, ON, USING,
AND, OR, NOT, IN, IS, NULL, IS NULL, IS NOT NULL, LIKE, ILIKE, BETWEEN, EXISTS,
CASE, WHEN, THEN, ELSE, END, ASC, DESC, WITH, UNION, UNION ALL, INTERSECT, EXCEPT,
OVER, PARTITION BY, ROWS BETWEEN, UNBOUNDED PRECEDING, CURRENT ROW, FOLLOWING,
NULLS FIRST, NULLS LAST, TRUE, FALSE, INTEGER, REAL, TEXT, NUMERIC`;

function parse(raw) {
  return raw
    .trim()
    .split('\n')
    .map((line) => {
      const parts = line.split('|');
      return { name: parts[0], signature: parts.slice(1, -1).join('|'), doc: parts.at(-1) };
    });
}

export const SQL_FUNCTIONS = parse(FUNCTIONS);

export const SQL_KEYWORDS = KEYWORDS.split(',').map((k) => k.trim());
