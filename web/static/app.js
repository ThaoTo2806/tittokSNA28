const monthSelect = document.querySelector("#month-select");
const communitySelect = document.querySelector("#community-select");
const searchInput = document.querySelector("#search-input");
const networkElement = document.querySelector("#network");
const detailPanel = document.querySelector("#detail-panel");
const loading = document.querySelector("#loading");
const playTimeline = document.querySelector("#play-timeline");
const colorSet = [
  "#176b53",
  "#e88957",
  "#347b9f",
  "#bf5d61",
  "#7b69a8",
  "#5a8c55",
  "#cc8b35",
  "#368d87",
  "#9c6482",
  "#708c9e",
  "#b26738",
  "#4b7393",
];
let network = null;
let nodeData = null;
let edgeData = null;
let currentNodes = [];

function communityColor(community, dynId) {
  const stableId = dynId >= 0 ? dynId : community;
  return stableId < 0 ? "#aab6af" : colorSet[stableId % colorSet.length];
}

function showLoading(active) {
  loading.classList.toggle("visible", active);
}

function formatNumber(value) {
  return new Intl.NumberFormat("vi-VN").format(value || 0);
}

async function loadSnapshot() {
  showLoading(true);
  detailPanel.innerHTML = `<div class="detail-empty"><p class="panel-kicker">MONTHLY SNAPSHOT</p><h2>Đang tải mạng...</h2></div>`;
  const params = new URLSearchParams({
    month: monthSelect.value,
    community: communitySelect.value,
  });
  try {
    const response = await fetch(`/api/overview?${params}`);
    if (!response.ok) throw new Error("Không tải được snapshot");
    const snapshot = await response.json();
    currentNodes = snapshot.nodes;
    document.querySelector("#video-count").textContent = formatNumber(
      snapshot.video_count,
    );
    document.querySelector("#node-count").textContent = formatNumber(
      snapshot.node_count,
    );
    document.querySelector("#edge-count").textContent = formatNumber(
      snapshot.edge_count,
    );
    document.querySelector("#graph-title").textContent =
      `Mạng hashtag · ${snapshot.month}`;
    document.querySelector("#graph-note").textContent = snapshot.truncated
      ? "Đang hiển thị các hashtag xuất hiện nhiều nhất để đồ thị dễ đọc"
      : "Kích thước node theo số video có hashtag";
    communitySelect.innerHTML =
      `<option value="all">Tất cả cộng đồng</option>` +
      snapshot.communities
        .map((id) => `<option value="${id}">Cộng đồng ${id}</option>`)
        .join("");
    communitySelect.value = snapshot.selected_community;
    drawGraph(snapshot);
    drawEvents(snapshot);
    detailPanel.innerHTML = `<div class="detail-empty"><span class="empty-orbit"><i></i><i></i><i></i></span><p class="panel-kicker">EXPLORE THE NETWORK</p><h2>Chọn một nút<br>để bắt đầu.</h2><p>Rê chuột lên hashtag để xem nhanh. Nhấn vào nút để xem video và các hashtag thường đi cùng.</p></div>`;
  } catch (error) {
    document.querySelector("#graph-title").textContent =
      "Không tải được dữ liệu";
    detailPanel.innerHTML = `<div class="detail-empty"><h2>Có lỗi khi tải snapshot.</h2><p>${error.message}</p></div>`;
  } finally {
    showLoading(false);
  }
}

