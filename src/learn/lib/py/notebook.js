// Cells on one page that share a Python namespace register here, so "Run all" can run them
// top to bottom (in page order) and stop at the first error.
const registry = new Map(); // ns -> Set<{ el: () => Element, run: () => Promise<boolean> }>

export function registerCell(ns, entry) {
  if (!registry.has(ns)) registry.set(ns, new Set());
  registry.get(ns).add(entry);
  return () => registry.get(ns)?.delete(entry);
}

function ordered(ns) {
  const list = [...(registry.get(ns) || [])].filter((c) => c.el());
  return list.sort((a, b) => (a.el().compareDocumentPosition(b.el()) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

// Run every cell; returns false when a cell failed.
export async function runAll(ns) {
  for (const c of ordered(ns)) {
    if (!(await c.run())) return false;
  }
  return true;
}

// Run the cells above `entry` (used after a NameError), then entry itself.
export async function runUpTo(ns, entry) {
  for (const c of ordered(ns)) {
    if (c === entry) return c.run();
    if (!(await c.run())) return false;
  }
  return false;
}

export const cellCount = (ns) => registry.get(ns)?.size || 0;

// Vietnamese hint for the error types beginners meet most.
export function errorHint(err) {
  if (!err) return '';
  const v = err.evalue || '';
  switch (err.ename) {
    case 'NameError': {
      const name = v.match(/name '([^']+)'/)?.[1];
      return `${name ? `"${name}"` : 'Tên này'} chưa được định nghĩa. Có thể bạn chưa chạy cell tạo ra nó (chạy các cell phía trên), gõ sai tên (Python phân biệt hoa thường) hoặc quên import.`;
    }
    case 'KeyError':
      return `Không có khóa ${v}. Với DataFrame, xem tên cột thật bằng df.columns: tên phân biệt hoa thường và tính cả khoảng trắng.`;
    case 'AttributeError':
      return 'Đối tượng không có thuộc tính hoặc phương thức này. Kiểm tra chính tả và kiểu của đối tượng bằng type(x).';
    case 'IndentationError':
    case 'TabError':
      return 'Thụt lề không khớp. Python dùng thụt lề (4 dấu cách) để biết lệnh nào thuộc khối nào: sau dấu hai chấm phải thụt vào, hết khối thì lùi ra.';
    case 'SyntaxError':
      return 'Câu lệnh sai cú pháp: hay gặp nhất là thiếu dấu hai chấm sau if/for/def, thiếu ngoặc hoặc dấu nháy đóng.';
    case 'TypeError':
      return 'Sai kiểu dữ liệu cho phép tính này, ví dụ cộng chuỗi với số hoặc gọi hàm thiếu tham số. Xem kiểu bằng type(x) hoặc df.dtypes.';
    case 'ValueError':
      return 'Giá trị không hợp lệ cho phép tính này, ví dụ chuyển "abc" thành số, hoặc hai dãy khác độ dài.';
    case 'FileNotFoundError':
      return 'Không thấy tệp. Xem danh sách tệp có sẵn trong khung Dữ liệu; tệp thô nằm trong thư mục raw/.';
    case 'ModuleNotFoundError':
      return 'Không có thư viện này. Trên trang học có sẵn pandas, numpy, matplotlib, scipy, seaborn và thư viện chuẩn của Python. Thư viện khác (thuần Python) cài bằng: import micropip; await micropip.install("tên")';
    case 'IndexError':
      return 'Vị trí vượt quá độ dài. Vị trí trong Python bắt đầu từ 0, phần tử cuối là [-1].';
    case 'ZeroDivisionError':
      return 'Chia cho 0.';
    default:
      return '';
  }
}

// Variables of each notebook for the editor's autocomplete, refreshed after every run.
// contextFor returns a stable object whose fields are read when a suggestion list opens.
const names = new Map();
const contexts = new Map();

export function setNames(ns, value) {
  names.set(ns, value);
}

export function contextFor(ns) {
  if (!contexts.has(ns)) {
    contexts.set(ns, {
      get names() {
        return names.get(ns)?.names || {};
      },
      get columns() {
        return names.get(ns)?.columns || {};
      },
    });
  }
  return contexts.get(ns);
}

export const lessonNs = (slug) => `lesson:${slug}`;
