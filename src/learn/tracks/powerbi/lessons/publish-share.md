## Từ Desktop lên Service

Power BI Desktop là nơi **làm** báo cáo; **Power BI Service** (app.powerbi.com, nay nằm trong Microsoft Fabric) là nơi **chia sẻ** và **vận hành**. Bấm **Publish** trong Desktop, chọn workspace, tệp .pbix được tách thành hai thứ trên Service:

| Trên Service | Là gì |
|---|---|
| **Semantic model** (trước đây gọi là dataset) | mô hình: bảng, quan hệ, measure, RLS, lịch refresh |
| **Report** | các trang visual, đọc dữ liệu từ semantic model |

Một semantic model có thể phục vụ nhiều report. Cách làm tốt ở tổ chức lớn: một mô hình chuẩn được chứng nhận, nhiều báo cáo nối vào nó bằng **live connection** (Get data > Power BI semantic models), thay vì mỗi người tự import một bản riêng.

Trên Service còn có **dashboard**: một trang gồm các **tile** được **pin** từ nhiều report, hợp để theo dõi nhanh và đặt **alert** (cảnh báo khi một card vượt ngưỡng). Dashboard không phải report: không có slicer, không cross-filter giữa các tile.

## Workspace và vai trò

**Workspace** là chỗ cả nhóm cùng làm việc với nội dung. **My workspace** là chỗ riêng của mỗi người, chỉ để thử, không nên chia sẻ từ đây.

| Vai trò | Xem | Sửa, publish nội dung | Chia sẻ lại, tạo app | Quản lý thành viên, xóa workspace |
|---|---|---|---|---|
| **Viewer** | có | | | |
| **Contributor** | có | có | | |
| **Member** | có | có | có | thêm Member, Contributor, Viewer |
| **Admin** | có | có | có | có |

Nhớ lại bài RLS: **chỉ Viewer bị RLS giới hạn**. Người cần xem báo cáo có bảo mật theo dòng phải là Viewer của workspace (hoặc xem qua app, qua chia sẻ), không phải Member hay Contributor.

## App: phát hành cho người xem

**App** đóng gói report, dashboard của một workspace thành một sản phẩm cho người xem: có menu điều hướng, có thể có nhiều **audience** (nhóm người xem khác nhau thấy các trang khác nhau). Người làm tiếp tục sửa trong workspace; người xem chỉ thấy bản mới khi app được **update**. Đây là cách chia sẻ được khuyên dùng cho số đông người xem.

## Các cách chia sẻ khác

| Cách | Hợp khi | Lưu ý |
|---|---|---|
| **Share** một report hay dashboard | chia cho vài người cụ thể | cấp quyền xem trực tiếp; có thể cho phép **Reshare** và **Build** |
| **Link** chia sẻ | gửi nhanh trong tổ chức | chọn ai dùng được link: người trong tổ chức, người cụ thể... |
| **Teams**, **SharePoint**, **PowerPoint** | đưa báo cáo vào nơi mọi người làm việc | vẫn tôn trọng quyền và RLS |
| **Subscription** | gửi ảnh chụp báo cáo qua email theo lịch | |
| **Export** PDF, PowerPoint, Excel | báo cáo tĩnh | dữ liệu xuất ra nằm ngoài kiểm soát của Power BI |
| **Publish to web** | dữ liệu **công khai** trên website | **bất kỳ ai trên Internet** xem được, không xác thực; tuyệt đối không dùng cho dữ liệu nội bộ |

Quyền **Build** trên semantic model cho phép người khác tạo report mới từ mô hình đó (kể cả Analyze in Excel).

```warning
Publish to web không phải "chia sẻ cho đồng nghiệp". Link sinh ra là công khai, bị máy tìm kiếm thu thập được, và RLS không áp dụng. Nhiều tổ chức tắt hẳn tính năng này trong Admin portal.
```

## Giấy phép

