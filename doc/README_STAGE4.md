# Stage 4 — Trực quan hóa kết quả Stage 3 bằng Gephi

## Stage 4 làm gì?

Stage 3 đã chia mạng hashtag thành các cộng đồng theo từng tháng. Stage 4 đưa kết quả đó vào Gephi để quan sát cộng đồng và liên kết thay đổi ra sao theo thời gian. Giai đoạn này **không chạy lại thuật toán tìm cộng đồng**; nó chuyển kết quả thành hình ảnh để đọc và trình bày.

## Hai file GEXF

### `3_dynamic_communities.gexf` — mạng hashtag theo thời gian

- Mỗi **node** là một hashtag; mỗi **edge** nối hai hashtag cùng xuất hiện trong video.
- Node và edge chỉ hiện trong những tháng chúng có dữ liệu. Dùng **Timeline** để xem từng khoảng thời gian.
- Thuộc tính `community` lưu cộng đồng của hashtag theo từng tháng. Màu node là cộng đồng chính của hashtag trong toàn giai đoạn, nên màu không nhất thiết đổi theo tháng.
- File hiện tại giữ hashtag thuộc các cộng đồng tồn tại ít nhất 3 tháng.

### `4_community_evolution.gexf` — sơ đồ các cộng đồng qua tháng

- Mỗi node là một cộng đồng tại một tháng, không phải một hashtag.
- Trục ngang là thời gian; các node cùng hàng thể hiện một cộng đồng được theo dõi qua nhiều tháng.
- Kích thước node biểu thị số hashtag trong cộng đồng.
- Edge nối các cộng đồng giữa các tháng. `relation` cho biết tiếp tục, tách hoặc nhập; hướng mũi tên đi theo thời gian. Độ dày edge biểu thị số hashtag chung, không phải quan hệ nhân quả.
- Vị trí đã được sắp sẵn trong file: không chạy Layout khi mở.

## Mở và xem trong Gephi

Các tên menu bên dưới giữ nguyên theo giao diện Gephi.

### Xem mạng hashtag thay đổi theo tháng

1. Mở **File → Open**, chọn `data/processed/gephi/3_dynamic_communities.gexf`; xác nhận mạng **Undirected**.
2. Mở **Window → Timeline**. Trong **Overview**, chạy **ForceAtlas 2** một lần nếu cần sắp xếp mạng, rồi bấm **Stop**. Giữ nguyên bố cục khi chuyển tháng.
3. Để xem tháng cụ thể, bấm biểu tượng gear trên Timeline → **Set custom bounds...**. Giữ `Bounds Minimum/Maximum` bao phủ toàn bộ dữ liệu; chỉ đổi `Interval Start/End` theo bảng. Bấm **OK**.
4. Chọn tab **Preview** → **Refresh**. Chọn **PNG** trong **Export: SVG/PDF/PNG** để lưu ảnh tháng đó.

Thời gian trong Timeline hiển thị UTC. Ví dụ, đầu tháng 01 theo giờ Việt Nam tương ứng `2025-12-31T17:00:00Z`. `End` là đầu tháng kế tiếp.

| Tháng   | Interval Start (UTC)   | Interval End (UTC)     |
| ------- | ---------------------- | ---------------------- |
| 2026-01 | `2025-12-31T17:00:00Z` | `2026-01-31T17:00:00Z` |
| 2026-02 | `2026-01-31T17:00:00Z` | `2026-02-28T17:00:00Z` |
| 2026-03 | `2026-02-28T17:00:00Z` | `2026-03-31T17:00:00Z` |
| 2026-04 | `2026-03-31T17:00:00Z` | `2026-04-30T17:00:00Z` |
| 2026-05 | `2026-04-30T17:00:00Z` | `2026-05-31T17:00:00Z` |
| 2026-06 | `2026-05-31T17:00:00Z` | `2026-06-30T17:00:00Z` |
| 2026-07 | `2026-06-30T17:00:00Z` | `2026-07-31T17:00:00Z` |
| 2026-08 | `2026-07-31T17:00:00Z` | `2026-08-31T17:00:00Z` |
| 2026-09 | `2026-08-31T17:00:00Z` | `2026-09-30T17:00:00Z` |
| 2026-10 | `2026-09-30T17:00:00Z` | `2026-10-31T17:00:00Z` |

