# Phân tích mạng hashtag TikTok theo thời gian

## Tóm tắt dự án

Dự án bắt đầu từ yêu cầu thu thập ít nhất 20.000 bản ghi, áp dụng kiến thức Social Network Analysis (SNA), chọn thuật toán, trực quan hóa và làm ứng dụng minh họa. Hướng được triển khai là **Dynamic Network Analysis (phân tích mạng động)**: theo dõi các nhóm hashtag thay đổi như thế nào qua từng tháng.

Mạng ở đây là **mạng đồng xuất hiện hashtag**, không phải mạng người dùng theo dõi nhau. Mỗi node là một hashtag; hai node được nối nếu cùng xuất hiện trong một video. Vì dữ liệu có ngày đăng, có thể dựng lại mạng theo tháng và theo dõi cộng đồng qua thời gian.

**Câu hỏi nghiên cứu:** các cộng đồng hashtag hình thành, mở rộng, thu hẹp, hợp nhất, phân tách hoặc biến mất như thế nào từ tháng này sang tháng khác?

## Vì sao chọn hướng này?

Chọn đề tài không có nghĩa các hướng khác kém giá trị. Hướng phù hợp là hướng khớp câu hỏi, dữ liệu sẵn có, thời gian và sản phẩm cần hoàn thành.

| Hướng                                                                                        | Vì sao chưa chọn làm câu hỏi chính                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Community Detection                                                                          | Đây không phải hướng bị loại bỏ: phát hiện cộng đồng là phương pháp cốt lõi trong dự án. Phân tích động bổ sung câu hỏi cộng đồng thay đổi ra sao theo thời gian.                                                          |
| Link Prediction                                                                              | Cần xác định cặp hashtag chưa nối và kiểm tra xem chúng có nối ở thời điểm tương lai không. Dự án hiện tập trung mô tả và theo dõi cộng đồng, chưa thiết kế bộ cặp âm/dương và bài toán dự báo đó.                         |
| Influence Maximization / Influence Blocking                                                  | Cần mô hình lan truyền, thông tin về ai tác động tới ai hoặc dữ liệu cascade, cùng mục tiêu can thiệp/ngân sách. Đồng xuất hiện hashtag không chứng minh quan hệ ảnh hưởng hay nhân quả.                                   |
| Social Media Analytics                                                                       | Là tên gọi rộng cho nhiều dạng phân tích, chưa tự nó xác định câu hỏi và thuật toán cụ thể. Dự án là một bài toán SNA cụ thể trên dữ liệu TikTok.                                                                          |
| Graph Foundation Models; LLM–GNN; Multimodal Graph Learning                                  | Cần mục tiêu học/dự báo, nhãn hoặc quy trình đánh giá mô hình, cùng dữ liệu văn bản, ảnh/âm thanh và tài nguyên huấn luyện phù hợp. Dự án hiện xây dựng mạng hashtag và chưa đặt bài toán mô hình nền tảng đa phương thức. |
| Multilayer / Multiplex Networks; Temporal Multiplex Link Prediction                          | Cần nhiều lớp quan hệ có ý nghĩa riêng, chẳng hạn đồng xuất hiện hashtag, tương tác người dùng và chia sẻ nội dung. Bộ mạng hiện tại có một loại quan hệ chính: đồng xuất hiện hashtag.                                    |
| Budgeted / Diversity-Aware / Submodular Influence Maximization; Graph Reinforcement Learning | Là các hướng tối ưu can thiệp, cần hàm lợi ích, giới hạn ngân sách, mô hình ảnh hưởng và thường cả dữ liệu đánh giá can thiệp. Các đầu vào này chưa có trong dự án.                                                        |
| Privacy-Preserving Graph Learning                                                            | Cần xác định thông tin nhạy cảm, mô hình đe dọa, cơ chế bảo vệ riêng tư và đánh giá đánh đổi riêng tư–độ chính xác; không phải câu hỏi hiện tại.                                                                           |

