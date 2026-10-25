# TikTok Hashtag Co-occurrence SNA — README

## 1. Mục tiêu giai đoạn 1

Stage 1 biến dữ liệu video TikTok thành một mạng hashtag đã được kiểm tra. Nhìn vào mạng này, ta có thể xem hashtag nào thường đi cùng nhau và những nhóm hashtag nào có liên hệ. Đây là dữ liệu nền để Stage 3 tìm các cộng đồng hashtag và theo dõi chúng thay đổi theo thời gian.

## 2. Mạng hashtag từ dữ liệu sạch

| NETWORK                              | NODES                | LINKS                                      | DIRECTED/UNDIRECTED | N (NODE) | L (LINK) | WEIGHT                                 |
| ------------------------------------ | -------------------- | ------------------------------------------ | ------------------- | -------: | -------: | -------------------------------------- |
| TikTok hashtag co-occurrence network | Hashtag đã chuẩn hóa | Hai hashtag cùng xuất hiện trong một video | Undirected          |   24,869 |  213,266 | Số video có chứa đồng thời cặp hashtag |

Trong bảng này, **N** là tổng số node (24,869 hashtag khác nhau), còn **L** là tổng số link (213,266 cặp hashtag khác nhau). `nodes.csv` lưu tên hashtag và tần suất video; `edges.csv` lưu hai hashtag ở hai đầu liên kết và trọng số của liên kết.

Ví dụ thực tế: cạnh `fyp`–`xuhuong` có trọng số **672**, nghĩa là hai hashtag này cùng xuất hiện trong 672 video. Một cạnh không nói hashtag này “dẫn tới” hashtag kia; chúng chỉ cùng xuất hiện, vì vậy mạng là **vô hướng**. Trọng số lớn nghĩa là cặp hashtag cùng xuất hiện thường xuyên hơn.

## 3. Dữ liệu đi từ crawl đến mạng như thế nào?

1. **Crawl:** 46 file CSV trong `data/raw/` được thu thập qua Apify từ các hashtag/chủ đề nguồn. Lượt thu thập có 21,270 dòng; các file nguồn có thể chứa cùng một video.
2. **Làm sạch:** `clean_tiktok_data.py` kiểm tra và chuẩn hóa dữ liệu, loại 168 dòng video trùng, còn 21,102 video. Trong số đó, 20,198 video có hashtag và 904 video không có hashtag. Hashtag được làm sạch và lưu trong `cleaned_data.csv`; đây vẫn là dữ liệu theo từng video.
3. **Tạo node và link:** mỗi hashtag hợp lệ sau chuẩn hóa trở thành một node. Với mỗi video, mỗi cặp hashtag phân biệt trong video tạo một link; nếu cặp đó đã xuất hiện ở video khác, trọng số link được cộng thêm 1.
4. **Tạo ma trận kề:** mỗi hàng và cột ứng với một hashtag theo `node_index.csv`. Giá trị tại hàng `i`, cột `j` là trọng số link giữa hai hashtag đó. Vì mạng vô hướng nên ma trận đối xứng; đường chéo bằng 0 vì một hashtag không được nối với chính nó. Ma trận được lưu dạng sparse để không phải lưu các ô bằng 0.
5. **Kiểm định:** kiểm tra các node, link, trọng số và ma trận có khớp với dữ liệu sạch hay không. Kết quả cuối hiện tại là `PASS (17 PASS, 0 WARN, 0 FAIL)`.

Ví dụ nhỏ: một video có ba hashtag `fyp`, `viral`, `xuhuong` tạo ra ba cặp: `fyp`–`viral`, `fyp`–`xuhuong` và `viral`–`xuhuong`. Mỗi cặp tăng trọng số thêm 1 cho video đó.

## 4. Stage 1 cung cấp gì cho Stage 3?

