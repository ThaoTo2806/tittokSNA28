# Stage 5 — Hashtag Currents

## 1. Ứng dụng này làm gì?

**Hashtag Currents** là web app Python để khám phá mạng hashtag theo tháng và xem các cộng đồng Stage 3 thay đổi theo thời gian. App hướng tới câu hỏi nghiên cứu của dự án: cộng đồng hashtag nào hình thành, mở rộng, duy trì hoặc biến mất?

App dùng lại dữ liệu đã xử lý ở Stage 1–4; không crawl dữ liệu mới và không chạy lại thuật toán phát hiện cộng đồng.

## 2. Chức năng

- **Mạng hashtag tương tác:** mỗi chấm là một hashtag; đường nối hai chấm khi hai hashtag cùng xuất hiện trong ít nhất một video của tháng đang chọn. Node lớn hơn biểu thị hashtag xuất hiện trong nhiều video hơn; edge đậm hơn biểu thị cặp hashtag thường đồng xuất hiện hơn.
- **Chuyển tháng:** chọn một trong 10 snapshot từ 2026-01 đến 2026-10. Mạng và số liệu cập nhật theo tháng.
- **Lọc cộng đồng và tìm hashtag:** xem toàn bộ cộng đồng trong snapshot hoặc tập trung vào một cộng đồng; tìm hashtag để đưa node vào giữa màn hình.
- **Khám phá hashtag:** rê chuột để xem nhanh; nhấn node để xem số video, cộng đồng, các hashtag thường đi kèm và các video liên quan.
- **Mở video gốc:** mỗi video hiển thị ngày đăng, tài khoản, mô tả và liên kết mở bài TikTok gốc. Video mở ở tab mới; app không phát hay tải video về máy.
- **Theo dõi cộng đồng qua tháng:** trong chi tiết hashtag, dải tháng cho thấy các tháng cộng đồng động được theo dõi. Nhấn một tháng trong dải để chuyển tới snapshot đó.
- **Phát diễn biến thật:** nút `PHÁT` tự chuyển qua 10 snapshot tháng và gọi lại API dữ liệu thật; màu node dựa trên `dyn_id` để một cộng đồng được theo dõi giữ cùng màu khi đi qua các tháng.
- **Nhật ký sự kiện:** hiển thị các sự kiện Stage 3 như hình thành, mở rộng, thu hẹp, hợp nhất, phân tách hoặc biến mất.

## 3. Cách đọc mạng

1. **Node / hashtag:** một bong bóng là một hashtag.
2. **Edge / liên kết:** một đường nối là hai hashtag cùng có mặt trong một video.
3. **Weight / trọng số:** số video cùng chứa cặp hashtag; trọng số lớn được vẽ đậm hơn.
4. **Màu:** biểu thị `dyn_id` của Leiden multislice, không phải nhãn `community` cục bộ của riêng tháng. Màu chỉ giúp nhận ra nhóm, không hàm ý tốt/xấu hay chủ đề được gán nhãn sẵn.
5. **Kích thước node:** dựa trên số video trong snapshot có hashtag đó.
6. **Sự kiện cộng đồng:** lấy từ `events.csv` của Stage 3; đây là kết quả theo quy tắc và ngưỡng đã đặt trong pipeline, không phải kết luận biên tập về nội dung video.

Mạng quá lớn sẽ khó đọc trong trình duyệt, vì vậy mỗi tháng app hiển thị tối đa 360 hashtag xuất hiện nhiều nhất và 1,800 liên kết có trọng số cao nhất. Đây là **giới hạn của hình tổng quan**, không phải dữ liệu bị xóa hay Stage 3 chỉ có từng đó hashtag. Lọc cộng đồng giúp tập trung vào một phần mạng.

## 4. Dữ liệu đầu vào

Chạy app từ thư mục gốc dự án. App đọc các file dưới đây, không sửa chúng:

