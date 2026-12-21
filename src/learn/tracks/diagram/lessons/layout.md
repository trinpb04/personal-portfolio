## Một hướng chảy

Chọn **một** hướng và giữ nó cho cả hình: **trái sang phải** cho luồng dữ liệu và kiến trúc, **trên xuống dưới** cho lưu đồ quy trình. Người đọc tìm điểm bắt đầu ở góc trên bên trái; đặt nguồn ở đó.

```diagram caption="Trước: mắt phải đi ngược đi xuôi"
flowchart LR
    app[Ứng dụng bán hàng]:::app --> ex[Trích xuất]:::etl
    ex --> raw[Vùng thô]:::lake
    raw --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Dashboard]:::report
    %% @pos app 420 20
    %% @pos ex 40 130
    %% @pos raw 440 240
    %% @pos dwh 60 350
    %% @pos rpt 460 440
```

```diagram caption="Sau: cùng các khối, một hàng từ trái sang phải"
flowchart LR
    app[Ứng dụng bán hàng]:::app --> ex[Trích xuất]:::etl --> raw[Vùng thô]:::lake --> dwh[Kho dữ liệu]:::warehouse --> rpt[Dashboard]:::report
```

Mũi tên đi ngược hướng chính chỉ nên dùng cho thứ thật sự quay lại: vòng lặp, phản hồi, chạy lại khi lỗi.

## Căn hàng và khoảng cách đều

Khối lệch nhau vài điểm ảnh làm hình trông cẩu thả dù nội dung đúng. Trong bảng vẽ:

- bật **Bắt lưới** (mặc định đang bật) để khối tự rơi vào lưới 10 điểm;
- chọn nhiều khối rồi dùng các nút **căn trái, căn giữa, căn trên**;
- chọn từ ba khối trở lên rồi **chia đều theo chiều ngang** (hoặc dọc).

Khối cùng vai trò nên cùng cỡ. Hai khối "Kho dữ liệu" và "Data lake" một to một nhỏ sẽ khiến người đọc hỏi cái nào quan trọng hơn.

## Ít đường cắt

Mỗi chỗ hai mũi tên cắt nhau là một chỗ người đọc phải dừng lại dò. Cách gỡ phổ biến nhất: **xếp thứ tự trên dưới của cột sau theo thứ tự của cột trước**.

```diagram caption="Hai mũi tên cắt nhau chỉ vì hai bảng ở giữa đang đảo chỗ"
flowchart LR
    crm[CRM]:::app --> cust[(Bảng khách hàng)]
    web[Website]:::app --> ord[(Bảng đơn hàng)]
    cust --> dwh[Kho dữ liệu]:::warehouse
    ord --> dwh
    %% @pos crm 40 30
    %% @pos web 40 230
    %% @pos cust 320 220
    %% @pos ord 320 20
    %% @pos dwh 600 120
```

Còn cắt mà không tránh được: đổi mũi tên sang kiểu **gấp khúc** (bảng thuộc tính, mục Đường) để đường đi theo trục, dễ dò hơn đường chéo.

## Nhóm bằng khung, không bằng màu

Khung cho biết "những khối này thuộc cùng một tầng". Màu nên dành cho **một** ý nhấn: phần mới thêm, phần đang lỗi, phần bạn phụ trách.

```diagram caption="Khung gom theo tầng; chỉ phần mới được tô màu khác"
flowchart LR
    subgraph src[Nguồn]
        app[Ứng dụng bán hàng]:::app
        xls[Tệp Excel kế hoạch]:::file
    end
    subgraph ana[Phân tích]
        dwh[Kho dữ liệu]:::warehouse
        rpt[Báo cáo Power BI]:::report
    end
    app --> dwh
    xls --> dwh
    dwh --> rpt
```

```tip
Dùng tối đa ba màu ngoài màu nền: một màu trung tính cho phần lớn khối, một màu cho phần cần chú ý, và đỏ chỉ cho lỗi hoặc rủi ro. Nhiều màu hơn thì cần chú giải, và chú giải là dấu hiệu hình đang quá tải.
```

## Lớp (layer)

Bảng vẽ có **Lớp** như draw.io. Một mẹo hay: để phần vận hành (Airflow, cảnh báo, phân quyền) ở một lớp riêng. Khi trình bày cho nghiệp vụ, ẩn lớp đó đi là có ngay bản tổng quan; khi bàn với kỹ thuật thì bật lại. Lớp được giữ nguyên khi xuất tệp draw.io.

## Danh sách kiểm tra trước khi gửi

1. Có tiêu đề nói rõ sơ đồ trả lời câu hỏi gì.
2. Một hướng chảy; nguồn ở trái hoặc trên.
3. Mọi mũi tên đúng chiều; mũi tên rẽ nhánh có nhãn.
4. Không khối nào đè nhau, rất ít đường cắt.
5. Khung cho tầng, màu cho một ý nhấn.
6. Tên khối là tên người đọc dùng hằng ngày ("Kho dữ liệu bán hàng"), không phải tên máy chủ ("srv-sql-02").

```quiz
{"q": "Hai mũi tên từ cột nguồn sang cột giữa cắt nhau thành chữ X. Cách sửa nhanh nhất là gì?", "options": ["Đổi một mũi tên sang nét đứt", "Đổi chỗ trên dưới của hai khối ở cột giữa (hoặc hai khối nguồn)", "Tô màu khác cho một mũi tên", "Thêm nhãn cho cả hai mũi tên"], "answer": 1, "explain": "Đường cắt sinh ra vì thứ tự hai cột không khớp nhau. Đổi chỗ là hết cắt; màu hay nhãn chỉ che bớt chứ không gỡ được."}
```

Tham khảo: [draw.io documentation](https://www.drawio.com/doc/), [Mermaid: Flowcharts syntax](https://mermaid.js.org/syntax/flowchart.html), [The C4 model](https://c4model.com/).
