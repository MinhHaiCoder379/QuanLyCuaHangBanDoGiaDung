using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NhaXanh365_BackEnd.Data;
using NhaXanh365_BackEnd.Models;
using NhaXanh365_BackEnd.Services;

namespace NhaXanh365_BackEnd.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _dbContext;
    private readonly IOrderEmailService _orderEmailService;

    public AdminController(AppDbContext dbContext, IOrderEmailService orderEmailService)
    {
        _dbContext = dbContext;
        _orderEmailService = orderEmailService;
    }

    // -------- ĐƠN HÀNG --------

    [HttpGet("orders")]
    public async Task<IActionResult> GetAllOrders([FromQuery] string? status)
    {
        var query = _dbContext.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(o => o.Status == status);
        }

        var orders = await query.ToListAsync();
        var dtos = orders.Select(o => new OrderDto(
            o.OrderId,
            o.OrderCode,
            o.FullName,
            o.Phone,
            o.Address,
            o.PaymentMethod,
            o.TotalAmount,
            o.PromotionCode,
            o.DiscountAmount,
            o.Status,
            o.PaymentStatus,
            o.PaymentProofUrl,
            o.CreatedAt,
            o.ProcessingEndTime,
            o.Items.Select(i => new OrderItemDto(i.ProductName, i.ProductPrice, i.Quantity, i.ImageUrl)).ToList()
        )).ToList();
        return Ok(dtos);
    }

    public record UpdateOrderStatusRequest(string NewStatus);

    [HttpPatch("orders/{orderId:int}/status")]
    public async Task<IActionResult> UpdateOrderStatus(int orderId, [FromBody] UpdateOrderStatusRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.NewStatus))
        {
            return BadRequest("Trạng thái mới không được để trống.");
        }

        var order = await _dbContext.Orders.Include(o => o.User).SingleOrDefaultAsync(o => o.OrderId == orderId);
        if (order is null)
        {
            return NotFound();
        }

        var newStatus = request.NewStatus.Trim();
        order.Status = newStatus;
        order.UpdatedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync();

        if (!string.IsNullOrWhiteSpace(order.User?.Email))
        {
            _ = Task.Run(async () =>
            {
                try { await _orderEmailService.SendOrderStatusChangedAsync(order, order.User.Email, newStatus); } catch { /* ignore */ }
            });
        }

        return Ok(new { message = "Cập nhật trạng thái đơn hàng thành công." });
    }

    // -------- NGƯỜI DÙNG --------

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _dbContext.Users
            .AsNoTracking()
            .OrderBy(u => u.CreatedAt)
            .ToListAsync();

        return Ok(users);
    }

    [HttpDelete("users/{userId:int}")]
    public async Task<IActionResult> DeleteUser(int userId)
    {
        var user = await _dbContext.Users.SingleOrDefaultAsync(u => u.UserId == userId);
        if (user is null)
        {
            return NotFound();
        }

        if (string.Equals(user.Role, "admin", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("Không thể xóa tài khoản admin.");
        }

        _dbContext.Users.Remove(user);
        await _dbContext.SaveChangesAsync();

        return NoContent();
    }

    // -------- PHẢN HỒI / LIÊN HỆ --------

    [HttpGet("feedbacks")]
    public async Task<IActionResult> GetFeedbacks()
    {
        var feedbacks = await _dbContext.Feedbacks
            .AsNoTracking()
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync();

        return Ok(feedbacks);
    }

    // -------- XÁC NHẬN THANH TOÁN --------

    public record ConfirmPaymentRequest(bool IsApproved, string? Note);

    [HttpPatch("orders/{orderId:int}/confirm-payment")]
    public async Task<IActionResult> ConfirmPayment(int orderId, [FromBody] ConfirmPaymentRequest request)
    {
        var order = await _dbContext.Orders.Include(o => o.User).SingleOrDefaultAsync(o => o.OrderId == orderId);
        if (order is null) return NotFound();

        order.PaymentStatus = request.IsApproved ? "Đã thanh toán" : "Từ chối";
        order.PaymentNote   = request.Note;
        order.UpdatedAt     = DateTime.UtcNow;

        var statusChanged = false;
        var newStatus = order.Status;
        if (request.IsApproved && order.Status == "Đang xử lý")
        {
            order.Status = "Đã xác nhận";
            newStatus = "Đã xác nhận";
            statusChanged = true;
        }

        await _dbContext.SaveChangesAsync();

        if (statusChanged && !string.IsNullOrWhiteSpace(order.User?.Email))
        {
            _ = Task.Run(async () =>
            {
                try { await _orderEmailService.SendOrderStatusChangedAsync(order, order.User.Email, newStatus); } catch { /* ignore */ }
            });
        }

        return Ok(new { message = request.IsApproved ? "Đã xác nhận thanh toán." : "Đã từ chối thanh toán." });
    }

    // -------- CHI TIẾT USER --------

    [HttpGet("users/{userId:int}/detail")]
    public async Task<IActionResult> GetUserDetail(int userId)
    {
        var user = await _dbContext.Users.AsNoTracking()
            .SingleOrDefaultAsync(u => u.UserId == userId);
        if (user is null) return NotFound();

        var orders = await _dbContext.Orders.AsNoTracking()
            .Where(o => o.UserId == userId)
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        var totalSpent = orders
            .Where(o => o.Status != "Đã hủy")
            .Sum(o => o.TotalAmount);

        var orderDtos = orders.Select(o => new OrderDto(
            o.OrderId,
            o.OrderCode,
            o.FullName,
            o.Phone,
            o.Address,
            o.PaymentMethod,
            o.TotalAmount,
            o.PromotionCode,
            o.DiscountAmount,
            o.Status,
            o.PaymentStatus,
            o.PaymentProofUrl,
            o.CreatedAt,
            o.ProcessingEndTime,
            o.Items.Select(i => new OrderItemDto(i.ProductName, i.ProductPrice, i.Quantity, i.ImageUrl)).ToList()
        )).ToList();

        return Ok(new
        {
            user.UserId,
            user.FullName,
            user.Email,
            user.Role,
            user.CreatedAt,
            totalOrders  = orders.Count,
            totalSpent,
            cancelledOrders = orders.Count(o => o.Status == "Đã hủy"),
            orders = orderDtos
        });
    }

    // -------- CẬP NHẬT FEEDBACK --------

    public record UpdateFeedbackRequest(bool IsResolved, string? AdminNote);

    [HttpPatch("feedbacks/{feedbackId:int}")]
    public async Task<IActionResult> UpdateFeedback(int feedbackId, [FromBody] UpdateFeedbackRequest request)
    {
        var feedback = await _dbContext.Feedbacks.SingleOrDefaultAsync(f => f.FeedbackId == feedbackId);
        if (feedback is null) return NotFound();

        feedback.IsResolved = request.IsResolved;
        feedback.AdminNote  = request.AdminNote;
        await _dbContext.SaveChangesAsync();

        return Ok(new { message = "Cập nhật phản hồi thành công." });
    }

    // -------- THỐNG KÊ DASHBOARD --------

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var now = DateTime.UtcNow;
        var startOfMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var startOfQuarter = startOfMonth;
        var monthInQuarter = (now.Month - 1) / 3;
        if (monthInQuarter == 0) startOfQuarter = new DateTime(now.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        else if (monthInQuarter == 1) startOfQuarter = new DateTime(now.Year, 4, 1, 0, 0, 0, DateTimeKind.Utc);
        else if (monthInQuarter == 2) startOfQuarter = new DateTime(now.Year, 7, 1, 0, 0, 0, DateTimeKind.Utc);
        else startOfQuarter = new DateTime(now.Year, 10, 1, 0, 0, 0, DateTimeKind.Utc);
        var startOfYear = new DateTime(now.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        var ordersValid = _dbContext.Orders.Where(o => o.Status != "Đã hủy");

        // Doanh thu & số đơn: tháng này, quý này, năm nay
        var revenueThisMonth = await ordersValid.Where(o => o.CreatedAt >= startOfMonth).SumAsync(o => (decimal?)o.TotalAmount) ?? 0;
        var ordersThisMonth = await ordersValid.CountAsync(o => o.CreatedAt >= startOfMonth);
        var revenueThisQuarter = await ordersValid.Where(o => o.CreatedAt >= startOfQuarter).SumAsync(o => (decimal?)o.TotalAmount) ?? 0;
        var ordersThisQuarter = await ordersValid.CountAsync(o => o.CreatedAt >= startOfQuarter);
        var revenueThisYear = await ordersValid.Where(o => o.CreatedAt >= startOfYear).SumAsync(o => (decimal?)o.TotalAmount) ?? 0;
        var ordersThisYear = await ordersValid.CountAsync(o => o.CreatedAt >= startOfYear);

        // Tổng quan (all time)
        var totalOrders   = await _dbContext.Orders.CountAsync();
        var totalRevenue  = await ordersValid.SumAsync(o => (decimal?)o.TotalAmount) ?? 0;
        var totalUsers    = await _dbContext.Users.CountAsync(u => u.Role != "admin");
        var totalProducts = await _dbContext.Products.CountAsync(p => p.IsActive);

        // Đơn hàng theo trạng thái
        var ordersByStatus = await _dbContext.Orders
            .GroupBy(o => o.Status)
            .Select(g => new { status = g.Key, count = g.Count() })
            .ToListAsync();

        // Báo cáo theo tháng: 12 tháng gần nhất
        var twelveMonthsAgo = now.AddMonths(-12);
        var revenueByMonth = await _dbContext.Orders
            .Where(o => o.CreatedAt >= twelveMonthsAgo && o.Status != "Đã hủy")
            .GroupBy(o => new { o.CreatedAt.Year, o.CreatedAt.Month })
            .Select(g => new
            {
                year    = g.Key.Year,
                month   = g.Key.Month,
                revenue = g.Sum(o => o.TotalAmount),
                count   = g.Count()
            })
            .OrderBy(x => x.year).ThenBy(x => x.month)
            .ToListAsync();

        // Báo cáo theo quý: 4 quý gần nhất (tính từ 12 tháng trước)
        var quarterData = new List<object>();
        for (var i = 3; i >= 0; i--)
        {
            var d = now.AddMonths(-i * 3);
            var y = d.Year;
            var q = (d.Month - 1) / 3 + 1;
            var qStart = new DateTime(y, (q - 1) * 3 + 1, 1, 0, 0, 0, DateTimeKind.Utc);
            var qEnd = qStart.AddMonths(3);
            var rev = await ordersValid.Where(o => o.CreatedAt >= qStart && o.CreatedAt < qEnd).SumAsync(o => (decimal?)o.TotalAmount) ?? 0;
            var cnt = await ordersValid.CountAsync(o => o.CreatedAt >= qStart && o.CreatedAt < qEnd);
            quarterData.Add(new { year = y, quarter = q, label = $"Q{q}/{y}", revenue = rev, count = cnt });
        }

        // Báo cáo theo năm: 5 năm gần nhất
        var revenueByYear = await _dbContext.Orders
            .Where(o => o.Status != "Đã hủy")
            .GroupBy(o => o.CreatedAt.Year)
            .Select(g => new { year = g.Key, revenue = g.Sum(o => o.TotalAmount), count = g.Count() })
            .OrderByDescending(x => x.year)
            .Take(5)
            .ToListAsync();

        // Top 5 sản phẩm bán chạy
        var topProducts = await _dbContext.OrderItems
            .Where(oi => oi.Order.Status != "Đã hủy")
            .GroupBy(oi => new { oi.ProductId, oi.ProductName })
            .Select(g => new
            {
                productId   = g.Key.ProductId,
                productName = g.Key.ProductName,
                totalSold   = g.Sum(oi => oi.Quantity),
                totalRevenue = g.Sum(oi => oi.ProductPrice * oi.Quantity)
            })
            .OrderByDescending(x => x.totalSold)
            .Take(5)
            .ToListAsync();

        // 10 đơn hàng gần nhất
        var recentOrders = await _dbContext.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .Take(10)
            .Select(o => new
            {
                o.OrderId,
                o.OrderCode,
                o.FullName,
                o.TotalAmount,
                o.Status,
                o.CreatedAt,
                ItemCount = o.Items.Count
            })
            .ToListAsync();

        return Ok(new
        {
            totalOrders,
            totalRevenue,
            totalUsers,
            totalProducts,
            revenueThisMonth,
            ordersThisMonth,
            revenueThisQuarter,
            ordersThisQuarter,
            revenueThisYear,
            ordersThisYear,
            ordersByStatus,
            revenueByMonth,
            revenueByQuarter = quarterData,
            revenueByYear,
            topProducts,
            recentOrders,
            currentYear = now.Year,
            currentMonth = now.Month,
            currentQuarter = (now.Month - 1) / 3 + 1
        });
    }
}

