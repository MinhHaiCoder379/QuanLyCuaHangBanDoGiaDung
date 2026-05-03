// admin.js – Trang quản trị kết nối API thật

// ── Kiểm tra quyền admin ─────────────────────────────────────
function checkAdminAuth() {
  if (!Auth.isLoggedIn()) {
    Swal.fire({ icon: "warning", title: "Chưa đăng nhập!", text: "Vui lòng đăng nhập tài khoản admin.", confirmButtonColor: "#667eea" })
      .then(() => window.location.href = "dangnhap.html");
    return false;
  }
  if (!Auth.isAdmin()) {
    Swal.fire({ icon: "error", title: "Không có quyền!", text: "Chỉ quản trị viên mới được truy cập.", confirmButtonColor: "#dc3545" })
      .then(() => window.location.href = "index.html");
    return false;
  }
  const user = Auth.getUser();
  const adminNameEl = document.getElementById("admin-name");
  if (adminNameEl) adminNameEl.textContent = user?.fullName || "Quản trị viên";
  return true;
}

function logout() {
  Swal.fire({
    icon: "question", title: "Đăng xuất?",
    showCancelButton: true, confirmButtonColor: "#667eea", cancelButtonColor: "#95a5a6",
    confirmButtonText: "Đăng xuất", cancelButtonText: "Hủy"
  }).then(r => { if (r.isConfirmed) Auth.logout(); });
}

// ── Tabs ─────────────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll(".nav-item[data-tab]").forEach(item => {
    item.addEventListener("click", e => {
      e.preventDefault();
      const tab = item.getAttribute("data-tab");
      document.querySelectorAll(".nav-item[data-tab]").forEach(n => n.classList.remove("active"));
      document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
      item.classList.add("active");
      document.getElementById(`tab-${tab}`)?.classList.add("active");
      if (tab === "dashboard")  loadDashboard().catch(function (e) { console.error("loadDashboard:", e); });
      if (tab === "products")   loadProducts().catch(function (e) { console.error("loadProducts:", e); });
      if (tab === "orders")     loadOrders().catch(function (e) { console.error("loadOrders:", e); });
      if (tab === "payments")   loadPayments().catch(function (e) { console.error("loadPayments:", e); });
      if (tab === "users")      loadUsers().catch(function (e) { console.error("loadUsers:", e); });
      if (tab === "feedbacks")   loadFeedbacks().catch(function (e) { console.error("loadFeedbacks:", e); });
      if (tab === "promotions") loadPromotions().catch(function (e) { console.error("loadPromotions:", e); });
    });
  });
}

// ══════════════════════════════════════════════════════════════
// DASHBOARD
// ══════════════════════════════════════════════════════════════
var MONTH_NAMES = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];
var lastDashboardData = null;
var dashboardChartMonth = null;
var dashboardChartQuarterYear = null;

