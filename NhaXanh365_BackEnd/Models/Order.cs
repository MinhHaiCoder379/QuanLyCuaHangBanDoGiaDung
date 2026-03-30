using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NhaXanh365_BackEnd.Models;

[Table("Orders")]
public class Order
{
    [Key]
    public int OrderId { get; set; }

    [Required]
    [MaxLength(50)]
    public string OrderCode { get; set; } = null!;

    [Required]
    public int UserId { get; set; }

    [Required]
    [MaxLength(100)]
    public string FullName { get; set; } = null!;

    [Required]
    [MaxLength(20)]
    public string Phone { get; set; } = null!;

    [Required]
    [MaxLength(255)]
    public string Address { get; set; } = null!;

    [Required]
    [MaxLength(20)]
    public string PaymentMethod { get; set; } = null!;

    [Column(TypeName = "decimal(18,2)")]
    public decimal TotalAmount { get; set; }

    [MaxLength(50)]
    public string? PromotionCode { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal DiscountAmount { get; set; }

    [Required]
    [MaxLength(30)]
    public string Status { get; set; } = "Đang xử lý";

    public string? TransferContent { get; set; }

    /// Trạng thái thanh toán: "Chưa thanh toán" | "Chờ xác nhận" | "Đã thanh toán"
    [MaxLength(30)]
    public string PaymentStatus { get; set; } = "Chưa thanh toán";

    /// URL ảnh minh chứng chuyển khoản do khách upload
    [MaxLength(300)]
    public string? PaymentProofUrl { get; set; }

    /// Ghi chú của admin khi xác nhận / từ chối thanh toán
    public string? PaymentNote { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? ProcessingEndTime { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public User User { get; set; } = null!;

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
}