function drawGraph(snapshot) {
  const nodes = snapshot.nodes.map((node) => ({
    id: node.id,
    label: node.label,
    title: `${node.label}\n${formatNumber(node.frequency)} video trong tháng\nCộng đồng động ${node.dyn_id < 0 ? "chưa gán" : node.dyn_id}`,
    value: Math.max(4, Math.sqrt(node.frequency)),
    color: {
      background: communityColor(node.community, node.dyn_id),
      border: "#ffffff",
      highlight: { background: "#f0a468", border: "#fff" },
    },
    font: {
      color: "#20372e",
      size: 12,
      face: "Manrope",
      strokeWidth: 3,
      strokeColor: "#ffffff",
    },
    borderWidth: 1,
  }));
  const edges = snapshot.edges.map((edge) => ({
    ...edge,
    color: { color: "rgba(68, 104, 86, .22)", highlight: "#e88957" },
    smooth: { type: "continuous", roundness: 0.12 },
  }));
  nodeData = new vis.DataSet(nodes);
  edgeData = new vis.DataSet(edges);
  if (network) network.destroy();
  network = new vis.Network(
    networkElement,
    { nodes: nodeData, edges: edgeData },
    {
      autoResize: true,
      interaction: {
        hover: true,
        tooltipDelay: 180,
        hideEdgesOnDrag: true,
        navigationButtons: false,
        keyboard: { enabled: true },
      },
      physics: {
        solver: "barnesHut",
        barnesHut: {
          gravitationalConstant: -5200,
          centralGravity: 0.22,
          springLength: 105,
          springConstant: 0.035,
          damping: 0.16,
        },
        stabilization: { iterations: 220, fit: true },
      },
      nodes: { shape: "dot", scaling: { min: 5, max: 34 }, chosen: true },
      edges: {
        width: 0.55,
        scaling: { min: 0.5, max: 4 },
        selectionWidth: 1.5,
      },
    },
  );
  network.on("click", (params) => {
    if (params.nodes.length) loadHashtag(params.nodes[0]);
    else resetDetails();
  });
  network.on("doubleClick", (params) => {
    if (!params.nodes.length) return;
    const node = currentNodes.find((item) => item.id === params.nodes[0]);
    if (node && node.community >= 0) loadCommunity(node.community);
  });
}

function drawEvents(snapshot) {
  const events = snapshot.events;
  document.querySelector("#event-month").textContent = snapshot.month;
  document.querySelector("#event-count").textContent = events.length
    ? `${events.length} sự kiện`
    : "Chưa ghi nhận";
  document.querySelector("#event-label").textContent = events.length
    ? "Trong cộng đồng được theo dõi"
    : "Không có sự kiện nổi bật trong tháng";
  const list = document.querySelector("#events-list");
  if (!events.length) {
    list.innerHTML = `<p class="muted">Tháng này không có sự kiện cộng đồng nổi bật được ghi nhận.</p>`;
    return;
  }
  const labels = {
    birth: "Hình thành",
    death: "Biến mất",
    grow: "Mở rộng",
    shrink: "Thu hẹp",
    merge: "Hợp nhất",
    split: "Phân tách",
  };
  list.innerHTML = events
    .slice(0, 9)
    .map(
      (event) =>
        `<article class="event-item" data-event="${event.event}"><span class="event-type">${labels[event.event] || event.event} · C${event.dyn_id}</span><p>${escapeHtml(event.top_hashtags.split("|").slice(0, 4).join(" · "))} <b>(${formatNumber(event.size)} hashtag)</b></p></article>`,
    )
    .join("");
}

async function loadHashtag(tag) {
  const params = new URLSearchParams({ month: monthSelect.value });
  const response = await fetch(
    `/api/hashtag/${encodeURIComponent(tag)}?${params}`,
  );
  if (!response.ok) return;
  const detail = await response.json();
  detailPanel.innerHTML = hashtagMarkup(detail);
  detailPanel
    .querySelector(".close-detail")
    ?.addEventListener("click", resetDetails);
  detailPanel.querySelectorAll("[data-tag]").forEach((button) =>
    button.addEventListener("click", () => {
      const relatedTag = button.getAttribute("data-tag");
      network?.focus(relatedTag, {
        scale: 1.35,
        animation: { duration: 380, easingFunction: "easeInOutQuad" },
      });
      loadHashtag(relatedTag);
    }),
  );
  detailPanel.querySelectorAll("[data-month]").forEach((button) =>
    button.addEventListener("click", () => {
      monthSelect.value = button.getAttribute("data-month");
      loadSnapshot().then(() => loadHashtag(tag));
    }),
  );
  detailPanel.querySelectorAll(".video-card").forEach((card) =>
    card.addEventListener("mouseenter", () => {
      const id = card.dataset.video;
      network?.selectNodes([tag]);
      network?.focus(tag, { scale: 1.1, animation: false });
      card.dataset.activeVideo = id;
    }),
  );
  if (detail.community >= 0) {
    const button = detailPanel.querySelector("[data-community]");
    button?.addEventListener("click", () => loadCommunity(detail.community));
  }
}