async function loadDashboard() {
  var ids = ["dashboard-period-cards", "dashboard-stats", "dashboard-report-month", "dashboard-report-quarter", "dashboard-report-year", "dashboard-orders-by-status", "dashboard-recent-orders", "dashboard-top-products"];
  ids.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = "<div style='padding:16px;text-align:center;color:#7f8c8d'><i class='fa-solid fa-spinner fa-spin'></i> Đang tải...</div>";
  });

  var res = await ApiAdmin.getStats();
  if (!res || !res.ok || !res.data) {
    var first = document.getElementById("dashboard-period-cards");
    if (first) first.innerHTML = "<div class='empty-state' style='color:#dc3545'><i class='fa-solid fa-triangle-exclamation'></i><p>Không tải được thống kê.</p><button class='btn-primary' onclick='loadDashboard()'>Thử lại</button></div>";
    return;
  }

  var d = res.data;
  lastDashboardData = d;

  // Doanh thu theo kỳ: Tháng / Quý / Năm
  var periodEl = document.getElementById("dashboard-period-cards");
  if (periodEl) {
    periodEl.innerHTML = `
      <div class="dashboard-stat-card dashboard-period-card" style="border-left-color:#667eea">
        <h4><i class="fa-solid fa-calendar-day"></i> Tháng này</h4>
        <div class="value">${formatPrice(d.revenueThisMonth != null ? d.revenueThisMonth : 0)}</div>
        <div class="sub">${d.ordersThisMonth != null ? d.ordersThisMonth : 0} đơn hàng</div>
      </div>
      <div class="dashboard-stat-card dashboard-period-card" style="border-left-color:#27ae60">
        <h4><i class="fa-solid fa-calendar-week"></i> Quý này (Q${d.currentQuarter || 1}/${d.currentYear || ""})</h4>
        <div class="value">${formatPrice(d.revenueThisQuarter != null ? d.revenueThisQuarter : 0)}</div>
        <div class="sub">${d.ordersThisQuarter != null ? d.ordersThisQuarter : 0} đơn hàng</div>
      </div>
      <div class="dashboard-stat-card dashboard-period-card" style="border-left-color:#e67e22">
        <h4><i class="fa-solid fa-calendar"></i> Năm ${d.currentYear || ""}</h4>
        <div class="value">${formatPrice(d.revenueThisYear != null ? d.revenueThisYear : 0)}</div>
        <div class="sub">${d.ordersThisYear != null ? d.ordersThisYear : 0} đơn hàng</div>
      </div>`;
  }

  // Tổng quan (all time)
  var statsEl = document.getElementById("dashboard-stats");
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="dashboard-stat-card" style="border-left-color:#667eea"><h4>Tổng đơn hàng</h4><div class="value">${d.totalOrders != null ? d.totalOrders : 0}</div></div>
      <div class="dashboard-stat-card" style="border-left-color:#27ae60"><h4>Tổng doanh thu</h4><div class="value">${formatPrice(d.totalRevenue != null ? d.totalRevenue : 0)}</div></div>
      <div class="dashboard-stat-card" style="border-left-color:#3498db"><h4>Khách hàng</h4><div class="value">${d.totalUsers != null ? d.totalUsers : 0}</div></div>
      <div class="dashboard-stat-card" style="border-left-color:#e67e22"><h4>Sản phẩm</h4><div class="value">${d.totalProducts != null ? d.totalProducts : 0}</div></div>`;
  }

  // Báo cáo theo tháng (12 tháng)
  var byMonth = d.revenueByMonth || [];
  var reportMonthEl = document.getElementById("dashboard-report-month");
  if (reportMonthEl) {
    if (!byMonth.length) {
      reportMonthEl.innerHTML = "<p style='padding:16px;color:#7f8c8d'>Chưa có dữ liệu theo tháng.</p>";
    } else {
      reportMonthEl.innerHTML = "<table class='admin-table'><thead><tr><th>Kỳ</th><th>Doanh thu</th><th>Số đơn</th></tr></thead><tbody>" +
        byMonth.map(function (m) {
          var label = (MONTH_NAMES[m.month - 1] || "T" + m.month) + "/" + m.year;
          return "<tr><td><strong>" + label + "</strong></td><td>" + formatPrice(m.revenue) + "</td><td>" + (m.count || 0) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
  }

  // Báo cáo theo quý
  var byQuarter = d.revenueByQuarter || [];
  var reportQuarterEl = document.getElementById("dashboard-report-quarter");
  if (reportQuarterEl) {
    if (!byQuarter.length) {
      reportQuarterEl.innerHTML = "<p style='padding:16px;color:#7f8c8d'>Chưa có dữ liệu theo quý.</p>";
    } else {
      reportQuarterEl.innerHTML = "<table class='admin-table'><thead><tr><th>Quý</th><th>Doanh thu</th><th>Số đơn</th></tr></thead><tbody>" +
        byQuarter.map(function (q) {
          return "<tr><td><strong>" + (q.label || "Q" + q.quarter + "/" + q.year) + "</strong></td><td>" + formatPrice(q.revenue) + "</td><td>" + (q.count || 0) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
  }

  // Báo cáo theo năm
  var byYear = d.revenueByYear || [];
  var reportYearEl = document.getElementById("dashboard-report-year");
  if (reportYearEl) {
    if (!byYear.length) {
      reportYearEl.innerHTML = "<p style='padding:16px;color:#7f8c8d'>Chưa có dữ liệu theo năm.</p>";
    } else {
      reportYearEl.innerHTML = "<table class='admin-table'><thead><tr><th>Năm</th><th>Doanh thu</th><th>Số đơn</th></tr></thead><tbody>" +
        byYear.map(function (y) {
          return "<tr><td><strong>" + y.year + "</strong></td><td>" + formatPrice(y.revenue) + "</td><td>" + (y.count || 0) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
  }

  // Đơn hàng theo trạng thái
  var byStatus = d.ordersByStatus || [];
  var statusEl = document.getElementById("dashboard-orders-by-status");
  if (statusEl) {
    statusEl.innerHTML = byStatus.length ? byStatus.map(function (s) {
      return "<span class='dashboard-status-chip'><span class='status-label'>" + (s.status || "") + "</span><span class='status-count'>" + (s.count || 0) + " đơn</span></span>";
    }).join("") : "<p style='color:#7f8c8d'>Chưa có đơn hàng.</p>";
  }

  // 10 đơn gần nhất
  var recent = d.recentOrders || [];
  var recentEl = document.getElementById("dashboard-recent-orders");
  if (recentEl) {
    recentEl.innerHTML = recent.length ? recent.map(function (o) {
      return "<div class='order-mini-card' style='padding:12px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center'><div><strong>" + o.orderCode + "</strong><br><span style='font-size:12px;color:#7f8c8d'>" + new Date(o.createdAt).toLocaleString("vi-VN") + " · " + o.status + "</span></div><span style='color:#667eea;font-weight:600'>" + formatPrice(o.totalAmount) + "</span></div>";
    }).join("") : "<p style='padding:20px;color:#7f8c8d'>Chưa có đơn hàng.</p>";
  }

  // Top 5 sản phẩm
  var top = d.topProducts || [];
  var topEl = document.getElementById("dashboard-top-products");
  if (topEl) {
    topEl.innerHTML = top.length ? top.map(function (p, i) {
      return "<div style='padding:10px 0;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center'><span>" + (i + 1) + ". " + p.productName + "</span><span><strong>" + p.totalSold + "</strong> đã bán · " + formatPrice(p.totalRevenue != null ? p.totalRevenue : 0) + "</span></div>";
    }).join("") : "<p style='padding:20px;color:#7f8c8d'>Chưa có dữ liệu.</p>";
  }

  renderDashboardCharts(d);
}

function renderDashboardCharts(d) {
  if (typeof Chart === "undefined") return;
  var byMonth = d.revenueByMonth || [];
  var byQuarter = d.revenueByQuarter || [];
  var byYear = d.revenueByYear || [];

  var ctxMonth = document.getElementById("chart-revenue-month");
  if (ctxMonth) {
    if (dashboardChartMonth) { dashboardChartMonth.destroy(); dashboardChartMonth = null; }
    var labelsMonth = byMonth.map(function (m) { return (MONTH_NAMES[m.month - 1] || "T" + m.month) + "/" + m.year; });
    var dataMonth = byMonth.map(function (m) { return m.revenue || 0; });
    dashboardChartMonth = new Chart(ctxMonth, {
      type: "bar",
      data: {
        labels: labelsMonth.length ? labelsMonth : ["Chưa có dữ liệu"],
        datasets: [{ label: "Doanh thu (VNĐ)", data: dataMonth.length ? dataMonth : [0], backgroundColor: "rgba(102, 126, 234, 0.7)", borderColor: "#667eea", borderWidth: 1 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { callback: function (v) { return (v / 1e6) + " tr"; } } },
          x: { ticks: { maxRotation: 45, minRotation: 45 } }
        }
      }
    });
  }

  var ctxQY = document.getElementById("chart-revenue-quarter-year");
  if (ctxQY) {
    if (dashboardChartQuarterYear) { dashboardChartQuarterYear.destroy(); dashboardChartQuarterYear = null; }
    var labelsQ = byQuarter.map(function (q) { return q.label || "Q" + q.quarter + "/" + q.year; });
    var dataQ = byQuarter.map(function (q) { return q.revenue || 0; });
    var labelsY = byYear.map(function (y) { return "Năm " + y.year; });
    var dataY = byYear.map(function (y) { return y.revenue || 0; });
    var allLabels = labelsQ.concat(labelsY);
    var allDataQ = dataQ.concat(Array(labelsY.length).fill(null));
    var allDataY = Array(labelsQ.length).fill(null).concat(dataY);
    dashboardChartQuarterYear = new Chart(ctxQY, {
      type: "bar",
      data: {
        labels: allLabels.length ? allLabels : ["Chưa có dữ liệu"],
        datasets: [
          { label: "Doanh thu theo quý (VNĐ)", data: allDataQ.length ? allDataQ : [0], backgroundColor: "rgba(39, 174, 96, 0.7)", borderColor: "#27ae60", borderWidth: 1 },
          { label: "Doanh thu theo năm (VNĐ)", data: allDataY.length ? allDataY : [0], backgroundColor: "rgba(230, 126, 34, 0.7)", borderColor: "#e67e22", borderWidth: 1 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        scales: {
          y: { beginAtZero: true, ticks: { callback: function (v) { return v != null ? (v / 1e6) + " tr" : ""; } } },
          x: { ticks: { maxRotation: 45, minRotation: 45 } }
        }
      }
    });
  }
}

function exportDashboardPdf() {
  var d = lastDashboardData;
  if (!d) {
    Swal.fire({ icon: "warning", title: "Chưa có dữ liệu", text: "Vui lòng mở Dashboard và chờ tải xong rồi xuất PDF." });
    return;
  }
  if (typeof html2pdf === "undefined") {
    Swal.fire({ icon: "error", title: "Lỗi", text: "Thư viện xuất PDF chưa tải. Thử tải lại trang." });
    return;
  }

  var byMonth = d.revenueByMonth || [];
  var byQuarter = d.revenueByQuarter || [];
  var byYear = d.revenueByYear || [];

  var tableMonthRows = byMonth.map(function (m) {
    var label = (MONTH_NAMES[m.month - 1] || "T" + m.month) + "/" + m.year;
    return "<tr><td>" + label + "</td><td>" + formatPrice(m.revenue) + "</td><td>" + (m.count || 0) + "</td></tr>";
  }).join("");
  var tableQuarterRows = byQuarter.map(function (q) {
    return "<tr><td>" + (q.label || "Q" + q.quarter + "/" + q.year) + "</td><td>" + formatPrice(q.revenue) + "</td><td>" + (q.count || 0) + "</td></tr>";
  }).join("");
  var tableYearRows = byYear.map(function (yr) {
    return "<tr><td>" + yr.year + "</td><td>" + formatPrice(yr.revenue) + "</td><td>" + (yr.count || 0) + "</td></tr>";
  }).join("");

  var htmlContent =
    "<div class=\"pdf-report\" style=\"font-family:Segoe UI,Arial,sans-serif;padding:24px;color:#2c3e50;max-width:800px\">" +
    "<h1 style=\"font-size:20px;margin-bottom:4px\">Báo cáo thống kê - NhaXanh365</h1>" +
    "<p style=\"font-size:11px;color:#7f8c8d;margin-bottom:20px\">Ngày xuất: " + new Date().toLocaleString("vi-VN") + "</p>" +
    "<h2 style=\"font-size:14px;margin:16px 0 8px\">Doanh thu theo kỳ</h2>" +
    "<ul style=\"font-size:12px;line-height:1.8;margin:0 0 20px;padding-left:20px\">" +
    "<li>Tháng này: " + formatPrice(d.revenueThisMonth != null ? d.revenueThisMonth : 0) + " (" + (d.ordersThisMonth || 0) + " đơn)</li>" +
    "<li>Quý này: " + formatPrice(d.revenueThisQuarter != null ? d.revenueThisQuarter : 0) + " (" + (d.ordersThisQuarter || 0) + " đơn)</li>" +
    "<li>Năm nay: " + formatPrice(d.revenueThisYear != null ? d.revenueThisYear : 0) + " (" + (d.ordersThisYear || 0) + " đơn)</li>" +
    "</ul>" +
    (byMonth.length ? "<h2 style=\"font-size:14px;margin:16px 0 8px\">Báo cáo theo tháng</h2>" +
    "<table style=\"width:100%;border-collapse:collapse;font-size:11px;margin-bottom:20px\"><thead><tr style=\"background:#f0f2f5\"><th style=\"border:1px solid #ddd;padding:8px;text-align:left\">Kỳ</th><th style=\"border:1px solid #ddd;padding:8px;text-align:right\">Doanh thu</th><th style=\"border:1px solid #ddd;padding:8px;text-align:center\">Số đơn</th></tr></thead><tbody>" + tableMonthRows + "</tbody></table>" : "") +
    (byQuarter.length ? "<h2 style=\"font-size:14px;margin:16px 0 8px\">Báo cáo theo quý</h2>" +
    "<table style=\"width:100%;border-collapse:collapse;font-size:11px;margin-bottom:20px\"><thead><tr style=\"background:#f0f2f5\"><th style=\"border:1px solid #ddd;padding:8px;text-align:left\">Quý</th><th style=\"border:1px solid #ddd;padding:8px;text-align:right\">Doanh thu</th><th style=\"border:1px solid #ddd;padding:8px;text-align:center\">Số đơn</th></tr></thead><tbody>" + tableQuarterRows + "</tbody></table>" : "") +
    (byYear.length ? "<h2 style=\"font-size:14px;margin:16px 0 8px\">Báo cáo theo năm</h2>" +
    "<table style=\"width:100%;border-collapse:collapse;font-size:11px\"><thead><tr style=\"background:#f0f2f5\"><th style=\"border:1px solid #ddd;padding:8px;text-align:left\">Năm</th><th style=\"border:1px solid #ddd;padding:8px;text-align:right\">Doanh thu</th><th style=\"border:1px solid #ddd;padding:8px;text-align:center\">Số đơn</th></tr></thead><tbody>" + tableYearRows + "</tbody></table>" : "") +
    "</div>";

  var wrap = document.createElement("div");
  wrap.id = "pdf-export-wrapper";
  wrap.style.cssText = "position:fixed;left:-9999px;top:0;width:210mm;background:#fff;";
  wrap.innerHTML = htmlContent;
  document.body.appendChild(wrap);

  var opt = {
    margin: 10,
    filename: "Bao-cao-dashboard-" + new Date().toISOString().slice(0, 10) + ".pdf",
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, letterRendering: true },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
  };

  html2pdf().set(opt).from(wrap).save().then(function () {
    document.body.removeChild(wrap);
    Swal.fire({ icon: "success", title: "Đã xuất PDF", text: "File đã tải về.", timer: 2000, showConfirmButton: false });
  }).catch(function (err) {
    if (wrap.parentNode) document.body.removeChild(wrap);
    Swal.fire({ icon: "error", title: "Lỗi xuất PDF", text: err && err.message ? err.message : "Vui lòng thử lại." });
  });
}

// ══════════════════════════════════════════════════════════════
// THANH TOÁN CHUYỂN KHOẢN
// ══════════════════════════════════════════════════════════════
async function loadPayments() {
  const listEl = document.getElementById("payments-list");
  if (!listEl) return;
  listEl.innerHTML = "<div style='text-align:center;padding:40px'><i class='fa-solid fa-spinner fa-spin'></i> Đang tải...</div>";

  const res = await ApiAdmin.getOrders("");
  if (!res?.ok) {
    listEl.innerHTML = "<div class='empty-state' style='color:#dc3545'><p>Không tải được đơn hàng.</p><button class='btn-primary' onclick='loadPayments()'>Thử lại</button></div>";
    return;
  }
  const orders = Array.isArray(res.data) ? res.data : [];
  const pending = orders.filter(o => o.paymentMethod === "bank" && (o.paymentStatus === "Chờ xác nhận" || o.paymentStatus === "Cho xac nhan"));

  if (!pending.length) {
    listEl.innerHTML = "<div class='empty-state'><i class='fa-solid fa-check-circle' style='color:#27ae60'></i><p>Không có đơn nào chờ xác nhận thanh toán.</p></div>";
    return;
  }

  listEl.innerHTML = pending.map(o => `
    <div class="order-card" style="margin-bottom:20px">
      <div class="order-header"><div><strong>${o.orderCode}</strong> · ${o.fullName} · ${o.phone}</div><span class="order-status status-processing">Chờ xác nhận</span></div>
      <div class="order-info"><span>Tổng: ${formatPrice(o.totalAmount)}</span> · <span>${o.address}</span></div>
      ${o.paymentProofUrl ? `<p style="margin:8px 0"><strong>Minh chứng:</strong> <a href="${o.paymentProofUrl.startsWith("http") ? o.paymentProofUrl : ((typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "") + (o.paymentProofUrl.startsWith("/") ? o.paymentProofUrl : "/" + o.paymentProofUrl))}" target="_blank" rel="noopener">Xem ảnh</a></p>` : ""}
      <div class="order-actions" style="margin-top:12px">
        <button class="btn-primary" onclick="confirmPayment(${o.orderId}, true)"><i class="fa-solid fa-check"></i> Xác nhận đã thanh toán</button>
        <button class="btn-delete" onclick="confirmPayment(${o.orderId}, false)"><i class="fa-solid fa-times"></i> Từ chối</button>
      </div>
    </div>`).join("");
}

async function confirmPayment(orderId, isApproved) {
  const note = isApproved ? null : (await Swal.fire({ input: "text", title: "Lý do từ chối (tùy chọn)", showCancelButton: true })).value;
  if (!isApproved && note === undefined) return;
  const res = await ApiAdmin.confirmPayment(orderId, isApproved, note || null);
  if (res?.ok) {
    Swal.fire({ icon: "success", title: isApproved ? "Đã xác nhận thanh toán!" : "Đã từ chối.", timer: 1500, showConfirmButton: false }).then(() => loadPayments());
  } else {
    Swal.fire({ icon: "error", title: "Lỗi!", text: res?.data?.message || "Thao tác thất bại." });
  }
}

// ══════════════════════════════════════════════════════════════
// QUẢN LÝ PHẢN HỒI
// ══════════════════════════════════════════════════════════════
async function loadFeedbacks() {
  const listEl = document.getElementById("feedbacks-list");
  if (!listEl) return;
  listEl.innerHTML = "<div style='text-align:center;padding:40px'><i class='fa-solid fa-spinner fa-spin'></i> Đang tải...</div>";

  const res = await ApiAdmin.getFeedbacks();
  if (!res?.ok) {
    listEl.innerHTML = "<div class='empty-state' style='color:#dc3545'><p>Không tải được phản hồi.</p><button class='btn-primary' onclick='loadFeedbacks()'>Thử lại</button></div>";
    return;
  }
  const feedbacks = Array.isArray(res.data) ? res.data : [];
  if (!feedbacks.length) {
    listEl.innerHTML = "<div class='empty-state'><i class='fa-solid fa-inbox'></i><p>Chưa có phản hồi nào.</p></div>";
    return;
  }

  listEl.innerHTML = "<table class='admin-table'><thead><tr><th>ID</th><th>Người gửi</th><th>Email</th><th>Nội dung</th><th>Ngày gửi</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>" +
    feedbacks.map(f => `
      <tr>
        <td>${f.feedbackId}</td>
        <td>${f.name || "-"}</td>
        <td>${f.email || "-"}</td>
        <td style="max-width:200px">${(f.message || "").substring(0, 80)}${(f.message && f.message.length > 80) ? "..." : ""}</td>
        <td>${f.createdAt ? new Date(f.createdAt).toLocaleString("vi-VN") : "-"}</td>
        <td><span class="order-status ${f.isResolved ? 'status-delivered' : 'status-processing'}">${f.isResolved ? "Đã xử lý" : "Chờ xử lý"}</span></td>
        <td>
          <button class="btn-edit" onclick="toggleFeedbackResolved(${f.feedbackId}, ${!f.isResolved})">${f.isResolved ? "Đánh dấu chưa xử lý" : "Đánh dấu đã xử lý"}</button>
          ${f.adminNote ? `<br><small style="color:#7f8c8d">Ghi chú: ${f.adminNote}</small>` : ""}
        </td>
      </tr>`).join("") + "</tbody></table>";
}

async function toggleFeedbackResolved(feedbackId, isResolved) {
  const adminNote = isResolved ? (await Swal.fire({ input: "textarea", title: "Ghi chú xử lý (tùy chọn)", showCancelButton: true })).value : null;
  if (isResolved && adminNote === undefined) return;
  const res = await ApiAdmin.updateFeedback(feedbackId, isResolved, adminNote || null);
  if (res?.ok) {
    Swal.fire({ icon: "success", title: "Đã cập nhật!", timer: 1200, showConfirmButton: false }).then(() => loadFeedbacks());
  } else {
    Swal.fire({ icon: "error", title: "Lỗi!", text: res?.data?.message || "Cập nhật thất bại." });
  }
}

// ══════════════════════════════════════════════════════════════
// QUẢN LÝ MÃ GIẢM GIÁ
// ══════════════════════════════════════════════════════════════
async function loadPromotions() {
  const listEl = document.getElementById("promotions-list");
  if (!listEl) return;
  listEl.innerHTML = "<div style='text-align:center;padding:40px'><i class='fa-solid fa-spinner fa-spin'></i> Đang tải...</div>";

  const res = await ApiPromotions.getAll();
  if (!res?.ok) {
    listEl.innerHTML = "<div class='empty-state' style='color:#dc3545'><p>Không tải được mã giảm giá.</p><button class='btn-primary' onclick='loadPromotions()'>Thử lại</button></div>";
    return;
  }
  const list = Array.isArray(res.data) ? res.data : [];
  if (!list.length) {
    listEl.innerHTML = "<div class='empty-state'><i class='fa-solid fa-tag'></i><p>Chưa có mã giảm giá nào.</p></div>";
    return;
  }

  listEl.innerHTML = "<table class='admin-table'><thead><tr><th>Mã</th><th>Mô tả</th><th>Loại</th><th>Giá trị</th><th>Đơn tối thiểu</th><th>Hiệu lực</th><th>Đã dùng</th><th>Trạng thái</th></tr></thead><tbody>" +
    list.map(p => {
      const start = p.startDate ? new Date(p.startDate).toLocaleDateString("vi-VN") : "-";
      const end = p.endDate ? new Date(p.endDate).toLocaleDateString("vi-VN") : "-";
      const used = p.usedCount != null ? p.usedCount : 0;
      const limit = p.usageLimit != null ? p.usageLimit : "∞";
      return `<tr>
        <td><strong>${p.code}</strong></td>
        <td>${p.description || "-"}</td>
        <td>${p.discountType === "percent" ? "Theo %" : "Số tiền"}</td>
        <td>${p.discountType === "percent" ? p.discountValue + "%" : formatPrice(p.discountValue)}</td>
        <td>${p.minOrderAmount != null ? formatPrice(p.minOrderAmount) : "-"}</td>
        <td>${start} → ${end}</td>
        <td>${used} / ${limit}</td>
        <td><span class="order-status ${p.isActive ? 'status-confirmed' : 'status-cancelled'}">${p.isActive ? "Đang dùng" : "Tắt"}</span></td>
      </tr>`;
    }).join("") + "</tbody></table>";
}

function showAddPromoForm() {
  const card = document.getElementById("promo-form-card");
  if (!card) return;
  card.style.display = "block";
  document.getElementById("addPromoForm")?.reset();
  var now = new Date();
  document.getElementById("promo-start").value = now.toISOString().slice(0, 16);
  document.getElementById("promo-end").value = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function initPromoForm() {
  document.getElementById("addPromoForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    var code = document.getElementById("promo-code").value.trim().toUpperCase();
    var description = document.getElementById("promo-description").value.trim() || null;
    var discountType = document.getElementById("promo-type").value;
    var discountValue = parseFloat(document.getElementById("promo-value").value);
    var minOrderAmount = document.getElementById("promo-min").value.trim();
    minOrderAmount = minOrderAmount ? parseFloat(minOrderAmount) : null;
    var startDate = new Date(document.getElementById("promo-start").value).toISOString();
    var endDate = new Date(document.getElementById("promo-end").value).toISOString();
    var usageLimit = document.getElementById("promo-limit").value.trim();
    usageLimit = usageLimit ? parseInt(usageLimit, 10) : null;

    if (!code || !discountValue || discountValue <= 0) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Mã và giá trị giảm bắt buộc." });
      return;
    }
    var res = await ApiPromotions.create({ code, description, discountType, discountValue, minOrderAmount, startDate, endDate, isActive: true, usageLimit });
    if (res?.ok) {
      Swal.fire({ icon: "success", title: "Đã thêm mã giảm giá!", timer: 1500, showConfirmButton: false }).then(() => { document.getElementById("promo-form-card").style.display = "none"; loadPromotions(); });
    } else {
      Swal.fire({ icon: "error", title: "Lỗi!", text: (res?.data?.message || res?.data) || "Thêm thất bại." });
    }
  });
}

// ══════════════════════════════════════════════════════════════
// QUẢN LÝ SẢN PHẨM
// ══════════════════════════════════════════════════════════════
let _categories = [];

async function loadProducts() {
  const tbody = document.getElementById("products-table-body");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</td></tr>`;

  // Tải categories (để dùng trong form)
  const catRes = await ApiCategories.getAll();
  _categories = catRes?.ok ? (catRes.data || []) : [];

  const res = await ApiProducts.getAll();
  const products = res?.ok ? (res.data || []) : [];

  if (!products.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:40px"><div class="empty-state"><i class="fa-solid fa-box-open"></i><p>Chưa có sản phẩm nào.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => {
    const catName = _categories.find(c => c.categoryId === p.categoryId)?.name || "N/A";
    return `
      <tr>
        <td>${p.productId}</td>
        <td><img src="${getImageUrl(p.imageUrl)}" alt="${p.name}"
                 onerror="this.src='assets/images/icon nha xanh.png'"
                 style="width:60px;height:60px;object-fit:cover;border-radius:6px"></td>
        <td><strong>${p.name}</strong></td>
        <td>${catName}</td>
        <td>${formatPrice(p.price)}</td>
        <td>${p.description ? (p.description.length > 50 ? p.description.substring(0, 50) + "..." : p.description) : "N/A"}</td>
        <td>
          <button class="btn-edit" onclick="editProduct(${p.productId})"><i class="fa-solid fa-edit"></i> Sửa</button>
          <button class="btn-delete" onclick="deleteProduct(${p.productId})"><i class="fa-solid fa-trash"></i> Xóa</button>
        </td>
      </tr>`;
  }).join("");

  // Search trong bảng
  const searchInput = document.getElementById("product-search");
  searchInput?.addEventListener("input", e => {
    const term = e.target.value.toLowerCase();
    tbody.querySelectorAll("tr").forEach(row => {
      row.style.display = row.textContent.toLowerCase().includes(term) ? "" : "none";
    });
  });

  // Populate select category trong form
  populateCategorySelect();
}

