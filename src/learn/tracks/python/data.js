// Data files of the Python track. They are written by tools/build-data.mjs into public/py-data/
// (served at /py-data/ on the site and on GitHub for Colab) and copied into the Python working
// folder before any code runs, so pd.read_csv("sales.csv") works the same here and in Colab.

export const DATA_FILES = [
  { name: 'sales.csv', description: 'Các dòng bán hàng 2024-2025 (1.481 dòng): mã đơn, ngày đặt, ngày giao, khách, sản phẩm, kênh, trạng thái, số lượng, đơn giá, giảm giá, doanh thu, giá vốn.' },
  { name: 'products.csv', description: '32 sản phẩm: tên, nhóm hàng, ngành hàng, giá niêm yết, giá vốn, còn bán hay không, ngày ra mắt.' },
  { name: 'customers.csv', description: '140 khách hàng: tên, thành phố, miền, phân khúc, ngày đăng ký.' },
  { name: 'targets.csv', description: 'Chỉ tiêu doanh thu theo tháng và ngành hàng.' },
  { name: 'ab_test.csv', description: 'Thử nghiệm A/B trang thanh toán tháng 11/2025 (6.000 lượt khách): nhóm A (cũ) hoặc B (mới), thiết bị, ngày, có mua không, doanh thu.' },
  { name: 'raw/orders_2025_01.csv', description: 'Đơn tháng 1/2025 xuất từ hệ thống, chưa làm sạch: ngày dd/mm/yyyy, tiền có dấu chấm ngăn cách nghìn, giảm giá dạng "5%", có dòng trùng, dòng trống, chữ thừa khoảng trắng.' },
  { name: 'raw/orders_2025_02.csv', description: 'Đơn tháng 2/2025, cùng cấu trúc với tháng 1 nhưng sạch hơn.' },
  { name: 'raw/customers.csv', description: 'Khách hàng nhập tay: tên và thành phố lẫn hoa thường, thừa khoảng trắng; số điện thoại bắt đầu bằng 0.' },
  { name: 'raw/returns.csv', description: 'Các đơn bị trả hàng tháng 1 và 2/2025.' },
  { name: 'raw/regions.csv', description: 'Bảng tra thành phố thuộc miền nào.' },
  { name: 'raw/feedback.csv', description: 'Phiếu đánh giá của khách năm 2025: điểm 1 tới 5, số ngày giao, có giới thiệu không, bình luận. Có ô bỏ trống, dòng xuất trùng và đơn được đánh giá hai lần.' },
];

export const DATA_PATH = 'py-data/';
export const GITHUB_DATA = 'https://raw.githubusercontent.com/trinpb04/personal-portfolio/main/public/py-data/';
export const COLAB_BASE = 'https://colab.research.google.com/github/trinpb04/personal-portfolio/blob/main/public/notebooks/python/';