function hashtagMarkup(detail) {
  const videos = detail.videos
    .map(
      (video) =>
        `<article class="video-card" data-video="${escapeHtml(video.id)}"><img class="video-cover" src="${escapeHtml(video.cover || "")}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div class="video-copy"><span class="video-date">${escapeHtml(video.date)} · ${escapeHtml(video.creator || "TikTok")}</span><p>${escapeHtml(video.caption || "Không có mô tả")}</p>${video.url ? `<a href="${escapeHtml(video.url)}" target="_blank" rel="noopener noreferrer">Mở video gốc ↗</a>` : ""}</div></article>`,
    )
    .join("");
  const neighbors = detail.neighbors
    .map(
      (item) =>
        `<button class="tag-chip" data-tag="${escapeHtml(item.hashtag)}">#${escapeHtml(item.hashtag)} <small>${formatNumber(item.videos)}</small></button>`,
    )
    .join("");
  const history = detail.history
    .map(
      (item) =>
        `<button class="history-point" data-month="${escapeHtml(item.month)}" title="${escapeHtml(item.month)} · ${escapeHtml(item.event)} · ${formatNumber(item.size)} hashtag"><i></i><span>${escapeHtml(item.month.slice(5))}</span></button>`,
    )
    .join("");
  const historySection = detail.history.length
    ? `<p class="section-label">Cộng đồng động · dyn ${detail.dyn_id}</p><div class="community-history">${history}</div><p class="history-caption">Mỗi điểm là một tháng cộng đồng này được theo dõi.</p>`
    : "";
  return `<div class="detail-content"><div class="detail-topline"><div><p class="panel-kicker">HASHTAG DETAIL</p><h2 class="detail-tag">#${escapeHtml(detail.hashtag)}</h2><p class="detail-caption">${detail.month} · mạng đồng xuất hiện</p></div><button class="close-detail" aria-label="Đóng">×</button></div><div class="detail-stats"><div><span>VIDEO TRONG THÁNG</span><b>${formatNumber(detail.video_count)}</b></div><div><span>CỘNG ĐỒNG</span><b>${detail.community < 0 ? "—" : `<button class="tag-chip" data-community>Nhóm ${detail.community} ↗</button>`}</b></div></div>${historySection}<p class="section-label">Hay đi cùng hashtag này</p><div class="tag-list">${neighbors || `<span class="muted">Chưa có hashtag liên kết</span>`}</div><p class="section-label">Video liên quan · mới đăng trước</p>${videos || `<p class="muted">Không tìm thấy video trong tháng.</p>`}</div>`;
}