function populateCategorySelect() {
  const select = document.getElementById("product-category");
  if (!select || !_categories.length) return;
  select.innerHTML = _categories.map(c =>
    `<option value="${c.categoryId}">${c.name}</option>`
  ).join("");
}

function showAddProductForm() {
  const formCard = document.getElementById("product-form-card");
  if (!formCard) return;
  formCard.style.display = "block";
  cancelEdit();
  formCard.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function editProduct(id) {
  const res = await ApiProducts.getById(id);
  if (!res?.ok) { Swal.fire({ icon: "error", title: "Lỗi!", text: "Không tìm thấy sản phẩm!" }); return; }
  const p = res.data;

  document.getElementById("product-id").value          = p.productId;
  document.getElementById("product-name").value         = p.name;
  document.getElementById("product-price").value        = p.price;
  document.getElementById("product-image").value        = p.imageUrl || "";
  document.getElementById("product-category").value     = p.categoryId;
  document.getElementById("product-description").value  = p.description || "";

  document.getElementById("form-title").textContent   = "Sửa sản phẩm";
  document.getElementById("submit-btn").textContent   = "Cập nhật sản phẩm";
  document.getElementById("cancel-btn").style.display = "inline-block";

  const formCard = document.getElementById("product-form-card");
  formCard.style.display = "block";
  formCard.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelEdit() {
  document.getElementById("addProductForm")?.reset();
  document.getElementById("product-id").value          = "";
  document.getElementById("form-title").textContent   = "Thêm sản phẩm mới";
  document.getElementById("submit-btn").textContent   = "Thêm sản phẩm";
  document.getElementById("cancel-btn").style.display = "none";
  removeImage();
  populateCategorySelect();
}

async function deleteProduct(id) {
  const confirm = await Swal.fire({
    icon: "warning", title: "Xác nhận xóa?", text: "Sản phẩm sẽ bị ẩn khỏi cửa hàng.",
    showCancelButton: true, confirmButtonColor: "#e74c3c", cancelButtonColor: "#95a5a6",
    confirmButtonText: "Xóa", cancelButtonText: "Hủy"
  });
  if (!confirm.isConfirmed) return;

  const res = await ApiProducts.remove(id);
  if (res?.ok) {
    Swal.fire({ icon: "success", title: "Xóa thành công!", timer: 1500, showConfirmButton: false })
      .then(() => loadProducts());
  } else {
    Swal.fire({ icon: "error", title: "Lỗi!", text: "Không thể xóa sản phẩm." });
  }
}

function initProductForm() {
  document.getElementById("addProductForm")?.addEventListener("submit", async e => {
    e.preventDefault();

    const productId   = document.getElementById("product-id").value;
    const name        = document.getElementById("product-name").value.trim();
    const price       = parseFloat(document.getElementById("product-price").value);
    const image       = uploadedImageBase64 || document.getElementById("product-image").value.trim();
    const categoryId  = parseInt(document.getElementById("product-category").value);
    const description = document.getElementById("product-description").value.trim();

    if (!name || !price || !categoryId) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng điền đầy đủ thông tin!", confirmButtonColor: "#dc3545" });
      return;
    }

    const payload = { categoryId, name, description, price, imageUrl: image, isActive: true, stock: 0 };

    let res;
    if (productId) {
      res = await ApiProducts.update(parseInt(productId), payload);
    } else {
      res = await ApiProducts.create(payload);
    }

    if (res?.ok || res?.status === 204) {
      Swal.fire({ icon: "success", title: productId ? "Cập nhật thành công!" : "Thêm thành công!", timer: 1500, showConfirmButton: false })
        .then(() => { cancelEdit(); document.getElementById("product-form-card").style.display = "none"; loadProducts(); });
    } else {
      Swal.fire({ icon: "error", title: "Lỗi!", text: res?.data?.toString?.() || "Thao tác thất bại." });
    }
  });
}

// ── Image upload ──────────────────────────────────────────────
let uploadedImageBase64 = null;

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng chọn file ảnh!" }); return; }
  if (file.size > 5 * 1024 * 1024)    { Swal.fire({ icon: "error", title: "Lỗi!", text: "Kích thước ảnh tối đa 5MB!" }); return; }

  const reader = new FileReader();
  reader.onload = ev => {
    uploadedImageBase64 = ev.target.result;
    document.getElementById("preview-img").src = uploadedImageBase64;
    document.getElementById("image-preview").style.display  = "block";
    document.getElementById("image-upload-box").style.display = "none";
  };
  reader.readAsDataURL(file);
}