`Set play settings...` chỉ chỉnh hoạt ảnh; `Step size` là phần trăm, không phải số tháng. Dùng **Set custom bounds...** để chọn đúng tháng.

### Xem sơ đồ tiến hóa cộng đồng

1. Mở **File → Open**, chọn `data/processed/gephi/4_community_evolution.gexf`; xác nhận mạng **Directed**.
2. Không chạy Layout vì vị trí đã có sẵn.
3. Chọn **Preview → Refresh**, sau đó xuất PNG bằng **Export: SVG/PDF/PNG**.
4. Đọc từ trái sang phải theo thời gian. Node cùng hàng là cộng đồng tiếp tục; cạnh chéo thể hiện quan hệ tách/nhập giữa các cộng đồng.

## Kết quả đã lưu

Ảnh được lưu trong `doc/figures/stage4/`. Mỗi hình mạng là snapshot của tháng tương ứng; sơ đồ tiến hóa là hình tổng hợp riêng.

| Kết quả                  | Tệp                                                                             |
| ------------------------ | ------------------------------------------------------------------------------- |
| Mạng hashtag tháng 01    | [stage4_timeline_2026-01.png](figures/stage4/stage4_timeline_2026-01.png)       |
| Mạng hashtag tháng 02    | [stage4_timeline_2026-02.png](figures/stage4/stage4_timeline_2026-02.png)       |
| Mạng hashtag tháng 03    | [stage4_timeline_2026-03.png](figures/stage4/stage4_timeline_2026-03.png)       |
| Mạng hashtag tháng 04    | [stage4_timeline_2026-04.png](figures/stage4/stage4_timeline_2026-04.png)       |
| Mạng hashtag tháng 05    | [stage4_timeline_2026-05.png](figures/stage4/stage4_timeline_2026-05.png)       |
| Mạng hashtag tháng 06    | [stage4_timeline_2026-06.png](figures/stage4/stage4_timeline_2026-06.png)       |
| Mạng hashtag tháng 07    | [stage4_timeline_2026-07.png](figures/stage4/stage4_timeline_2026-07.png)       |
| Mạng hashtag tháng 08    | [stage4_timeline_2026-08.png](figures/stage4/stage4_timeline_2026-08.png)       |
| Mạng hashtag tháng 09    | [stage4_timeline_2026-09.png](figures/stage4/stage4_timeline_2026-09.png)       |
| Mạng hashtag tháng 10    | [stage4_timeline_2026-10.png](figures/stage4/stage4_timeline_2026-10.png)       |
| Sơ đồ tiến hóa cộng đồng | [stage4_community_evolution.png](figures/stage4/stage4_community_evolution.png) |

Ví dụ một số snapshot:

| Tháng 01/2026                                                             | Tháng 06/2026                                                             | Tháng 10/2026                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| ![Mạng hashtag tháng 01/2026](figures/stage4/stage4_timeline_2026-01.png) | ![Mạng hashtag tháng 06/2026](figures/stage4/stage4_timeline_2026-06.png) | ![Mạng hashtag tháng 10/2026](figures/stage4/stage4_timeline_2026-10.png) |

## Tạo lại file Gephi

Nếu cần xuất lại từ kết quả Stage 3, chạy ở thư mục gốc dự án:

```powershell
py export_gephi.py --stage3-dir kaggle/stage3_results/stage3_output --method leiden_multislice
```

File GEXF được tạo trong `data/processed/gephi/`. Sau đó mở lại từng file trong Gephi và xuất ảnh như các bước trên.