Vì vậy, Dynamic Network Analysis vừa tận dụng được timestamp đã thu thập, vừa nối tự nhiên các phần mạng, centrality, phát hiện cộng đồng, trực quan hóa và web. Trong phạm vi này, **community detection là một công đoạn**, còn dynamic analysis là câu hỏi xuyên suốt về diễn biến theo thời gian.

## Quy trình từ dữ liệu đến ứng dụng

### Bước 1 — Thu thập, làm sạch và dựng mạng

46 file CSV nguồn có 21.270 dòng thu thập; có thể có video lặp giữa các file. Quy trình làm sạch loại 168 bản ghi trùng, còn **21.102 video**; 20.198 video có hashtag và 904 video không có hashtag. Hashtag được chuẩn hóa trước khi tạo mạng.

Trong một video có `k` hashtag khác nhau, mỗi cặp hashtag tạo một cạnh. Nếu cặp đó cùng xuất hiện trong nhiều video, trọng số cạnh là số video chung. Cạnh không biểu thị chiều tác động.

Mạng tổng hợp sau kiểm định có **24.869 node, 213.266 cạnh vô hướng**. Bộ kiểm định Stage 1 ghi nhận `17 PASS, 0 WARN, 0 FAIL`. Chênh lệch giữa số hashtag thô đã làm sạch (24.880) và số node (24.869) đến từ bước chuẩn hóa nghiêm ngặt hơn: loại hashtag không hợp lệ và gộp các dạng viết tương đương.

Đầu ra quan trọng: `cleaned_data.csv`, `nodes.csv`, `edges.csv`, `adjacency_matrix.npz`, `video_hashtag_mapping.csv` và báo cáo kiểm định. Ma trận kề được lưu dạng sparse để tiết kiệm bộ nhớ.

### Bước 2 — Centrality và cấu trúc mạng

Centrality giúp trả lời “hashtag nào quan trọng?”; mỗi độ đo định nghĩa quan trọng theo một cách khác nhau. Mạng có trọng số, nhưng phần lớn centrality trong dự án được tính trên **cấu trúc không trọng số** (có cạnh hay không). Trọng số số video được dùng thêm cho `strength` và `pagerank_weighted`.

#### Ba nhóm centrality chính

**Degree — số kết nối trực tiếp.** Với hashtag $v$, $C_D(v)=d(v)$; bản chuẩn hóa là $d(v)/(n-1)$. Degree cao nghĩa là hashtag cùng xuất hiện với nhiều hashtag khác. `Strength` cộng trọng số cạnh, nên tính cả tần suất đồng xuất hiện.

**Path-based — vị trí trên các đường đi ngắn.** $d(s,t)$ là số cạnh trên đường ngắn nhất.

- **Betweenness:** $C_B(v)=\sum_{s\ne v\ne t}\sigma_{st}(v)/\sigma_{st}$. Đo mức độ node nằm trên đường ngắn nhất giữa các cặp khác; thường dùng để tìm cầu nối. $\sigma_{st}$ là số đường ngắn nhất từ $s$ đến $t$, còn $\sigma_{st}(v)$ là số đường đi qua $v$.
- **Closeness:** $C_C(v)=(n-1)/\sum_{u\ne v}d(v,u)$. Điểm cao nghĩa là gần các node khác. Chỉ số này cần xử lý thành phần liên thông; trong dự án closeness được tính trên thành phần liên thông lớn nhất (LCC).
- **Harmonic:** $C_H(v)=\sum_{u\ne v}1/d(v,u)$. Node không thể tới được đóng góp 0, nên phù hợp hơn closeness khi mạng không liên thông.

**Spectral — tầm quan trọng lan qua cấu trúc mạng.**

