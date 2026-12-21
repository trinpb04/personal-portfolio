## Vì sao vẽ bằng code

Mermaid là cách viết sơ đồ bằng chữ. GitHub, GitLab, Notion, Obsidian và nhiều wiki tự vẽ khối code ` ```mermaid ` thành hình. Lợi ích:

- sơ đồ nằm cùng code trong repo, sửa qua pull request, xem được ai đổi gì;
- đổi một tên khối là sửa một dòng, không phải kéo lại cả hình;
- không cần công cụ vẽ: README của portfolio có sơ đồ ngay.

Đổi lại, bạn ít kiểm soát vị trí: Mermaid tự xếp. Hình cần bố cục chính xác cho slide thì vẽ tay (hoặc viết Mermaid rồi **Mở trong bảng vẽ** để chỉnh tiếp).

## flowchart: khối và mũi tên

Sửa thử code dưới đây; hình vẽ lại khi bạn gõ:

```mermaid
flowchart LR
    A[Đơn hàng mới] --> B[Kiểm tra tồn kho]
    B --> C{Còn hàng?}
    C -->|Có| D[Giao hàng]
    C -->|Không| E[Báo khách]
```

- Dòng đầu: `flowchart` + hướng: `LR` (trái sang phải), `TB` hoặc `TD` (trên xuống), `RL`, `BT`.
- Khối: `mã[chữ hiện ra]`. Mã dùng để nối, nên ngắn và không dấu.
- Mũi tên: `-->`; có nhãn: `-->|Có|` hoặc `-- Có -->`; nét đứt: `-.->`; nét đậm: `==>`; không đầu mũi tên: `---`.
- Nối liền: `A --> B --> C`. Nhiều khối một lúc: `A & B --> C`.

## Hình khối

| Viết | Hình | Dùng cho |
|---|---|---|
| `A[chữ]` | chữ nhật | bước xử lý |
| `A([chữ])` | viên thuốc | bắt đầu, kết thúc |
| `A{chữ}` | thoi | quyết định |
| `A[(chữ)]` | trụ | cơ sở dữ liệu |
| `A[/chữ/]` | bình hành | nhập, xuất |
| `A((chữ))` | tròn | điểm nối |

Mermaid gốc không có hình "kho dữ liệu", "điều phối" hay "báo cáo". Khóa này dùng **lớp** (class) để chọn hình: thêm `:::tên` sau khối, ví dụ `rpt[Dashboard]:::report`. Với Mermaid gốc, đây chỉ là tên lớp (định nghĩa màu bằng `classDef`), nên code vẫn hợp lệ khi dán lên GitHub, chỉ là hình sẽ là chữ nhật.

```mermaid
flowchart LR
    app[Ứng dụng bán hàng]:::app --> q[Hàng đợi sự kiện]:::queue
    q --> proc[Xử lý luồng]:::etl
    proc --> db[(CSDL đơn hàng)]
    db --> rpt[Dashboard]:::report
```

Gõ `:::` trong ô code là trang gợi ý tên các loại hình.

## subgraph: khung nhóm

```mermaid
flowchart LR
    subgraph src[Nguồn]
        crm[CRM]:::app
        web[Website]:::app
    end
    subgraph plat[Nền tảng dữ liệu]
        dwh[Kho dữ liệu]:::warehouse
    end
    crm --> dwh
    web --> dwh
```

Khối được khai báo lần đầu trong khung nào thì thuộc khung đó. Khai báo khối trong khung trước, nối mũi tên sau, là ít nhầm nhất.

```mistake
title: Đặt mã khối là end hoặc có dấu cách
`end` là từ khóa đóng subgraph; khối tên `end` làm hỏng cả sơ đồ. Mã có dấu cách (`Kho du lieu`) cũng không hợp lệ. Dùng `ket_thuc`, `dwh`, `kho_du_lieu`, còn chữ đẹp có dấu thì để trong ngoặc.
```

## Đưa ra ngoài

- Trong bảng vẽ: **Xuất > Sao chép code Mermaid** cho ra flowchart hoặc erDiagram từ hình đang vẽ.
- **mermaid.live** là trang chính thức để thử Mermaid gốc; nút mermaid.live ở mỗi ô code mở đúng đoạn code đó ở đấy. Mermaid gốc xếp hình hơi khác một chút so với trang này.
- Dán vào README: bọc code bằng ba dấu backtick và chữ `mermaid`.

```quiz
{"q": "Viết thế nào để có mũi tên nét đứt, có nhãn \"làm mới\", từ af tới m?", "options": ["af --> m : làm mới", "af -.->|làm mới| m", "af ==> m (làm mới)", "af --- m"], "answer": 1, "explain": "-.-> là nét đứt; nhãn đặt giữa hai dấu | ngay sau mũi tên."}
```

```quiz
{"q": "Code gồm các dòng `subgraph src[Nguồn]`, `a[CRM]`, `end`, rồi `a --> b[Kho]`. Khối nào nằm trong khung Nguồn?", "options": ["Cả a và b", "Chỉ a", "Chỉ b", "Không khối nào"], "answer": 1, "explain": "b được khai báo lần đầu ở dòng nối, bên ngoài subgraph, nên nằm ngoài khung."}
```

Tham khảo: [Mermaid: Flowcharts syntax](https://mermaid.js.org/syntax/flowchart.html), [Mermaid Live Editor](https://mermaid.live/), [GitHub Docs: Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams).