Mạng tổng hợp ở trên cho biết cấu trúc hashtag của toàn bộ dữ liệu. Để trả lời câu hỏi **các cộng đồng hashtag hình thành, mở rộng, tách, nhập hoặc biến mất ra sao theo thời gian**, Stage 3 cần biết mỗi video được đăng khi nào. Vì vậy, Stage 3 ghép danh sách hashtag đã chuẩn hóa của từng video với `createTime`, rồi dựng một mạng riêng cho mỗi tháng. Quy tắc node, link và trọng số vẫn giữ nguyên như Stage 1; thay đổi là mỗi link chỉ được đếm từ video trong tháng tương ứng.

Nói ngắn gọn: Stage 1 xác định dữ liệu sạch và cách xây mạng nhất quán; Stage 3 dùng video kèm thời gian để so sánh các mạng tháng và phát hiện cộng đồng. Ma trận tổng hợp toàn kỳ hữu ích để mô tả mạng, nhưng không thay thế dữ liệu video có thời gian khi phân tích diễn biến.

## 5. Kết quả cuối cùng Stage 1

| Chỉ số                                          |                            Kết quả |
| ----------------------------------------------- | ---------------------------------: |
| Số video trong `cleaned_data.csv`               |                             21,102 |
| Video có ít nhất một hashtag                    |                             20,198 |
| Video không có hashtag                          |                                904 |
| Hashtag duy nhất / số node                      |                             24,869 |
| Số cạnh vô hướng                                |                            213,266 |
| Số phần tử khác 0 trong ma trận kề đối xứng     |                            426,532 |
| Kích thước ma trận kề                           |                    24,869 × 24,869 |
| Ma trận kề đối xứng                             |                                 Có |
| Đường chéo ma trận bằng 0                       |                                 Có |
| Kiểm tra video lệch trạng thái có/không hashtag |                                  0 |
| Trạng thái kiểm định cuối                       | **PASS (17 PASS, 0 WARN, 0 FAIL)** |

`nnz = 426,532` bằng hai lần số cạnh vô hướng (`2 × 213,266`) vì mỗi cạnh được lưu ở cả vị trí `(i, j)` và `(j, i)` trong ma trận kề đối xứng.

**Giải thích chênh lệch 24,880 (clean) so với 24,869 (node):** `clean_tiktok_data.py` chỉ chuẩn hóa nhẹ nên `summary.json` ghi 24,880 hashtag. Bộ dựng mạng chuẩn hóa chặt hơn: 24,880 − 4 (bị loại: `*`, `@`, `｡`, một chuỗi quá dài/ký tự không hợp lệ) − 7 (bị gộp về cùng node, ví dụ `fyp*` → `fyp`, `tiktokcongnghe”` → `tiktokcongnghe`, `_trending` → `trending`) = 24,869. Chi tiết và kiểm chứng: `evidence_hashtag_gap.py` → `data/processed/network/hashtag_gap_evidence.csv`, `hashtag_gap_summary.json`.

## 6. File đầu vào chính

- `data/processed/cleaned_data.csv` — dữ liệu đã làm sạch, được sử dụng để xây dựng mạng.

## 7. File script liên quan