| Giai đoạn | File                                                         | Dùng cho                                                  |
| --------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| Stage 1   | `data/processed/temporal/video_hashtag_time.csv`             | Video, ngày/tháng đăng và danh sách hashtag chuẩn hóa     |
| Stage 1   | `data/processed/cleaned_data.csv`                            | Caption, tài khoản, URL TikTok, ảnh bìa và lượt tương tác |
| Stage 3   | `kaggle/stage3_results/stage3_output/partitions.csv`         | Cộng đồng của hashtag theo snapshot                       |
| Stage 3   | `kaggle/stage3_results/stage3_output/community_timeline.csv` | Quy mô và diễn biến cộng đồng theo tháng                  |
| Stage 3   | `kaggle/stage3_results/stage3_output/events.csv`             | Sự kiện cộng đồng                                         |

App ghép video bằng `video_id` trong file theo thời gian với `id` trong dữ liệu sạch. Đã kiểm tra 20,198 video theo thời gian đều ghép được với một bài ghi sạch có `webVideoUrl`.

Mặc định app dùng kết quả Stage 3 ở `kaggle/stage3_results/stage3_output/` và lọc phương pháp `leiden_multislice`.

## 5. Chạy ứng dụng

Cần Python đã cài trên máy và kết nối Internet khi mở web để tải thư viện đồ thị từ CDN và ảnh bìa TikTok.

Mở PowerShell tại thư mục gốc dự án:

```powershell
py -m pip install -r web/requirements.txt
py web/app.py
```

Mở địa chỉ sau trong trình duyệt:

```text
http://127.0.0.1:5000
```

Để dừng server, quay lại cửa sổ PowerShell và nhấn `Ctrl+C`.

### Dùng kết quả Stage 3 cân bằng

Bản cân bằng giới hạn tối đa 450 video mỗi tháng. Để dùng bản này, đặt biến môi trường trước khi khởi động:

```powershell
$env:STAGE3_DIR = "kaggle/stage3_results_balanced/stage3_output_balanced"
py web/app.py
```

## 6. Thành phần kỹ thuật

- Backend: Flask; đọc CSV đã xử lý và cung cấp dữ liệu cho giao diện.
- Đồ thị tương tác: vis-network; các node/edge được dựng lại theo tháng và bộ lọc.
- Frontend: HTML, CSS và JavaScript thuần; không cần build frontend riêng.
- Tệp ứng dụng: `web/app.py`, `web/templates/index.html`, `web/static/app.css`, `web/static/app.js`.

## 7. Giới hạn cần biết

- Liên kết video mở TikTok trong tab mới; việc phát phụ thuộc quyền truy cập, mạng và tình trạng bài đăng trên TikTok.
- App đang hiển thị kết quả `leiden_multislice`. Phương pháp này phân tích hồi cứu cả chuỗi thời gian, không phải công cụ dự báo cộng đồng tương lai.
- App không mock dữ liệu: Flask đọc các CSV Stage 1/3 và nối video thật qua `video_id`; nút phát chỉ lần lượt gọi các snapshot đã lưu, không tự sinh community.
- Ngày hiển thị theo UTC để thống nhất với các snapshot Stage 3.
- Mạng tổng quan giới hạn node và edge để trình duyệt hoạt động mượt; bộ lọc tháng/cộng đồng là cách xem sâu hơn.
- Nếu đổi hoặc tạo lại kết quả Stage 3, khởi động lại app để nạp lại dữ liệu.

## 8. Metadata crawl và last access

Trong schema hiện tại không có trường `crawl_time`, `last_access`, `scraped_at` hoặc log truy cập Apify. `createTime`/`create_date` là **thời điểm đăng video**, không phải thời điểm crawl. Vì vậy không thể xác nhận “last access crawl” từ repository này; ngày sửa file hoặc ngày đăng mới nhất cũng không phải bằng chứng crawl. Báo cáo nên ghi: **last crawl/access: không được lưu trong dữ liệu hiện tại**. Muốn trả lời được ở lần chạy sau, cần lưu metadata crawl từ nguồn thu thập (ví dụ `crawl_started_at`, `crawl_finished_at`, dataset/run ID và timezone) cùng mỗi batch.

## 9. Định hướng sử dụng

Chọn tháng → quan sát cấu trúc mạng và sự kiện → nhấn hashtag hoặc cộng đồng → xem video minh họa và các hashtag liên quan → chuyển tháng để theo dõi diễn biến. Cách xem này nối kết quả mạng của Stage 1–3 với các bài đăng cụ thể, nhưng không thay thế kiểm định định lượng và phần diễn giải trong báo cáo.