async function loadCommunity(communityId) {
  const params = new URLSearchParams({ month: monthSelect.value });
  const response = await fetch(`/api/community/${communityId}?${params}`);
  if (!response.ok) return;
  const detail = await response.json();
  const tags = detail.top_hashtags
    .map(
      (item) =>
        `<button class="tag-chip" data-tag="${escapeHtml(item.hashtag)}">#${escapeHtml(item.hashtag)} <small>${formatNumber(item.videos)}</small></button>`,
    )
    .join("");
  const history = detail.history
    .map(
      (item) =>
        `<button class="history-point" data-month="${escapeHtml(item.month)}" title="${escapeHtml(item.month)} · ${escapeHtml(item.event)} · ${formatNumber(item.size)} hashtag"><i></i><span>${escapeHtml(item.month.slice(5))}</span></button>`,
    )
    .join("");
  const videos = detail.sample_videos
    .slice(0, 5)
    .map(
      (video) =>
        `<article class="video-card"><img class="video-cover" src="${escapeHtml(video.cover || "")}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div class="video-copy"><span class="video-date">${escapeHtml(video.date)} · ${escapeHtml(video.creator || "TikTok")}</span><p>${escapeHtml(video.caption || "Không có mô tả")}</p>${video.url ? `<a href="${escapeHtml(video.url)}" target="_blank" rel="noopener noreferrer">Mở video gốc ↗</a>` : ""}</div></article>`,
    )
    .join("");
  detailPanel.innerHTML = `<div class="detail-content"><div class="detail-topline"><div><p class="panel-kicker">COMMUNITY · ${detail.month}</p><h2 class="detail-tag">Cộng đồng ${detail.community}</h2></div><button class="close-detail" aria-label="Đóng">×</button></div><div class="detail-stats"><div><span>HASHTAG</span><b>${formatNumber(detail.hashtag_count)}</b></div><div><span>VIDEO CÓ THÀNH VIÊN</span><b>${formatNumber(detail.video_count)}</b></div></div><p class="section-label">Diễn biến cộng đồng · dyn ${detail.dyn_id}</p><div class="community-history">${history}</div><p class="history-caption">Nhấn một tháng để mở snapshot và xem các hashtag trong cộng đồng.</p><p class="section-label">Hashtag nổi bật</p><div class="tag-list">${tags}</div><p class="section-label">Một số video thuộc cộng đồng</p>${videos}</div>`;
  detailPanel
    .querySelector(".close-detail")
    ?.addEventListener("click", resetDetails);
  detailPanel
    .querySelectorAll("[data-tag]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        loadHashtag(button.getAttribute("data-tag")),
      ),
    );
  detailPanel.querySelectorAll("[data-month]").forEach((button) =>
    button.addEventListener("click", () => {
      monthSelect.value = button.getAttribute("data-month");
      loadSnapshot().then(() => loadCommunity(communityId));
    }),
  );
}

function resetDetails() {
  detailPanel.innerHTML = `<div class="detail-empty"><span class="empty-orbit"><i></i><i></i><i></i></span><p class="panel-kicker">EXPLORE THE NETWORK</p><h2>Chọn một nút<br>để bắt đầu.</h2><p>Rê chuột lên hashtag để xem nhanh. Nhấn vào nút để xem video và các hashtag thường đi cùng.</p></div>`;
  network?.unselectAll();
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}

function searchHashtag() {
  const query = searchInput.value.trim().replace(/^#/, "").toLocaleLowerCase();
  if (!query) return;
  const match =
    currentNodes.find((node) => node.label.toLocaleLowerCase() === query) ||
    currentNodes.find((node) => node.label.toLocaleLowerCase().includes(query));
  if (match && network) {
    network.focus(match.id, {
      scale: 1.45,
      animation: { duration: 420, easingFunction: "easeInOutQuad" },
    });
    network.selectNodes([match.id]);
    loadHashtag(match.id);
  }
}

let playbackTimer = null;

function setPlayback(active) {
  if (playbackTimer) {
    clearInterval(playbackTimer);
    playbackTimer = null;
  }
  playTimeline.setAttribute("aria-pressed", String(active));
  playTimeline.innerHTML = active
    ? '<span aria-hidden="true">■</span> DỪNG'
    : '<span aria-hidden="true">▶</span> PHÁT';
  if (!active) return;
  playbackTimer = window.setInterval(() => {
    const nextIndex = monthSelect.selectedIndex + 1;
    if (nextIndex >= monthSelect.options.length) {
      setPlayback(false);
      return;
    }
    monthSelect.selectedIndex = nextIndex;
    loadSnapshot();
  }, 1400);
}

monthSelect.addEventListener("change", loadSnapshot);
communitySelect.addEventListener("change", loadSnapshot);
playTimeline.addEventListener("click", () => {
  setPlayback(playTimeline.getAttribute("aria-pressed") !== "true");
});
document.querySelector("#reset-view").addEventListener("click", () => {
  setPlayback(false);
  communitySelect.value = "all";
  searchInput.value = "";
  loadSnapshot();
});
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") searchHashtag();
});
loadSnapshot();