- **Eigenvector:** $Ax=\lambda x$. Node có điểm cao nếu nối với các node cũng có điểm cao.
- **Katz:** $C_K=(I-\alpha A)^{-1}\mathbf{1}-\mathbf{1}$; tính cả các đường đi dài hơn nhưng giảm đóng góp theo $\alpha$, với $\alpha<1/\lambda_{max}$.
- **PageRank:** $PR(v)=(1-d)/n+d\sum_{u\to v}PR(u)/out(u)$. Điểm được truyền qua cạnh; trong dự án dùng $d=0.85$. Có cả biến thể có trọng số.
- **HITS:** gồm Hub và Authority; Hub nối tới nhiều Authority tốt, Authority được nhiều Hub tốt nối tới. Vì mạng dự án vô hướng, hai điểm HITS trùng với Eigenvector và không mang cách diễn giải riêng như trong mạng có hướng.

#### Các chỉ số bổ sung

`Degree distribution` mô tả có bao nhiêu node ở mỗi mức bậc; `density` là tỷ lệ cạnh đang có trên tổng số cạnh có thể có; `average path length` là khoảng cách trung bình giữa các cặp đi tới được; `diameter` là khoảng cách ngắn nhất lớn nhất trong thành phần đang xét. `Clustering coefficient` đo mức hàng xóm của một node cũng nối với nhau; `transitivity` là phiên bản gộp toàn mạng. `Modularity` đánh giá một cách chia cộng đồng có nhiều cạnh nội bộ hơn kỳ vọng hay không; chỉ số này được tính ở Stage 3 cùng phân hoạch cộng đồng.

Các độ đo phụ gồm eccentricity, stress, information, subgraph, functional, leverage, k-shell, neighborhood coreness/centrality và số tam giác. Chúng lần lượt bổ sung góc nhìn về node xa nhất, tải trên đường đi, mọi đường trong mạng, vòng khép kín, vị trí so với hàng xóm và độ sâu trong lõi mạng.

**Kết quả chính:** 436 thành phần liên thông, LCC có 23.471 node (94,4%), 120 node cô lập; density = 0,00069; diameter LCC = 8; average path length LCC ≈ 3,094; bậc trung bình = 17,15; average clustering = 0,864; transitivity = 0,109. Các hashtag `xuhuong`, `fyp`, `viral` thường đứng cao ở nhiều độ đo; `vietnam` nổi bật ở betweenness/PageRank như một cầu nối trong kết quả hiện tại.

**Kiểm chứng:** `compute_centrality.py --self-test` so với đồ thị ví dụ 8 node; báo cáo ghi nhận self-test đạt và các phép đối chiếu trên đồ thị kiểm thử với NetworkX/đại số tuyến tính khớp. Đây là kiểm tra thuật toán trên ví dụ/đồ thị kiểm thử, không phải bằng chứng mọi chỉ số đã được tính lại và so trực tiếp với Gephi trên toàn bộ mạng TikTok. Stage 4 xuất các centrality Python đã tính thành thuộc tính node trong GEXF; chưa có báo cáo đối chiếu trực tiếp Python–Gephi. Nếu làm đối chiếu đó, phải dùng cùng đồ thị, trọng số, thành phần, hướng cạnh và quy ước chuẩn hóa.

Kết quả lưu trong `data/processed/centrality/`: `centrality_all.csv`, `top20_by_measure.csv`, `correlation_spearman_lcc.csv`, `degree_distribution.csv`, `centrality_summary.json`.

### Bước 3 — Chọn và so sánh thuật toán cộng đồng theo thời gian

Để thấy diễn biến, dữ liệu video được chia thành **10 snapshot tháng, từ 01 đến 10/2026**. Mỗi tháng tạo một mạng theo đúng quy tắc Stage 1. Có 7 tháng đầu để chọn tham số và 3 tháng cuối để đánh giá giữ lại. Tập video crawl không đều giữa các tháng, nên dự án còn chạy kiểm tra độ nhạy với tối đa 450 video mỗi tháng.

So sánh bốn cách phân cụm:

