using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using NhaXanh365_BackEnd.Data;
using NhaXanh365_BackEnd.Models;
using NhaXanh365_BackEnd.Services;

namespace NhaXanh365_BackEnd.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _dbContext;
    private readonly IConfiguration _configuration;
    private readonly IOrderEmailService _orderEmailService;

    public OrdersController(AppDbContext dbContext, IConfiguration configuration, IOrderEmailService orderEmailService)
    {
        _dbContext = dbContext;
        _configuration = configuration;
        _orderEmailService = orderEmailService;
    }

    public record OrderItemRequest(int ProductId, int Quantity);

    public record CreateOrderRequest(
        string FullName,
        string Phone,
        string Address,
        string PaymentMethod,
        List<OrderItemRequest> Items,
        string? PromotionCode
    );

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateOrderRequest request)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
        {
            return Unauthorized();
        }

        if (request.Items is null || request.Items.Count == 0)
        {
            return BadRequest("Đơn hàng phải có ít nhất một sản phẩm.");
        }
        if (string.IsNullOrWhiteSpace(request.FullName) || string.IsNullOrWhiteSpace(request.Phone) || string.IsNullOrWhiteSpace(request.Address))
        {
            return BadRequest("Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ.");
        }
        var paymentMethod = (request.PaymentMethod ?? "").Trim().ToLowerInvariant();
        if (paymentMethod != "cod" && paymentMethod != "bank")
        {
            return BadRequest("Phương thức thanh toán không hợp lệ. Chọn COD hoặc Chuyển khoản.");
        }

        var productIds = request.Items.Select(i => i.ProductId).ToList();

        var products = await _dbContext.Products
            .Where(p => productIds.Contains(p.ProductId) && p.IsActive)
            .ToListAsync();

        if (products.Count != productIds.Count)
        {
            return BadRequest("Một số sản phẩm không tồn tại hoặc đã ngừng kinh doanh.");
        }

        foreach (var itemReq in request.Items)
        {
            if (itemReq.Quantity <= 0)
            {
                return BadRequest("Số lượng sản phẩm phải lớn hơn 0.");
            }
            var product = products.SingleOrDefault(p => p.ProductId == itemReq.ProductId);
            if (product != null && product.Stock < itemReq.Quantity)
            {
                return BadRequest($"Sản phẩm \"{product.Name}\" không đủ tồn kho (còn {product.Stock}).");
            }
        }

        decimal total = 0;
        var orderItems = new List<OrderItem>();

        foreach (var itemReq in request.Items)
        {
            if (itemReq.Quantity <= 0) continue;

            var product = products.Single(p => p.ProductId == itemReq.ProductId);
            var lineTotal = product.Price * itemReq.Quantity;
            total += lineTotal;

            orderItems.Add(new OrderItem
            {
                ProductId = product.ProductId,
                ProductName = product.Name,
                ProductPrice = product.Price,
                Quantity = itemReq.Quantity,
                ImageUrl = product.ImageUrl
            });
        }

        if (orderItems.Count == 0)
        {
            return BadRequest("Số lượng sản phẩm không hợp lệ.");
        }

        decimal discountAmount = 0;
        string? promotionCode = null;
        Promotion? promotion = null;
        if (!string.IsNullOrWhiteSpace(request.PromotionCode))
        {
            var code = request.PromotionCode.Trim().ToUpperInvariant();
            promotion = await _dbContext.Promotions.SingleOrDefaultAsync(p =>
                p.Code == code && p.IsActive &&
                DateTime.UtcNow >= p.StartDate && DateTime.UtcNow <= p.EndDate &&
                (p.UsageLimit == null || p.UsedCount < p.UsageLimit));
            if (promotion is null)
            {
                return BadRequest("Mã giảm giá không hợp lệ hoặc đã hết hạn.");
            }
            if (promotion.MinOrderAmount.HasValue && total < promotion.MinOrderAmount.Value)
            {
                return BadRequest($"Đơn hàng tối thiểu {promotion.MinOrderAmount.Value:N0} đ để áp dụng mã.");
            }
            if (promotion.DiscountType == "percent")
            {
                var val = Math.Clamp(promotion.DiscountValue, 0, 100);
                discountAmount = Math.Round(total * val / 100, 2);
            }
            else
            {
                discountAmount = Math.Min(promotion.DiscountValue, total);
            }
            promotionCode = promotion.Code;
        }

        var finalTotal = total - discountAmount;
        if (finalTotal < 0) finalTotal = 0;

        var now = DateTime.UtcNow;
        var orderCode = $"DH{now:yyyyMMddHHmmssfff}";

        var order = new Order
        {
            OrderCode = orderCode,
            UserId = userId,
            FullName = request.FullName.Trim(),
            Phone = request.Phone.Trim(),
            Address = request.Address.Trim(),
            PaymentMethod = paymentMethod,
            TotalAmount = finalTotal,
            PromotionCode = promotionCode,
            DiscountAmount = discountAmount,
            Status = "Đang xử lý",
            PaymentStatus = "Chưa thanh toán",
            CreatedAt = now,
            ProcessingEndTime = now.AddHours(24),
            Items = orderItems
        };

        _dbContext.Orders.Add(order);

        // Trừ tồn kho
        foreach (var itemReq in request.Items)
        {
            if (itemReq.Quantity <= 0) continue;
            var product = products.SingleOrDefault(p => p.ProductId == itemReq.ProductId);
            if (product != null && product.Stock >= itemReq.Quantity)
            {
                product.Stock -= itemReq.Quantity;
            }
        }

        if (promotion != null)
        {
            promotion.UsedCount++;
        }

        await _dbContext.SaveChangesAsync();

        var user = await _dbContext.Users.AsNoTracking().SingleOrDefaultAsync(u => u.UserId == userId);
        if (!string.IsNullOrWhiteSpace(user?.Email))
        {
            _ = Task.Run(async () =>
            {
                try { await _orderEmailService.SendOrderConfirmationAsync(order, user.Email); } catch { /* ignore */ }
            });
        }

        return Ok(new
        {
            order.OrderId,
            order.OrderCode,
            order.TotalAmount,
            order.Status,
            order.CreatedAt
        });
    }

    /// <summary>
    /// Lấy danh sách đơn hàng của chính tài khoản đang đăng nhập (không bao giờ trả về đơn của user khác).
    /// Trả về DTO để tránh serialization vòng (Order -> User/Items -> Order).
    /// </summary>
    [HttpGet("my")]
    public async Task<IActionResult> GetMyOrders()
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
        {
            return Unauthorized();
        }

        var connStr = _configuration.GetConnectionString("DefaultConnection");

        async Task<List<Order>> LoadMyOrdersAsync()
        {
            return await _dbContext.Orders
                .AsNoTracking()
                .Where(o => o.UserId == userId)
                .Include(o => o.Items)
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();
        }

        try
        {
            var orders = await LoadMyOrdersAsync();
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
        catch (SqlException ex) when (ex.Message.Contains("Invalid column name", StringComparison.OrdinalIgnoreCase))
        {
            // DB thiếu cột → chạy migration và thử lại một lần
            if (SchemaMigration.EnsurePaymentAndFeedbackColumns(connStr ?? ""))
            {
                try
                {
                    var orders = await LoadMyOrdersAsync();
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
                catch (Exception ex2)
                {
                    return StatusCode(500, new { message = "Lỗi cơ sở dữ liệu. Vui lòng khởi động lại Backend.", detail = ex2.Message });
                }
            }
            return StatusCode(500, new { message = "Không thể cập nhật schema. Kiểm tra kết nối DB." });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Lỗi server (500). Vui lòng thử lại sau.", detail = ex.Message });
        }
    }

    /// Khách hàng upload ảnh minh chứng chuyển khoản
    [HttpPost("{orderId:int}/upload-proof")]
    public async Task<IActionResult> UploadPaymentProof(int orderId, IFormFile file)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var order = await _dbContext.Orders.SingleOrDefaultAsync(
            o => o.OrderId == orderId && o.UserId == userId);
        if (order is null) return NotFound("Không tìm thấy đơn hàng.");

        if (order.PaymentMethod != "bank")
            return BadRequest("Chỉ cần upload minh chứng cho đơn thanh toán chuyển khoản.");

        if (file is null || file.Length == 0)
            return BadRequest("Vui lòng chọn ảnh minh chứng.");

        if (file.Length > 10 * 1024 * 1024)
            return BadRequest("Ảnh không được vượt quá 10MB.");

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var folder = Path.Combine(env.WebRootPath ?? "wwwroot", "uploads", "proofs");
        Directory.CreateDirectory(folder);

        var ext      = Path.GetExtension(file.FileName).ToLower();
        var fileName = $"proof_{orderId}_{Guid.NewGuid()}{ext}";
        var filePath = Path.Combine(folder, fileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
            await file.CopyToAsync(stream);

        order.PaymentProofUrl = $"/uploads/proofs/{fileName}";
        order.PaymentStatus   = "Chờ xác nhận";
        order.UpdatedAt       = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync();

        return Ok(new
        {
            message       = "Upload minh chứng thành công. Vui lòng chờ admin xác nhận.",
            paymentProofUrl = order.PaymentProofUrl,
            paymentStatus   = order.PaymentStatus
        });
    }

    [HttpPost("{orderId:int}/cancel")]
    public async Task<IActionResult> Cancel(int orderId)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
        {
            return Unauthorized();
        }

        var order = await _dbContext.Orders.Include(o => o.Items).SingleOrDefaultAsync(o => o.OrderId == orderId && o.UserId == userId);
        if (order is null)
        {
            return NotFound();
        }

        if (order.Status != "Đang xử lý")
        {
            return BadRequest("Chỉ có thể hủy đơn hàng đang xử lý.");
        }

        if (order.ProcessingEndTime.HasValue && DateTime.UtcNow >= order.ProcessingEndTime.Value)
        {
            return BadRequest("Đơn hàng đã hết thời gian hủy.");
        }

        order.Status = "Đã hủy";
        order.UpdatedAt = DateTime.UtcNow;

        // Hoàn lại tồn kho khi hủy đơn
        foreach (var item in order.Items)
        {
            var product = await _dbContext.Products.SingleOrDefaultAsync(p => p.ProductId == item.ProductId);
            if (product != null)
            {
                product.Stock += item.Quantity;
            }
        }

        await _dbContext.SaveChangesAsync();

        return Ok(new { message = "Đã hủy đơn hàng thành công." });
    }
}