| File                                  | Vai trò                                                                                                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audit_tiktok_data.py`                | Audit dữ liệu đầu vào                                                                                                                                    |
| `clean_tiktok_data.py`                | Làm sạch dữ liệu và hashtag                                                                                                                              |
| `build_hashtag_network_fixed.py`      | Dựng node, edge, mapping, GraphML và summary                                                                                                             |
| `finalize_stage1_diagnostic_fixed.py` | Kiểm định nhất quán và tạo ma trận kề/báo cáo                                                                                                            |
| `evidence_hashtag_gap.py`             | Chứng minh chênh lệch 24,880 → 24,869 hashtag                                                                                                            |
| `old/`                                | Bản cũ không dùng: `build_hashtag_network.py`, `finalize_stage1.py`, `finalize_stage1_diagnostic.py` (quy tắc chuẩn hóa cũ, không khớp dữ liệu hiện tại) |

## 8. File đầu ra Stage 1

Các file được lưu trong `data/processed/network/`.

| File                                                   | Nội dung / mục đích                                                                                                               |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `nodes.csv`                                            | Danh sách node; gồm ID hashtag và tần suất xuất hiện theo video                                                                   |
| `edges.csv`                                            | Danh sách cặp hashtag và trọng số đồng xuất hiện                                                                                  |
| `video_hashtag_mapping.csv`                            | Mapping video với danh sách hashtag đã chuẩn hóa và số hashtag (20,198 dòng = số video có hashtag)                                |
| `hashtag_gap_evidence.csv`, `hashtag_gap_summary.json` | Bằng chứng chênh lệch 24,880 → 24,869                                                                                             |
| `hashtag_network.graphml`                              | Mạng dạng GraphML, có thể nhập vào Gephi                                                                                          |
| `network_summary.json`                                 | Thống kê tổng quan và định nghĩa mạng                                                                                             |
| `adjacency_matrix.npz`                                 | Ma trận kề sparse định dạng CSR                                                                                                   |
| `node_index.csv`                                       | Ánh xạ node sang chỉ số hàng/cột của ma trận                                                                                      |
| `stage1_validation_report.csv`                         | Chi tiết từng phép kiểm tra và trạng thái PASS/WARN/FAIL                                                                          |
| `stage1_final_report.json`                             | Báo cáo kiểm định tổng hợp dạng JSON                                                                                              |
| `hashtags_missing_from_nodes.csv`                      | Chẩn đoán hashtag có trong dữ liệu nhưng chưa khớp node; sau lần kiểm định PASS hiện không còn chênh lệch theo quy tắc dùng chung |
| `nodes_extra_not_in_cleaned_data.csv`                  | Chẩn đoán node không khớp với tập hashtag trong dữ liệu                                                                           |
| `video_hashtag_count_discrepancies.csv`                | Chẩn đoán video có khác biệt khi đếm hashtag; lần chạy cuối có 0 video lệch trạng thái có/không hashtag                           |

## 9. Cách chạy lại

Chạy các lệnh từ thư mục gốc dự án, nơi có thư mục `data/`:

```powershell
py audit_tiktok_data.py
py clean_tiktok_data.py
py build_hashtag_network_fixed.py
py finalize_stage1_diagnostic_fixed.py
py evidence_hashtag_gap.py
```

Thư viện cần: `py -m pip install pandas scipy numpy`. Lưu ý `clean_tiktok_data.py` đặt cứng `PROJECT_DIR`; sửa lại cho đúng máy trước khi chạy.

**Lưu ý:** Chỉ chạy lại audit/clean nếu cần tái tạo dữ liệu sạch. Nếu `cleaned_data.csv` không thay đổi và chỉ cần dựng lại mạng, chạy từ bước `build_hashtag_network_fixed.py`. Sau khi thay đổi quy tắc chuẩn hóa hoặc dữ liệu, luôn chạy lại cả bước dựng mạng và kiểm định để các file đầu ra đồng bộ.

## 10. Tiêu chí hoàn tất Stage 1

Stage 1 được đánh dấu hoàn tất theo lần chạy hiện tại vì:

- Bộ dựng mạng và bộ kiểm định dùng cùng quy tắc chuẩn hóa hashtag.
- Tập hashtag duy nhất khớp với số node: 24,869.
- Không còn chênh lệch trạng thái video có/không hashtag.
- Các kiểm tra cấu trúc cạnh và ma trận kề đều PASS.
- Báo cáo tổng hợp cuối cùng là `PASS (17 PASS, 0 WARN, 0 FAIL)`.

Nếu dữ liệu hoặc quy tắc chuẩn hóa thay đổi, cần chạy lại pipeline và xác nhận báo cáo kiểm định mới trước khi dùng kết quả cho các phân tích tiếp theo.

## 11. Phạm vi và việc tiếp theo

README này ghi nhận **Stage 1: chuẩn bị dữ liệu, xây dựng mạng và kiểm định cấu trúc**. Phân tích centrality được trình bày trong `README_STAGE2.md`; phát hiện và theo dõi cộng đồng theo thời gian được trình bày trong `README_STAGE3.md`. Mỗi giai đoạn dùng đầu ra Stage 1 theo mục tiêu riêng, và Stage 3 cần giữ thông tin thời gian của từng video để dựng các mạng theo tháng.