| Phương pháp       | Cách làm                                                                                                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Louvain           | Phân cụm độc lập trên từng tháng; baseline nhanh.                                                                                                                                |
| Leiden            | Phân cụm độc lập; baseline tĩnh có chất lượng tốt và ổn định hơn Louvain trong kết quả này.                                                                                      |
| Leiden warm-start | Khởi tạo tháng hiện tại từ phân cụm tháng trước; chỉ dựa trên lịch sử.                                                                                                           |
| Leiden multislice | Tối ưu các tháng cùng lúc; liên kết node hashtag xuất hiện ở các tháng khác nhau để khuyến khích cộng đồng liên tục. Đây là phân tích hồi cứu, không phải dự báo thời gian thực. |

Tham số được chọn trên train là $\gamma=1$, $\omega=5$. Với kết quả toàn chuỗi, Leiden có modularity $Q\approx0.736$; multislice có $Q\approx0.700$ nhưng NMI giữa tháng liên tiếp khoảng 0,917 (so với khoảng 0,557 của Leiden). Nghĩa là multislice giữ cộng đồng liên tục tốt hơn, đổi lại phân hoạch từng tháng có modularity thấp hơn. Nó phù hợp hơn với mục tiêu theo dõi tiến hóa, không nhất thiết “tốt nhất” cho mọi mục tiêu.

Theo dõi cộng đồng dùng mức giống nhau Jaccard và gán các sự kiện birth, death, grow, shrink, merge, split. Phân tích multislice ghi nhận 281 cộng đồng động, lifetime trung bình khoảng 1,75 snapshot; 12 cộng đồng chủ đề tồn tại xuyên suốt 10 tháng. Nhóm hashtag xu hướng chung mở rộng mạnh về cuối kỳ. Kết quả sự kiện tuyệt đối cần thận trọng vì lượng video crawl tăng rõ rệt ở các tháng cuối.

#### Trả lời trực tiếp: mạng bắt đầu từ đâu và chạy về đâu?

- **Không có một node nguồn duy nhất.** Mạng bắt đầu từ 46 file CSV raw, mỗi video đóng góp các hashtag của nó; mọi cặp hashtag trong cùng video tạo cạnh. Snapshot đầu tiên là **2026-01**, gồm 469 video, 1.128 node và 4.094 cạnh.
- Nếu cần chọn “đỉnh đại diện để kể câu chuyện”, cộng đồng động `dyn_id=3` bắt đầu với các hashtag đứng đầu như `xuhuong`, `viral`, `trending`, `xuhuongtiktok`; đây là **đỉnh trung tâm của cộng đồng**, không phải node khởi tạo thuật toán. Multislice tối ưu toàn chuỗi nên không có phép lan truyền bắt đầu từ một seed node.
- Dòng `dyn_id=3` mở rộng thành cộng đồng xu hướng lớn nhất, đạt **1.313 hashtag ở 2026-10**. Các dòng bền vững khác gồm tin tức, lịch sử/anh hùng liệt sĩ, ẩm thực/làm đẹp, giải trí, review phim, du lịch Đà Lạt, tài chính/doanh nghiệp, Mixue và một số dòng game/giáo dục.
- “Cuối cùng có bao nhiêu cộng đồng?” Có ba câu trả lời tùy cách đếm: **223 community cục bộ trong tháng 10**, **281 community động trong toàn chuỗi**, và **12 community động sống đủ cả 10 tháng**. Khi viết kết luận, dùng 281 cho tổng số dòng được theo dõi và 12 cho lõi ổn định; không cộng số community của 10 tháng.

| Cách đếm `leiden_multislice`                    |                                                    Kết quả |
| ----------------------------------------------- | ---------------------------------------------------------: |
| Community cục bộ theo tháng 01 → 10             |                   56, 58, 54, 80, 60, 80, 93, 75, 133, 223 |
| `dyn_id` trong toàn bộ `community_timeline.csv` |                                                        281 |
| `dyn_id` xuất hiện đủ 10 snapshot               |                                                         12 |
| Các sự kiện trong `events.csv`                  | 242 birth, 145 death, 59 grow, 53 shrink, 3 merge, 0 split |

#### Paper và bảng so sánh

Paper/survey trong `README (1) (1).md` là nguồn công thức centrality, không chạy dữ liệu TikTok và không có số community chuẩn để so sánh. Bảng đúng là:

