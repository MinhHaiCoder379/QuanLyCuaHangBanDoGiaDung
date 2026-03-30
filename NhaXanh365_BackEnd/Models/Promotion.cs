using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NhaXanh365_BackEnd.Models;

[Table("Promotions")]
public class Promotion
{
    [Key]
    public int PromotionId { get; set; }

    [Required]
    [MaxLength(50)]
    public string Code { get; set; } = null!;

    [MaxLength(200)]
    public string? Description { get; set; }

    /// <summary>"percent" hoặc "fixed"</summary>
    [Required]
    [MaxLength(20)]
    public string DiscountType { get; set; } = "percent";

    /// <summary>Giá trị: % (1-100) hoặc số tiền cố định.</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal DiscountValue { get; set; }

    /// <summary>Đơn tối thiểu để áp dụng (null = không giới hạn).</summary>
    [Column(TypeName = "decimal(18,2)")]
    public decimal? MinOrderAmount { get; set; }

    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>Số lần dùng tối đa (null = không giới hạn).</summary>
    public int? UsageLimit { get; set; }

    /// <summary>Số lần đã sử dụng.</summary>
    public int UsedCount { get; set; }
}
