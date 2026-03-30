using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NhaXanh365_BackEnd.Data;
using NhaXanh365_BackEnd.Models;

namespace NhaXanh365_BackEnd.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PromotionsController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public PromotionsController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    /// <summary>Kiểm tra mã giảm giá và trả về số tiền được giảm (dùng ở checkout).</summary>
    [HttpGet("validate")]
    public async Task<IActionResult> Validate([FromQuery] string? code, [FromQuery] decimal amount = 0)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            return Ok(new { valid = false, discountAmount = 0m, message = "Vui lòng nhập mã giảm giá." });
        }

        var c = code.Trim().ToUpperInvariant();
        var promotion = await _dbContext.Promotions.AsNoTracking().SingleOrDefaultAsync(p =>
            p.Code == c && p.IsActive &&
            DateTime.UtcNow >= p.StartDate && DateTime.UtcNow <= p.EndDate &&
            (p.UsageLimit == null || p.UsedCount < p.UsageLimit));

        if (promotion is null)
        {
            return Ok(new { valid = false, discountAmount = 0m, message = "Mã không hợp lệ hoặc đã hết hạn." });
        }

        if (promotion.MinOrderAmount.HasValue && amount < promotion.MinOrderAmount.Value)
        {
            return Ok(new
            {
                valid = false,
                discountAmount = 0m,
                message = $"Đơn tối thiểu {promotion.MinOrderAmount.Value:N0} đ để áp dụng."
            });
        }

        decimal discountAmount;
        if (promotion.DiscountType == "percent")
        {
            var val = Math.Clamp(promotion.DiscountValue, 0, 100);
            discountAmount = Math.Round(amount * val / 100, 2);
        }
        else
        {
            discountAmount = Math.Min(promotion.DiscountValue, amount);
        }

        return Ok(new
        {
            valid = true,
            discountAmount,
            message = discountAmount > 0 ? $"Giảm {discountAmount:N0} đ" : ""
        });
    }

    [Authorize(Roles = "admin")]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var list = await _dbContext.Promotions.AsNoTracking()
            .OrderByDescending(p => p.StartDate)
            .ToListAsync();
        return Ok(list);
    }

    [Authorize(Roles = "admin")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreatePromotionRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Code))
            return BadRequest("Mã không được để trống.");
        if (request.DiscountValue <= 0)
            return BadRequest("Giá trị giảm phải lớn hơn 0.");
        if (request.EndDate < request.StartDate)
            return BadRequest("Ngày kết thúc phải sau ngày bắt đầu.");

        var code = request.Code.Trim().ToUpperInvariant();
        var exists = await _dbContext.Promotions.AnyAsync(p => p.Code == code);
        if (exists)
            return Conflict("Mã này đã tồn tại.");

        var p = new Promotion
        {
            Code = code,
            Description = request.Description?.Trim(),
            DiscountType = request.DiscountType?.Trim().ToLowerInvariant() == "fixed" ? "fixed" : "percent",
            DiscountValue = request.DiscountValue,
            MinOrderAmount = request.MinOrderAmount,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            IsActive = request.IsActive,
            UsageLimit = request.UsageLimit
        };
        _dbContext.Promotions.Add(p);
        await _dbContext.SaveChangesAsync();
        return Ok(p);
    }

    public record CreatePromotionRequest(
        string Code,
        string? Description,
        string DiscountType,
        decimal DiscountValue,
        decimal? MinOrderAmount,
        DateTime StartDate,
        DateTime EndDate,
        bool IsActive,
        int? UsageLimit
    );
}
