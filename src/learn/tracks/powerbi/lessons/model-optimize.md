## Mô hình nhỏ là mô hình nhanh

Ở chế độ **Import**, Power BI nén dữ liệu theo cột (engine VertiPaq) và giữ trong bộ nhớ. Kích thước mô hình phụ thuộc chủ yếu vào **số cột** và **số giá trị khác nhau trong mỗi cột** (cardinality), ít phụ thuộc vào số dòng. Vài nguyên tắc giúp mô hình nhỏ, nhanh và dễ dùng:

| Việc | Vì sao |
|---|---|
| Bỏ cột không dùng (ngay trong Power Query) | mỗi cột tốn bộ nhớ dù không ai kéo vào visual |
| Bỏ dòng không cần (lọc năm cũ, bản ghi test) | ít dữ liệu hơn, refresh nhanh hơn |
| Giảm cardinality: tách ngày giờ thành ngày và giờ, làm tròn số thập phân | cột ít giá trị khác nhau nén tốt hơn nhiều |
| Đúng kiểu dữ liệu: số nguyên cho khóa, không để số dạng text | so sánh và nén hiệu quả hơn |
| Measure thay vì calculated column khi được | measure không chiếm bộ nhớ |
| Tắt Auto date/time | tránh một bảng ngày ẩn cho mỗi cột ngày |

## Cho người làm báo cáo: gọn và rõ

Mô hình là sản phẩm cho người khác dùng. Danh sách field rối làm người làm báo cáo kéo nhầm cột.

- **Ẩn khóa ngoại ở bảng fact**: lọc bằng `Product[ProductKey]` (dimension) lọc được mọi bảng fact; lọc bằng `Sales[ProductKey]` chỉ lọc được Sales.
- **Ẩn cột chỉ dùng để sắp xếp** (MonthNumber) hoặc kỹ thuật.
- **Đặt tên thân thiện**, thêm mô tả (description) cho cột và measure.
- **Default summarization = None** cho cột số không nên cộng (năm, mã, đơn giá), để visual không tự Sum.
- **Display folder** để gom measure theo chủ đề.
- **Hierarchy** Year > Quarter > Month cho drill down.

Mô hình dưới đây cho phép thử ẩn cột: bấm vào một cột rồi chọn **Ẩn trong report view**. Cột ẩn vẫn dùng được trong quan hệ, measure và Sort by column.

```pbimodel
{"start": {}, "visuals": [{"rows": ["Product[Category]"], "measure": "[Total Sales]"}], "height": 520}
```

## Chế độ lưu trữ: Import, DirectQuery, Composite

| Chế độ | Dữ liệu nằm ở đâu | Ưu điểm | Nhược điểm |
|---|---|---|---|
| **Import** | trong mô hình Power BI | nhanh nhất, đủ tính năng DAX và Power Query | dữ liệu cũ tới lần refresh sau; giới hạn dung lượng |
| **DirectQuery** | ở nguồn, mỗi visual gửi truy vấn | dữ liệu gần thời gian thực, không giới hạn kích thước | chậm hơn, phụ thuộc nguồn, giới hạn một số biến đổi và hàm |
| **Composite** | trộn cả hai trong một mô hình | bảng lớn để DirectQuery, dimension nhỏ để Import (Dual) | phức tạp hơn khi thiết kế |
| **Live connection** | mô hình có sẵn trên Service | dùng chung một mô hình chuẩn cho nhiều báo cáo | không sửa mô hình được trong báo cáo |

Thêm vào đó, **Direct Lake** (với Microsoft Fabric) đọc thẳng file Delta trong OneLake, cho tốc độ gần Import mà không cần copy dữ liệu.

```tip
Mặc định chọn Import. Chỉ chọn DirectQuery khi có lý do rõ: dữ liệu quá lớn, cần gần thời gian thực, hoặc quy định không cho copy dữ liệu ra khỏi nguồn.
```

## Công cụ đo

- **Performance Analyzer** (View > Performance analyzer): thời gian từng visual, tách phần DAX query và phần vẽ.
- **DAX query view**: chạy và xem truy vấn DAX mà visual gửi đi.
- **VertiPaq Analyzer** (trong DAX Studio, công cụ ngoài): kích thước từng bảng, từng cột, giúp tìm cột tốn bộ nhớ nhất.

```key
- Kích thước mô hình phụ thuộc số cột và cardinality: bỏ cột thừa, giảm số giá trị khác nhau.
- Ẩn khóa ngoại và cột kỹ thuật; đặt tên, mô tả, summarization cho người dùng.
- Import là mặc định; DirectQuery và Composite khi có lý do.
```

```quiz
{"q": "Cột nào làm mô hình tốn bộ nhớ nhất?", "options": ["Cột Year (2 giá trị) trên 10 triệu dòng", "Cột DateTime đến từng giây trên 10 triệu dòng", "Cột Channel (3 giá trị)", "Cột IsWeekend"], "answer": 1, "explain": "Ngày giờ đến giây có gần như mỗi dòng một giá trị khác nhau nên nén rất kém. Tách thành cột ngày và cột giờ sẽ giảm mạnh."}
```

```quiz
{"q": "Vì sao nên ẩn Sales[ProductKey]?", "options": ["Để bảo mật dữ liệu", "Vì lọc bằng nó không lọc được các bảng fact khác; người dùng nên lọc bằng Product[ProductKey] hoặc thuộc tính của Product", "Vì nó làm mô hình chậm", "Vì quan hệ không dùng được cột hiện"], "answer": 1, "explain": "Ẩn không bảo mật gì cả, chỉ giúp danh sách field gọn và tránh dùng nhầm."}
```

```quiz
{"q": "Báo cáo cần số liệu gần thời gian thực từ một hệ thống rất lớn, không copy dữ liệu ra ngoài được. Chế độ nào hợp?", "options": ["Import", "DirectQuery", "Excel", "Auto date/time"], "answer": 1, "explain": "DirectQuery để dữ liệu ở nguồn và truy vấn mỗi khi xem."}
```

Tham khảo: [Data reduction techniques for Import modeling](https://learn.microsoft.com/en-us/power-bi/guidance/import-modeling-data-reduction), [Storage mode](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode), [DirectQuery model guidance](https://learn.microsoft.com/en-us/power-bi/guidance/directquery-model-guidance), [Performance Analyzer](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-performance-analyzer).