function removeImage() {
  uploadedImageBase64 = null;
  const preview   = document.getElementById("image-preview");
  const uploadBox = document.getElementById("image-upload-box");
  const fileInput = document.getElementById("product-image-file");
  if (preview)   preview.style.display   = "none";
  if (uploadBox) uploadBox.style.display = "block";
  if (fileInput) fileInput.value         = "";
  const imageInput = document.getElementById("product-image");
  if (imageInput) imageInput.value = "";
}

// ══════════════════════════════════════════════════════════════
// QUẢN LÝ ĐƠN HÀNG
// ══════════════════════════════════════════════════════════════
async function loadOrders() {
  const listEl = document.getElementById("orders-list");
  if (!listEl) return;

  const filterEl  = document.getElementById("order-status-filter");
  const status    = filterEl?.value === "all" ? "" : (filterEl?.value || "");
  listEl.innerHTML = `<div style="text-align:center;padding:40px"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</div>`;

  const res = await ApiAdmin.getOrders(status);
  if (!res) {
    listEl.innerHTML = `<div class="empty-state" style="color:#dc3545"><i class="fa-solid fa-triangle-exclamation"></i><p>Không kết nối được server. Vui lòng chạy Backend.</p><button class="btn-primary" onclick="loadOrders()">Thử lại</button></div>`;
    return;
  }
  if (!res.ok) {
    const msg = (res.data && (res.data.message || (typeof res.data === "string" ? res.data : ""))) || ("Lỗi tải đơn hàng (HTTP " + res.status + "). Hãy restart Backend và thử lại.");
    listEl.innerHTML = `<div class="empty-state" style="color:#721c24"><i class="fa-solid fa-triangle-exclamation"></i><p>${msg}</p><button class="btn-primary" onclick="loadOrders()">Thử lại</button></div>`;
    return;
  }

  const orders = Array.isArray(res.data) ? res.data : [];
  if (!orders.length) {
    listEl.innerHTML = `<div class="empty-state"><i class="fa-solid fa-shopping-cart"></i><p>Chưa có đơn hàng nào!</p></div>`;
    return;
  }

  listEl.innerHTML = orders.map(o => {
    const statusClass = {
      "Đang xử lý":"status-processing","Đã xác nhận":"status-confirmed",
      "Đang giao hàng":"status-shipping","Đã giao hàng":"status-delivered","Đã hủy":"status-cancelled"
    }[o.status] || "status-processing";

    return `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div class="order-id">Mã đơn: ${o.orderCode}</div>
            <div style="font-size:12px;color:#8899a6;margin-top:5px">${new Date(o.createdAt).toLocaleString("vi-VN")}</div>
          </div>
          <span class="order-status ${statusClass}">${o.status}</span>
        </div>
        <div class="order-info">
          <div class="order-info-item"><span class="order-info-label">Khách hàng</span><span class="order-info-value">${o.fullName}</span></div>
          <div class="order-info-item"><span class="order-info-label">Điện thoại</span><span class="order-info-value">${o.phone}</span></div>
          <div class="order-info-item"><span class="order-info-label">Tổng tiền</span><span class="order-info-value" style="color:#667eea">${formatPrice(o.totalAmount)}</span></div>
          <div class="order-info-item"><span class="order-info-label">Thanh toán</span><span class="order-info-value">${o.paymentMethod === "cod" ? "COD" : "Chuyển khoản"}</span></div>
        </div>
        <div class="order-items">
          <strong>Sản phẩm:</strong>
          ${(o.items||[]).map(item=>`
            <div class="order-item-row">
              <img src="${getImageUrl(item.imageUrl)}" onerror="this.src='assets/images/icon nha xanh.png'">
              <div class="order-item-info"><div class="order-item-name">${item.productName}</div>
              <div class="order-item-details">${formatPrice(item.productPrice)} × ${item.quantity}</div></div>
              <div class="order-item-price">${formatPrice(item.productPrice*item.quantity)}</div>
            </div>`).join("")}
        </div>
        <div class="order-info-item" style="margin-top:15px">
          <span class="order-info-label">Địa chỉ giao hàng</span>
          <span class="order-info-value">${o.address}</span>
        </div>
        <div class="order-actions">
          ${o.status !== "Đã giao hàng" && o.status !== "Đã hủy" ? `
            <button class="btn-primary" onclick="updateStatus(${o.orderId},'Đã xác nhận')"><i class="fa-solid fa-check"></i> Xác nhận</button>
            <button class="btn-primary" style="background:#3498db" onclick="updateStatus(${o.orderId},'Đang giao hàng')"><i class="fa-solid fa-truck"></i> Đang giao</button>
            <button class="btn-primary" style="background:#27ae60" onclick="updateStatus(${o.orderId},'Đã giao hàng')"><i class="fa-solid fa-check-circle"></i> Hoàn thành</button>
          ` : ""}
          ${o.status !== "Đã hủy" && o.status !== "Đã giao hàng" ? `
            <button class="btn-delete" onclick="updateStatus(${o.orderId},'Đã hủy')"><i class="fa-solid fa-times"></i> Hủy đơn</button>
          ` : ""}
        </div>
      </div>`;
  }).join("");

  // Filter
  filterEl?.removeEventListener("change", _filterChange);
  filterEl?.addEventListener("change", _filterChange);
}