| Đối tượng                  |                             Community count | Điều có thể kết luận                                             |
| -------------------------- | ------------------------------------------: | ---------------------------------------------------------------- |
| Paper/survey               |                               Không báo cáo | Chỉ dùng để đối chiếu định nghĩa/công thức centrality            |
| Project: Louvain           |                               486 dòng động | Baseline tĩnh, NMI liên tháng thấp hơn multislice                |
| Project: Leiden            |                               486 dòng động | Baseline tĩnh có Q cao nhất trong so sánh                        |
| Project: Leiden warm-start |                               484 dòng động | Chỉ dùng lịch sử trước đó, phù hợp hơn cho online                |
| Project: Leiden multislice | **281 dòng động; 12 dòng sống đủ 10 tháng** | Phù hợp nhất để mô tả tiến hóa hồi cứu, không phải dự báo online |

Các con số `Q`, coverage, conductance, NMI, ARI, lifetime và thời gian chạy nằm trong bảng EVALUATE của [README_STAGE3.md](README_STAGE3.md). `README_STAGE3.md` cũng ghi rõ `community` là nhãn cục bộ theo tháng, còn `dyn_id` là mã theo dõi liên thời gian.

**Lưu ý về test:** multislice tối ưu cả chuỗi snapshot, nên các con số test của nó không phải dự báo độc lập về tương lai. Khi cần đánh giá online, xem Leiden warm-start hoặc thiết kế kiểm thử chỉ dùng dữ liệu quá khứ. Tuning hiện chọn $\omega=5$ ở biên trên của lưới đã thử; chưa khẳng định đây là tối ưu toàn cục.

Các chỉ số so sánh gồm modularity, coverage, conductance, NMI/ARI giữa tháng, độ ổn định giữa seed và lifetime/sự kiện cộng đồng. Mã thuật toán nằm ở `stage3_dynamic_communities.py`; kết quả ở `kaggle/stage3_results/stage3_output/` và bản cân bằng ở `kaggle/stage3_results_balanced/stage3_output_balanced/`.

### Bước 4 — Trực quan hóa kết quả bằng Gephi

Python chuẩn bị GEXF từ mạng và kết quả Stage 1–3; Gephi dùng để bố trí, tô màu và xem theo thời gian. Giai đoạn này **không chạy lại thuật toán cộng đồng**.

- `1_static_backbone.gexf`: phần mạng gọn để dễ đọc; kết quả xuất hiện có 699 node và 12.377 cạnh.
- `2_static_full.gexf`: mạng tĩnh đầy đủ, 24.869 node và 213.266 cạnh.
- `3_dynamic_communities.gexf`: mạng hashtag động theo tháng; dùng Timeline của Gephi.
- `4_community_evolution.gexf`: node là cộng đồng tại một tháng, cạnh biểu thị tiếp tục/tách/nhập; đọc từ trái sang phải.

Các kết quả xuất hiện lần lượt có 13.075 node và 87.719 cạnh trong GEXF động; sơ đồ tiến hóa có 252 node và 214 cạnh. Đây là các file lọc theo ngưỡng phục vụ hiển thị, không phải toàn bộ số node/cạnh của Stage 3. Ảnh từng tháng và sơ đồ tiến hóa được lưu trong [`figures/stage4/`](figures/stage4/); hướng dẫn xem chi tiết ở [README_STAGE4.md](README_STAGE4.md).

### Bước 5 — Ứng dụng minh họa Hashtag Currents

Web app Flask đọc các file đã xử lý; không crawl hoặc chạy lại centrality/phát hiện cộng đồng. Người xem chọn tháng, xem mạng và cộng đồng, lọc/tìm hashtag, bấm node để xem hashtag thường đi cùng, video liên quan và sự kiện cộng đồng. Liên kết video mở bài TikTok gốc trong tab mới.

