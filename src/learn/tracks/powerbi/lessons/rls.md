## Row-level security là gì

Một báo cáo bán hàng, nhiều người xem: giám đốc thấy mọi vùng, nhân viên miền Bắc chỉ thấy miền Bắc. Thay vì làm ba báo cáo, Power BI dùng **row-level security** (RLS): giới hạn **dòng dữ liệu** mỗi người thấy được, ngay trong mô hình.

RLS gồm hai phần:

1. **Role** trong mô hình (Modeling > Manage roles): mỗi role có các biểu thức lọc DAX đặt trên bảng.
2. **Gán thành viên** cho role trên Power BI Service (dataset > Security): người dùng hoặc nhóm.

Người xem thuộc một role chỉ thấy các dòng thỏa bộ lọc của role đó. Họ **không gỡ được** bộ lọc này, và `ALL` hay `REMOVEFILTERS` trong measure cũng không vượt qua được nó.

```warning
RLS chỉ áp dụng cho người có quyền **Viewer** trên workspace (hoặc xem qua app, qua chia sẻ). Admin, Member và Contributor của workspace thấy toàn bộ dữ liệu.
```

## Biểu thức lọc

Biểu thức lọc được tính **cho từng dòng** của bảng và phải trả về TRUE hoặc FALSE. Dòng TRUE được giữ.

```dax
-- trên bảng Customer
Customer[Region] = "Miền Bắc"

-- trên bảng Sales
Sales[Channel] IN { "App", "Web" }
```

Bộ lọc đặt trên dimension sẽ **lan theo quan hệ** sang bảng fact như bộ lọc thường (từ phía một sang phía nhiều). Vì vậy lọc ở Customer là đủ để Sales chỉ còn doanh thu của khách miền Bắc. Đặt bộ lọc trên dimension nhỏ thường nhanh hơn lọc thẳng bảng fact lớn.

Một role có thể lọc nhiều bảng: các bộ lọc kết hợp theo kiểu **VÀ**. Một người thuộc nhiều role thì thấy **hợp** dữ liệu của các role.

## Thử trên mô hình

Mô hình dưới đây đã có sẵn role **Miền Bắc**. Chọn **Xem dưới quyền** → Miền Bắc và xem visual thay đổi. Mở **Quản lý role** để xem biểu thức, sửa thử thành miền khác.

```pbimodel
{"tables": ["Date", "Sales", "Product", "Customer", "Staff"], "start": {"roles": [{"name": "Miền Bắc", "filters": {"Customer": "Customer[Region] = \"Miền Bắc\""}}]}, "visuals": [{"rows": ["Customer[Region]"], "measure": "[Total Sales]"}, {"rows": ["Product[Category]"], "measure": "[Total Sales]"}], "roles": true, "height": 580}
```

## RLS động

Ba vùng thì ba role còn được, năm mươi cửa hàng thì không. **RLS động** dùng một role duy nhất và đặt quyền vào **dữ liệu**: bảng ánh xạ email của người dùng với phạm vi họ được xem. `USERPRINCIPALNAME()` trả về email đăng nhập của người đang xem.

Mô hình có bảng `Staff` (Email, StaffName, Region). Role **Nhân viên vùng**:

```dax
-- trên bảng Customer
Customer[Region] =
    LOOKUPVALUE ( Staff[Region], Staff[Email], USERPRINCIPALNAME () )
```

Thêm nhân viên mới chỉ cần thêm một dòng vào Staff. Người không có trong Staff làm LOOKUPVALUE trả về BLANK, nên không thấy khách nào: an toàn theo mặc định.

```pbimodel
{"tables": ["Date", "Sales", "Product", "Customer", "Staff"], "start": {"roles": [{"name": "Nhân viên vùng", "filters": {"Customer": "Customer[Region] = LOOKUPVALUE ( Staff[Region], Staff[Email], USERPRINCIPALNAME () )"}}]}, "visuals": [{"rows": ["Customer[Region]"], "measure": "[Total Sales]"}], "roles": true, "height": 560}
```

Chọn Xem dưới quyền → Nhân viên vùng rồi đổi **Tài khoản** giữa lan, minh, hoa và khach@vidu.vn.

```tip
Cách khác cho RLS động: nối bảng bảo mật vào mô hình bằng quan hệ, đặt bộ lọc `Staff[Email] = USERPRINCIPALNAME()` trên bảng Staff và để bộ lọc lan theo quan hệ. Cách này cần quan hệ phù hợp (thường là bảng Region trung gian), đổi lại không phải tra cứu cho mỗi dòng.
```

## Kiểm tra và những thứ RLS không làm

- **View as** trong Desktop (Modeling > View as) cho chọn role và **Other user** để giả lập email: dùng nó sau mỗi lần sửa role.
- Trên Service: dataset > Security > **Test as role**.
- RLS lọc **dòng**. Muốn giấu cả **bảng hoặc cột** (ví dụ cột lương), dùng **object-level security** (OLS), cấu hình bằng công cụ ngoài như Tabular Editor.

```key
- Role = biểu thức lọc DAX trên bảng, tính cho từng dòng, trả về TRUE/FALSE.
- Bộ lọc lan theo quan hệ như bộ lọc thường; nhiều bảng trong một role là VÀ, nhiều role là HOẶC.
- RLS động: một role, bảng ánh xạ người dùng, USERPRINCIPALNAME().
- Luôn kiểm tra bằng View as; RLS không áp dụng cho Admin/Member/Contributor.
```

```quiz
{"q": "Role có bộ lọc Customer[Region] = \"Miền Nam\". Visual doanh thu theo ngành hàng hiện gì với người trong role?", "options": ["Doanh thu toàn công ty", "Doanh thu của khách miền Nam, chia theo ngành hàng", "Lỗi vì Product không bị lọc", "Trống"], "answer": 1, "explain": "Bộ lọc trên Customer lan sang Sales. Product không bị lọc nên vẫn đủ ngành hàng, nhưng số liệu chỉ của khách miền Nam."}
```

```quiz
{"q": "Một người thuộc cả role Miền Bắc và role Miền Nam. Họ thấy gì?", "options": ["Không thấy gì vì hai bộ lọc mâu thuẫn", "Dữ liệu của cả miền Bắc và miền Nam", "Chỉ role tạo trước", "Lỗi"], "answer": 1, "explain": "Nhiều role kết hợp theo kiểu hợp (OR)."}
```

```quiz
{"q": "Đồng nghiệp là Member của workspace than rằng RLS không có tác dụng với họ. Vì sao?", "options": ["Biểu thức sai", "RLS chỉ áp dụng cho người có quyền Viewer", "Cần publish lại", "Cần refresh"], "answer": 1, "explain": "Admin, Member, Contributor có quyền sửa dataset nên không bị RLS giới hạn. Kiểm tra bằng View as hoặc tài khoản Viewer."}
```

Tham khảo: [Row-level security with Power BI](https://learn.microsoft.com/en-us/fabric/security/service-admin-row-level-security), [RLS guidance in Power BI Desktop](https://learn.microsoft.com/en-us/power-bi/guidance/rls-guidance), [USERPRINCIPALNAME](https://learn.microsoft.com/en-us/dax/userprincipalname-function-dax), [Object-level security](https://learn.microsoft.com/en-us/fabric/security/service-admin-object-level-security).