function _filterChange() {
  loadOrders().catch(function (err) {
    console.error("loadOrders error:", err);
    var listEl = document.getElementById("orders-list");
    if (listEl) listEl.innerHTML = `<div class="empty-state" style="color:#dc3545"><i class="fa-solid fa-triangle-exclamation"></i><p>Đã xảy ra lỗi. <button class="btn-primary" onclick="loadOrders()">Thử lại</button></p></div>`;
  });
}

async function updateStatus(orderId, newStatus) {
  const confirm = await Swal.fire({
    icon: "question", title: "Xác nhận?", text: `Cập nhật trạng thái: "${newStatus}"?`,
    showCancelButton: true, confirmButtonColor: "#667eea", cancelButtonColor: "#95a5a6",
    confirmButtonText: "Xác nhận", cancelButtonText: "Hủy"
  });
  if (!confirm.isConfirmed) return;

  const res = await ApiAdmin.updateOrderStatus(orderId, newStatus);
  if (res?.ok) {
    Swal.fire({ icon: "success", title: "Cập nhật thành công!", timer: 1200, showConfirmButton: false })
      .then(() => loadOrders());
  } else {
    Swal.fire({ icon: "error", title: "Lỗi!", text: "Cập nhật thất bại." });
  }
}

// ══════════════════════════════════════════════════════════════
// QUẢN LÝ TÀI KHOẢN
// ══════════════════════════════════════════════════════════════
async function loadUsers() {
  const tbody = document.getElementById("users-table-body");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:30px"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</td></tr>`;

  const res = await ApiAdmin.getUsers();
  if (!res) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;color:#dc3545"><div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>Không kết nối được server.</p><button class="btn-primary" onclick="loadUsers()">Thử lại</button></div></td></tr>`;
    return;
  }
  if (!res.ok) {
    var errMsg = (res.data && (res.data.message || (typeof res.data === "string" ? res.data : ""))) || ("Lỗi " + res.status);
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;color:#721c24"><div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>${errMsg}</p><button class="btn-primary" onclick="loadUsers()">Thử lại</button></div></td></tr>`;
    return;
  }
  const users = Array.isArray(res.data) ? res.data : [];
  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px"><div class="empty-state"><i class="fa-solid fa-users"></i><p>Chưa có tài khoản.</p></div></td></tr>`;
    return;
  }

  const currentUser = Auth.getUser();
  tbody.innerHTML = users.map((u, i) => {
    const isAdmin      = u.role === "admin";
    const isCurrent    = u.userId === currentUser?.userId;
    const deleteBtn   = !isAdmin && !isCurrent
      ? `<button class="btn-delete" onclick="deleteUser(${u.userId})"><i class="fa-solid fa-trash"></i> Xóa</button>`
      : `<span style="color:#8899a6;font-size:12px">Không thể xóa</span>`;
    return `
      <tr>
        <td>${u.userId}</td>
        <td><strong>${u.fullName}</strong>${isCurrent ? ' <span class="badge-you">Bạn</span>' : ''}</td>
        <td>${u.email}</td>
        <td><span class="order-status ${isAdmin ? "status-confirmed" : "status-processing"}">${isAdmin ? "Admin" : "Khách hàng"}</span></td>
        <td>${new Date(u.createdAt).toLocaleDateString("vi-VN")}</td>
        <td>
          <button class="btn-edit" onclick="showUserDetail(${u.userId})" style="margin-right:6px"><i class="fa-solid fa-eye"></i> Chi tiết</button>
          ${deleteBtn}
        </td>
      </tr>`;
  }).join("");

  const searchInput = document.getElementById("user-search");
  searchInput?.addEventListener("input", e => {
    const term = e.target.value.toLowerCase();
    tbody.querySelectorAll("tr").forEach(row => {
      row.style.display = row.textContent.toLowerCase().includes(term) ? "" : "none";
    });
  });
}