Mạng tổng quan trên web giới hạn tối đa 360 hashtag và 1.800 cạnh có trọng số cao để trình duyệt hoạt động ổn định. Đây là giới hạn hiển thị, không phải dữ liệu phân tích đã bị xóa. Màu thể hiện `dyn_id` của cộng đồng Leiden multislice; không có nghĩa là nhãn chủ đề được gán thủ công. Nút `PHÁT` chuyển lần lượt qua 10 snapshot thật và gọi lại API cho từng tháng.

Chạy từ thư mục gốc dự án trong PowerShell:

```powershell
py -m pip install -r web/requirements.txt
py web/app.py
```

Sau khi Flask khởi động, mở `http://127.0.0.1:5000`. App cần các file temporal, cleaned data và kết quả Stage 3; cần Internet để tải thư viện đồ thị từ CDN và ảnh bìa. Có thể chọn kết quả cân bằng bằng biến môi trường `$env:STAGE3_DIR = "kaggle/stage3_results_balanced/stage3_output_balanced"` trước khi khởi chạy. Chi tiết chức năng và dữ liệu app đọc được mô tả trong [README_STAGE5.md](README_STAGE5.md).

## Giới hạn và cách diễn giải

- Mạng phản ánh **hashtag cùng xuất hiện**, không cho biết hashtag/người dùng gây ảnh hưởng lên nhau.
- Crawl theo chủ đề nguồn và số video khác nhau giữa các tháng; thay đổi quy mô cộng đồng có thể chịu ảnh hưởng của độ phủ dữ liệu.
- Repository không lưu `crawl_time`, `last_access`, `scraped_at` hoặc log Apify. `createTime` chỉ là thời điểm đăng video. Vì vậy **last access crawl hiện không xác định được**, không được thay bằng ngày đăng mới nhất hay ngày sửa file.
- Một video chứa rất nhiều hashtag tạo thành nhiều cạnh cùng lúc; k-shell cao có thể bị ảnh hưởng bởi kiểu video này.
- Multislice giúp mô tả tính liên tục hồi cứu; không được diễn giải như mô hình dự báo độc lập.
- Centrality là các góc nhìn khác nhau về vị trí trong mạng; nên so thứ hạng trong cùng độ đo, không so trực tiếp trị số giữa các công thức khác nhau.

### Notation cốt lõi

| Ký hiệu             | Nghĩa                                                |
| ------------------- | ---------------------------------------------------- | ------- | --- | ------- | --------------- |
| $G_t=(V_t,E_t,W_t)$ | Mạng hashtag tại snapshot $t$                        |
| $N=                 | V                                                    | $, $L=  | E   | $       | Số node và cạnh |
| `community`         | Nhãn cộng đồng cục bộ của một tháng                  |
| `dyn_id`            | Mã cộng đồng được nối qua các tháng                  |
| $Q$                 | Modularity của phân hoạch                            |
| $\gamma$            | Resolution parameter                                 |
| $\omega$            | Trọng số liên kết giữa hai snapshot trong multislice |
| $J(A,B)$            | Jaccard: $                                           | A\cap B | /   | A\cup B | $               |
| NMI / ARI           | Độ giống nhau giữa hai phân hoạch trên node chung    |

Bảng notation đầy đủ và công thức centrality nằm trong [README_STAGE3.md](README_STAGE3.md) và [README (1) (1).md](README%20%281%29%20%281%29.md).

## Tài liệu và mã nguồn theo giai đoạn

- [Yêu cầu ban đầu](request.txt)
- [Lý thuyết và ví dụ Centrality](README%20%281%29%20%281%29.md)
- [Stage 1 — dữ liệu và mạng](README_STAGE1.md)
- [Stage 2 — centrality](README_STAGE2.md)
- [Stage 3 — cộng đồng động](README_STAGE3.md)
- [Stage 4 — Gephi](README_STAGE4.md)
- [Stage 5 — web app](README_STAGE5.md)
- [Web app](../web/app.py)
- [Script centrality](../compute_centrality.py)
- [Script cộng đồng động](../stage3_dynamic_communities.py)
- [Script xuất Gephi](../export_gephi.py)
