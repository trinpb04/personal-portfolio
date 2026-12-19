// Signature and one-line description of every function the DAX simulator supports,
// used by the editor's autocomplete. verify-dax.mjs checks it matches functions.js.
// Format: NAME | signature | description

const RAW = `
SUM|SUM(<column>)|Cộng các số trong một cột.
AVERAGE|AVERAGE(<column>)|Trung bình các số trong một cột.
MEDIAN|MEDIAN(<column>)|Trung vị của một cột.
MIN|MIN(<column> hoặc <a>, <b>)|Giá trị nhỏ nhất của cột, hoặc của hai giá trị.
MAX|MAX(<column> hoặc <a>, <b>)|Giá trị lớn nhất của cột, hoặc của hai giá trị.
COUNT|COUNT(<column>)|Đếm số ô không trống chứa số hoặc ngày.
COUNTA|COUNTA(<column>)|Đếm số ô không trống.
COUNTBLANK|COUNTBLANK(<column>)|Đếm số ô trống.
DISTINCTCOUNT|DISTINCTCOUNT(<column>)|Đếm số giá trị khác nhau (tính cả BLANK).
DISTINCTCOUNTNOBLANK|DISTINCTCOUNTNOBLANK(<column>)|Đếm số giá trị khác nhau, bỏ BLANK.
COUNTROWS|COUNTROWS([<table>])|Đếm số dòng của một bảng.
STDEV.P|STDEV.P(<column>)|Độ lệch chuẩn của tổng thể.
STDEV.S|STDEV.S(<column>)|Độ lệch chuẩn của mẫu.
VAR.P|VAR.P(<column>)|Phương sai của tổng thể.
VAR.S|VAR.S(<column>)|Phương sai của mẫu.
PERCENTILE.INC|PERCENTILE.INC(<column>, <k>)|Phân vị thứ k (0 đến 1) của một cột.
PERCENTILE.EXC|PERCENTILE.EXC(<column>, <k>)|Phân vị thứ k, không tính hai đầu (k nằm giữa 1/(n+1) và n/(n+1)).
GEOMEAN|GEOMEAN(<column>)|Trung bình nhân của một cột số dương.
SUMX|SUMX(<table>, <expression>)|Tính biểu thức trên từng dòng của bảng rồi cộng lại.
AVERAGEX|AVERAGEX(<table>, <expression>)|Tính biểu thức trên từng dòng rồi lấy trung bình.
MEDIANX|MEDIANX(<table>, <expression>)|Tính biểu thức trên từng dòng rồi lấy trung vị.
MINX|MINX(<table>, <expression>)|Giá trị nhỏ nhất của biểu thức qua các dòng.
MAXX|MAXX(<table>, <expression>)|Giá trị lớn nhất của biểu thức qua các dòng.
COUNTX|COUNTX(<table>, <expression>)|Đếm số dòng mà biểu thức ra số hoặc ngày.
COUNTAX|COUNTAX(<table>, <expression>)|Đếm số dòng mà biểu thức không trống.
STDEVX.P|STDEVX.P(<table>, <expression>)|Độ lệch chuẩn tổng thể của biểu thức qua các dòng.
STDEVX.S|STDEVX.S(<table>, <expression>)|Độ lệch chuẩn mẫu của biểu thức qua các dòng.
PERCENTILEX.INC|PERCENTILEX.INC(<table>, <expression>, <k>)|Phân vị thứ k của biểu thức qua các dòng.
PERCENTILEX.EXC|PERCENTILEX.EXC(<table>, <expression>, <k>)|Phân vị thứ k (không tính hai đầu) của biểu thức qua các dòng.
VARX.P|VARX.P(<table>, <expression>)|Phương sai tổng thể của biểu thức qua các dòng.
VARX.S|VARX.S(<table>, <expression>)|Phương sai mẫu của biểu thức qua các dòng.
GEOMEANX|GEOMEANX(<table>, <expression>)|Trung bình nhân của biểu thức qua các dòng.
PRODUCTX|PRODUCTX(<table>, <expression>)|Nhân biểu thức của mọi dòng với nhau.
CONCATENATEX|CONCATENATEX(<table>, <expression>[, <delimiter>[, <orderBy>[, ASC|DESC]]])|Nối chuỗi biểu thức của các dòng.
IF|IF(<condition>, <then>[, <else>])|Trả về then khi điều kiện đúng, ngược lại else (mặc định BLANK).
IF.EAGER|IF.EAGER(<condition>, <then>[, <else>])|Giống IF nhưng tính cả hai nhánh trước.
SWITCH|SWITCH(<expression>, <value>, <result>[, ...][, <else>])|Chọn kết quả theo giá trị. SWITCH(TRUE(), ...) để xét nhiều điều kiện.
AND|AND(<a>, <b>)|Đúng khi cả hai đều đúng (giống &&).
OR|OR(<a>, <b>)|Đúng khi ít nhất một vế đúng (giống ||).
NOT|NOT(<logical>)|Phủ định.
TRUE|TRUE()|Giá trị TRUE.
FALSE|FALSE()|Giá trị FALSE.
BLANK|BLANK()|Giá trị trống.
ISBLANK|ISBLANK(<value>)|Kiểm tra giá trị có trống không.
ISNUMBER|ISNUMBER(<value>)|Kiểm tra có phải số không.
ISTEXT|ISTEXT(<value>)|Kiểm tra có phải chuỗi không.
ISLOGICAL|ISLOGICAL(<value>)|Kiểm tra có phải TRUE/FALSE không.
ISEMPTY|ISEMPTY(<table>)|Kiểm tra bảng có rỗng không.
COALESCE|COALESCE(<a>, <b>[, ...])|Trả về giá trị đầu tiên không trống.
IFERROR|IFERROR(<value>, <valueIfError>)|Trả về giá trị thay thế khi biểu thức lỗi.
ISERROR|ISERROR(<value>)|Kiểm tra biểu thức có lỗi không.
HASONEVALUE|HASONEVALUE(<column>)|Đúng khi cột chỉ còn đúng một giá trị trong ngữ cảnh lọc.
SELECTEDVALUE|SELECTEDVALUE(<column>[, <alternate>])|Giá trị duy nhất của cột trong ngữ cảnh, nếu không thì alternate.
ISFILTERED|ISFILTERED(<column hoặc table>)|Đúng khi cột đang bị lọc trực tiếp.
ISCROSSFILTERED|ISCROSSFILTERED(<column hoặc table>)|Đúng khi cột bị lọc trực tiếp hoặc qua quan hệ.
HASONEFILTER|HASONEFILTER(<column>)|Đúng khi bộ lọc trực tiếp trên cột chỉ có một giá trị.
ISINSCOPE|ISINSCOPE(<column>)|Đúng khi cột là cấp đang được nhóm trong visual.
CONTAINS|CONTAINS(<table>, <column>, <value>[, ...])|Kiểm tra bảng có dòng mang các giá trị đã cho không.
USERPRINCIPALNAME|USERPRINCIPALNAME()|Tên đăng nhập của người xem (dùng cho RLS).
USERNAME|USERNAME()|Tên người dùng hiện tại.
ABS|ABS(<number>)|Giá trị tuyệt đối.
ROUND|ROUND(<number>, <digits>)|Làm tròn tới số chữ số thập phân.
ROUNDUP|ROUNDUP(<number>, <digits>)|Làm tròn lên (ra xa số 0).
ROUNDDOWN|ROUNDDOWN(<number>, <digits>)|Làm tròn xuống (về phía số 0).
TRUNC|TRUNC(<number>[, <digits>])|Cắt phần thập phân.
INT|INT(<number>)|Làm tròn xuống số nguyên gần nhất.
SQRT|SQRT(<number>)|Căn bậc hai.
EXP|EXP(<number>)|e mũ number.
LN|LN(<number>)|Logarit tự nhiên.
LOG10|LOG10(<number>)|Logarit cơ số 10.
LOG|LOG(<number>[, <base>])|Logarit theo cơ số (mặc định 10).
SIGN|SIGN(<number>)|Dấu của số: -1, 0 hoặc 1.
POWER|POWER(<number>, <power>)|Lũy thừa.
MOD|MOD(<number>, <divisor>)|Số dư của phép chia.
QUOTIENT|QUOTIENT(<numerator>, <denominator>)|Phần nguyên của phép chia.
CEILING|CEILING(<number>, <significance>)|Làm tròn lên tới bội số gần nhất.
NORM.DIST|NORM.DIST(<x>, <mean>, <standard_dev>, <cumulative>)|Phân phối chuẩn: TRUE ra xác suất tích lũy, FALSE ra mật độ.
NORM.S.DIST|NORM.S.DIST(<z>, <cumulative>)|Phân phối chuẩn tắc (trung bình 0, độ lệch chuẩn 1).
NORM.INV|NORM.INV(<probability>, <mean>, <standard_dev>)|Giá trị x ứng với xác suất tích lũy của phân phối chuẩn.
NORM.S.INV|NORM.S.INV(<probability>)|Giá trị z ứng với xác suất tích lũy của phân phối chuẩn tắc.
FLOOR|FLOOR(<number>, <significance>)|Làm tròn xuống tới bội số gần nhất.
MROUND|MROUND(<number>, <multiple>)|Làm tròn tới bội số gần nhất.
PI|PI()|Số pi.
DIVIDE|DIVIDE(<numerator>, <denominator>[, <alternate>])|Chia an toàn: mẫu bằng 0 hoặc trống thì trả về alternate (mặc định BLANK).
VALUE|VALUE(<text>)|Đổi chuỗi thành số.
CURRENCY|CURRENCY(<value>)|Đổi sang kiểu tiền tệ (4 chữ số thập phân).
CONVERT|CONVERT(<expression>, <datatype>)|Đổi kiểu dữ liệu (INTEGER, DOUBLE, STRING, BOOLEAN, DATETIME, CURRENCY).
LEN|LEN(<text>)|Số ký tự của chuỗi.
UPPER|UPPER(<text>)|Viết hoa.
LOWER|LOWER(<text>)|Viết thường.
TRIM|TRIM(<text>)|Bỏ khoảng trắng thừa.
LEFT|LEFT(<text>[, <n>])|Lấy n ký tự bên trái.
RIGHT|RIGHT(<text>[, <n>])|Lấy n ký tự bên phải.
MID|MID(<text>, <start>, <n>)|Lấy n ký tự từ vị trí start (đếm từ 1).
CONCATENATE|CONCATENATE(<text1>, <text2>)|Nối hai chuỗi (giống toán tử &).
REPT|REPT(<text>, <n>)|Lặp chuỗi n lần.
SUBSTITUTE|SUBSTITUTE(<text>, <old>, <new>[, <instance>])|Thay chuỗi con.
EXACT|EXACT(<text1>, <text2>)|So sánh hai chuỗi, phân biệt hoa thường.
UNICHAR|UNICHAR(<number>)|Ký tự Unicode theo mã số.
CONTAINSSTRING|CONTAINSSTRING(<text>, <find>)|Chuỗi có chứa chuỗi con không (không phân biệt hoa thường).
CONTAINSSTRINGEXACT|CONTAINSSTRINGEXACT(<text>, <find>)|Chuỗi có chứa chuỗi con không (phân biệt hoa thường).
SEARCH|SEARCH(<find>, <within>[, <start>[, <notFound>]])|Vị trí chuỗi con, không phân biệt hoa thường.
FIND|FIND(<find>, <within>[, <start>[, <notFound>]])|Vị trí chuỗi con, phân biệt hoa thường.
FORMAT|FORMAT(<value>, <format>)|Định dạng giá trị thành chuỗi, ví dụ "0.0%" hoặc "yyyy-mm".
COMBINEVALUES|COMBINEVALUES(<delimiter>, <a>, <b>[, ...])|Nối nhiều giá trị bằng dấu phân cách.
YEAR|YEAR(<date>)|Năm của ngày.
MONTH|MONTH(<date>)|Tháng (1 đến 12).
DAY|DAY(<date>)|Ngày trong tháng.
QUARTER|QUARTER(<date>)|Quý (1 đến 4).
WEEKDAY|WEEKDAY(<date>[, <returnType>])|Thứ trong tuần. returnType 2: thứ Hai = 1.
WEEKNUM|WEEKNUM(<date>[, <returnType>])|Số tuần trong năm.
EOMONTH|EOMONTH(<date>, <months>)|Ngày cuối tháng, sau months tháng.
EDATE|EDATE(<date>, <months>)|Cộng thêm số tháng.
DATE|DATE(<year>, <month>, <day>)|Tạo một ngày.
DATEVALUE|DATEVALUE(<text>)|Đổi chuỗi thành ngày.
TODAY|TODAY()|Ngày hôm nay.
NOW|NOW()|Thời điểm hiện tại.
DATEDIFF|DATEDIFF(<start>, <end>, <interval>)|Khoảng cách giữa hai ngày theo DAY, MONTH, YEAR...
FILTER|FILTER(<table>, <condition>)|Giữ lại các dòng thỏa điều kiện (lặp từng dòng).
CALCULATE|CALCULATE(<expression>[, <filter>, ...])|Tính biểu thức trong ngữ cảnh lọc đã sửa. Context transition khi có row context.
CALCULATETABLE|CALCULATETABLE(<table>[, <filter>, ...])|Giống CALCULATE nhưng trả về bảng.
RELATEDTABLE|RELATEDTABLE(<table>)|Các dòng liên quan ở bảng phía nhiều.
KEEPFILTERS|KEEPFILTERS(<filter>)|Giữ bộ lọc hiện có, giao thêm bộ lọc mới thay vì ghi đè.
ALL|ALL([<table> hoặc <column>, ...])|Bỏ mọi bộ lọc trên bảng hoặc cột. Cũng trả về bảng giá trị.
ALLNOBLANKROW|ALLNOBLANKROW(<table> hoặc <column>)|Giống ALL nhưng bỏ dòng trống của quan hệ.
REMOVEFILTERS|REMOVEFILTERS([<table> hoặc <column>, ...])|Bỏ bộ lọc (chỉ dùng làm bộ lọc trong CALCULATE).
USERELATIONSHIP|USERELATIONSHIP(<column1>, <column2>)|Bật một quan hệ đang tắt trong CALCULATE.
CROSSFILTER|CROSSFILTER(<column1>, <column2>, <direction>)|Đổi hướng lọc của quan hệ: BOTH, ONEWAY, NONE.
ALLEXCEPT|ALLEXCEPT(<table>, <column>[, ...])|Bỏ bộ lọc trên bảng trừ các cột đã nêu.
ALLSELECTED|ALLSELECTED([<table> hoặc <column>])|Bỏ bộ lọc của visual, giữ bộ lọc bên ngoài (slicer, filter).
VALUES|VALUES(<column> hoặc <table>)|Các giá trị khác nhau đang thấy trong ngữ cảnh (có thể có dòng trống).
DISTINCT|DISTINCT(<column> hoặc <table>)|Các giá trị khác nhau, không thêm dòng trống.
FILTERS|FILTERS(<column>)|Các giá trị đang lọc trực tiếp trên cột.
TREATAS|TREATAS(<table>, <column>[, ...])|Áp giá trị của bảng làm bộ lọc lên cột khác (quan hệ ảo).
RELATED|RELATED(<column>)|Lấy giá trị từ bảng phía một (dimension) theo quan hệ.
LOOKUPVALUE|LOOKUPVALUE(<result>, <searchColumn>, <value>[, ...][, <alternate>])|Tra cứu giá trị theo điều kiện cột.
EARLIER|EARLIER(<column>[, <n>])|Giá trị của cột ở row context bên ngoài.
EARLIEST|EARLIEST(<column>)|Giá trị của cột ở row context ngoài cùng.
ADDCOLUMNS|ADDCOLUMNS(<table>, <name>, <expression>[, ...])|Thêm cột tính toán vào bảng.
SELECTCOLUMNS|SELECTCOLUMNS(<table>, <name>, <expression>[, ...])|Chọn và đặt tên cột mới cho bảng.
ROW|ROW(<name>, <expression>[, ...])|Bảng một dòng.
SUMMARIZE|SUMMARIZE(<table>, <groupBy>[, ...])|Nhóm theo cột. Nên dùng ADDCOLUMNS để thêm giá trị tính.
SUMMARIZECOLUMNS|SUMMARIZECOLUMNS(<groupBy>[, ...][, <filter>, ...][, <name>, <expression>, ...])|Nhóm và tính measure, bỏ các dòng toàn trống. Hàm chính của truy vấn.
TOPN|TOPN(<n>, <table>, <orderBy>[, ASC|DESC][, ...])|N dòng đầu theo thứ tự (có thể nhiều hơn khi đồng hạng).
RANKX|RANKX(<table>, <expression>[, <value>[, ASC|DESC[, Skip|Dense]]])|Thứ hạng của giá trị hiện tại trong bảng.
CROSSJOIN|CROSSJOIN(<table1>, <table2>[, ...])|Tích Descartes của các bảng.
GENERATE|GENERATE(<table1>, <table2>)|Với mỗi dòng của bảng 1, ghép các dòng của bảng 2 (tính theo dòng đó).
GENERATEALL|GENERATEALL(<table1>, <table2>)|Giống GENERATE nhưng giữ dòng không có kết quả.
UNION|UNION(<table1>, <table2>[, ...])|Nối dòng các bảng (giữ trùng).
INTERSECT|INTERSECT(<table1>, <table2>)|Các dòng có trong cả hai bảng.
EXCEPT|EXCEPT(<table1>, <table2>)|Các dòng của bảng 1 không có trong bảng 2.
GENERATESERIES|GENERATESERIES(<start>, <end>[, <step>])|Bảng một cột Value chứa dãy số.
CALENDAR|CALENDAR(<start>, <end>)|Bảng ngày liên tục.
CALENDARAUTO|CALENDARAUTO([<fiscalYearEndMonth>])|Bảng ngày phủ toàn bộ ngày trong mô hình.
DATATABLE|DATATABLE(<name>, <type>[, ...], {{<values>}})|Bảng nhập tay.
DATESYTD|DATESYTD(<dates>[, <yearEnd>])|Các ngày từ đầu năm đến ngày cuối trong ngữ cảnh.
DATESQTD|DATESQTD(<dates>)|Các ngày từ đầu quý.
DATESMTD|DATESMTD(<dates>)|Các ngày từ đầu tháng.
TOTALYTD|TOTALYTD(<expression>, <dates>[, <filter>][, <yearEnd>])|Lũy kế từ đầu năm.
TOTALQTD|TOTALQTD(<expression>, <dates>[, <filter>])|Lũy kế từ đầu quý.
TOTALMTD|TOTALMTD(<expression>, <dates>[, <filter>])|Lũy kế từ đầu tháng.
DATEADD|DATEADD(<dates>, <n>, DAY|MONTH|QUARTER|YEAR)|Dời tập ngày đi n đơn vị.
SAMEPERIODLASTYEAR|SAMEPERIODLASTYEAR(<dates>)|Cùng kỳ năm trước.
PARALLELPERIOD|PARALLELPERIOD(<dates>, <n>, MONTH|QUARTER|YEAR)|Trọn kỳ (tháng, quý, năm) dời đi n đơn vị.
PREVIOUSDAY|PREVIOUSDAY(<dates>)|Ngày trước ngày đầu tiên trong ngữ cảnh.
PREVIOUSMONTH|PREVIOUSMONTH(<dates>)|Trọn tháng trước.
PREVIOUSQUARTER|PREVIOUSQUARTER(<dates>)|Trọn quý trước.
PREVIOUSYEAR|PREVIOUSYEAR(<dates>)|Trọn năm trước.
NEXTDAY|NEXTDAY(<dates>)|Ngày sau ngày cuối trong ngữ cảnh.
NEXTMONTH|NEXTMONTH(<dates>)|Trọn tháng sau.
NEXTQUARTER|NEXTQUARTER(<dates>)|Trọn quý sau.
NEXTYEAR|NEXTYEAR(<dates>)|Trọn năm sau.
DATESBETWEEN|DATESBETWEEN(<dates>, <start>, <end>)|Các ngày trong khoảng (tính cả hai đầu).
DATESINPERIOD|DATESINPERIOD(<dates>, <start>, <n>, DAY|MONTH|QUARTER|YEAR)|Cửa sổ ngày tính từ start, n âm là lùi về trước.
FIRSTDATE|FIRSTDATE(<dates>)|Ngày đầu tiên trong ngữ cảnh (dạng bảng).
LASTDATE|LASTDATE(<dates>)|Ngày cuối cùng trong ngữ cảnh (dạng bảng).
STARTOFMONTH|STARTOFMONTH(<dates>)|Ngày đầu tháng.
STARTOFQUARTER|STARTOFQUARTER(<dates>)|Ngày đầu quý.
STARTOFYEAR|STARTOFYEAR(<dates>)|Ngày đầu năm.
ENDOFMONTH|ENDOFMONTH(<dates>)|Ngày cuối tháng.
ENDOFQUARTER|ENDOFQUARTER(<dates>)|Ngày cuối quý.
ENDOFYEAR|ENDOFYEAR(<dates>)|Ngày cuối năm.
FIRSTNONBLANK|FIRSTNONBLANK(<column>, <expression>)|Giá trị đầu tiên của cột mà biểu thức không trống.
LASTNONBLANK|LASTNONBLANK(<column>, <expression>)|Giá trị cuối cùng của cột mà biểu thức không trống.
FIRSTNONBLANKVALUE|FIRSTNONBLANKVALUE(<column>, <expression>)|Giá trị biểu thức tại giá trị đầu tiên không trống.
LASTNONBLANKVALUE|LASTNONBLANKVALUE(<column>, <expression>)|Giá trị biểu thức tại giá trị cuối cùng không trống (hay dùng cho tồn kho).
CLOSINGBALANCEMONTH|CLOSINGBALANCEMONTH(<expression>, <dates>)|Số dư cuối tháng.
CLOSINGBALANCEQUARTER|CLOSINGBALANCEQUARTER(<expression>, <dates>)|Số dư cuối quý.
CLOSINGBALANCEYEAR|CLOSINGBALANCEYEAR(<expression>, <dates>)|Số dư cuối năm.
OPENINGBALANCEMONTH|OPENINGBALANCEMONTH(<expression>, <dates>)|Số dư đầu tháng (cuối tháng trước).
OPENINGBALANCEQUARTER|OPENINGBALANCEQUARTER(<expression>, <dates>)|Số dư đầu quý.
OPENINGBALANCEYEAR|OPENINGBALANCEYEAR(<expression>, <dates>)|Số dư đầu năm.
`;

export const DAX_FUNCTIONS = RAW.trim()
  .split('\n')
  .map((line) => {
    // signatures may contain "|" (ASC|DESC), so name is the first field and doc the last
    const parts = line.split('|');
    return { name: parts[0], signature: parts.slice(1, -1).join('|'), doc: parts.at(-1) };
  });