function closeUserDetailModal() {
  const modal = document.getElementById("user-detail-modal");
  if (modal) modal.style.display = "none";
}

async function showUserDetail(userId) {
  const modal = document.getElementById("user-detail-modal");
  const bodyEl = document.getElementById("user-detail-body");
  if (!modal || !bodyEl) return;
  modal.style.display = "flex";
  bodyEl.innerHTML = `<div class="loading-detail"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải chi tiết...</div>`;

  const res = await ApiAdmin.getUserDetail(userId);
  if (!res || !res.ok) {
    const msg = (res && res.data && (res.data.message || (typeof res.data === "string" ? res.data : ""))) || "Không tải được chi tiết tài khoản.";
    bodyEl.innerHTML = `<div class="error-detail"><i class="fa-solid fa-triangle-exclamation"></i><p>${msg}</p><p style="font-size:12px;margin-top:8px">Mã lỗi: ${res ? res.status : "mạng"}</p></div>`;
    return;
  }

  const d = res.data;
  const orders = d.orders || [];
  const ordersHtml = orders.length
    ? orders.map(o => `
        <div class="order-mini-card">
          <div class="order-mini-code">${o.orderCode}</div>
          <div class="order-mini-meta">${new Date(o.createdAt).toLocaleString("vi-VN")} · ${o.status} · ${formatPrice(o.totalAmount)}</div>
        </div>`).join("")
    : `<p class="empty-orders-note">Chưa có đơn hàng nào.</p>`;

  bodyEl.innerHTML = `
    <div class="detail-row"><strong>ID</strong><span>${d.userId}</span></div>
    <div class="detail-row"><strong>Họ tên</strong><span>${d.fullName || "-"}</span></div>
    <div class="detail-row"><strong>Email</strong><span>${d.email || "-"}</span></div>
    <div class="detail-row"><strong>Vai trò</strong><span>${d.role === "admin" ? "Admin" : "Khách hàng"}</span></div>
    <div class="detail-row"><strong>Ngày đăng ký</strong><span>${d.createdAt ? new Date(d.createdAt).toLocaleString("vi-VN") : "-"}</span></div>
    <div class="detail-row"><strong>Tổng đơn hàng</strong><span>${d.totalOrders != null ? d.totalOrders : 0}</span></div>
    <div class="detail-row"><strong>Tổng đã chi</strong><span>${d.totalSpent != null ? formatPrice(d.totalSpent) : "0 đ"}</span></div>
    <div class="detail-row"><strong>Đơn đã hủy</strong><span>${d.cancelledOrders != null ? d.cancelledOrders : 0}</span></div>
    <div class="user-orders-list">
      <h4><i class="fa-solid fa-shopping-cart"></i> Lịch sử đơn hàng</h4>
      ${ordersHtml}
    </div>`;
}