Một cách nhớ đơn giản (chi tiết có thể đổi theo thời gian, xem trang giá của Microsoft):

- **Free**: tự làm trong My workspace, không chia sẻ được.
- **Pro**: tạo và chia sẻ nội dung, xem nội dung người khác chia sẻ. Cả người chia sẻ lẫn người xem đều cần Pro, trừ khi workspace nằm trên capacity đủ lớn.
- **Premium Per User (PPU)**: thêm tính năng cao cấp cho từng người.
- **Capacity** (Fabric F SKU hoặc Premium P): tổ chức mua tài nguyên riêng; với capacity từ F64 trở lên, người dùng Free cũng **xem** được nội dung trong workspace đặt trên capacity đó.

## Quản trị nội dung

- **Endorsement**: đánh dấu nội dung là **Promoted** (người làm tự đề xuất) hoặc **Certified** (được người có thẩm quyền xác nhận) để mọi người biết nên dùng mô hình nào.
- **Sensitivity label** (Microsoft Purview): gắn nhãn Confidential... và nhãn đi theo cả khi xuất ra Excel, PDF.
- **Lineage view**: xem nguồn dữ liệu nào chảy vào mô hình nào, báo cáo nào dùng mô hình nào; hữu ích trước khi sửa hay xóa.
- **Deployment pipelines**: chuyển nội dung qua các giai đoạn Development → Test → Production.

```key
- Publish tách .pbix thành semantic model và report; một mô hình phục vụ nhiều report.
- Workspace có bốn vai trò: Admin, Member, Contributor, Viewer; chỉ Viewer bị RLS giới hạn.
- App là cách phát hành cho số đông người xem; Share và link cho vài người.
- Publish to web là công khai cho cả Internet.
- Endorsement, sensitivity label, lineage, deployment pipeline giúp quản trị nội dung.
```

```quiz
{"q": "Đồng nghiệp chỉ cần xem báo cáo có RLS. Gán vai trò nào trong workspace?", "options": ["Admin", "Member", "Contributor", "Viewer"], "answer": 3, "explain": "Viewer chỉ xem và bị RLS giới hạn. Các vai trò còn lại có quyền sửa nên thấy toàn bộ dữ liệu."}
```

```quiz
{"q": "Cần đưa báo cáo doanh thu nội bộ cho 300 nhân viên bán hàng, có menu gọn và cập nhật có kiểm soát. Cách nào hợp nhất?", "options": ["Publish to web", "Gửi tệp .pbix qua email", "Tạo app từ workspace", "Thêm cả 300 người làm Member"], "answer": 2, "explain": "App phát hành nội dung cho số đông người xem, tách bản đang làm khỏi bản người xem thấy."}
```

```quiz
{"q": "Publish to web phù hợp cho trường hợp nào?", "options": ["Báo cáo lương nhân viên", "Báo cáo nội bộ có RLS", "Số liệu đã công khai, cần nhúng vào website cho bất kỳ ai xem", "Chia sẻ cho sếp"], "answer": 2, "explain": "Link Publish to web công khai, không xác thực, không có RLS."}
```

```quiz
{"q": "Sau khi publish, tệp .pbix trở thành gì trên Service?", "options": ["Chỉ một report", "Một semantic model và một report", "Một dashboard", "Một dataflow"], "answer": 1, "explain": "Mô hình và báo cáo được tách riêng; dashboard là thứ bạn tự tạo bằng cách pin tile."}
```

Tham khảo: [Publish from Power BI Desktop](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-upload-desktop-files), [Roles in workspaces](https://learn.microsoft.com/en-us/fabric/fundamentals/roles-workspaces), [Publish an app](https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-create-distribute-apps), [Ways to share your work](https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-how-to-collaborate-distribute-dashboards-reports), [Publish to web](https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-publish-to-web), [Licenses](https://learn.microsoft.com/en-us/fabric/enterprise/licenses), [Endorsement](https://learn.microsoft.com/en-us/fabric/governance/endorsement-overview).