async function deleteUser(userId) {
  const confirm = await Swal.fire({
    icon: "warning", title: "Xác nhận xóa?", text: "Tài khoản sẽ bị xóa vĩnh viễn.",
    showCancelButton: true, confirmButtonColor: "#e74c3c", cancelButtonColor: "#95a5a6",
    confirmButtonText: "Xóa", cancelButtonText: "Hủy"
  });
  if (!confirm.isConfirmed) return;

  const res = await ApiAdmin.deleteUser(userId);
  if (res?.ok || res?.status === 204) {
    Swal.fire({ icon: "success", title: "Đã xóa tài khoản!", timer: 1200, showConfirmButton: false })
      .then(() => loadUsers());
  } else {
    Swal.fire({ icon: "error", title: "Lỗi!", text: res?.data?.toString?.() || "Không thể xóa tài khoản." });
  }
}

// ── Khởi tạo ─────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", function () {
  if (!checkAdminAuth()) return;
  initTabs();
  initProductForm();
  initPromoForm();
  loadDashboard().catch(function (err) {
    console.error("loadDashboard error:", err);
    var el = document.getElementById("dashboard-stats");
    if (el) el.innerHTML = "<div class='empty-state' style='color:#dc3545'><i class='fa-solid fa-triangle-exclamation'></i><p>Lỗi tải Dashboard. <button class='btn-primary' onclick='loadDashboard()'>Thử lại</button></p></div>";
  });
});
