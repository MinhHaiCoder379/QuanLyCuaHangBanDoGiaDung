using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NhaXanh365_BackEnd.Models;

[Table("Users")]
public class User
{
    [Key]
    public int UserId { get; set; }

    [Required]
    [MaxLength(100)]
    public string FullName { get; set; } = null!;

    [Required]
    [MaxLength(150)]
    public string Email { get; set; } = null!;

    /// <summary>Số điện thoại đăng ký (dùng cho quên mật khẩu qua SMS).</summary>
    [MaxLength(20)]
    public string? Phone { get; set; }

    [Required]
    public string PasswordHash { get; set; } = null!;

    /// <summary>Mật khẩu tạm một lần (quên mật khẩu). Null khi không dùng.</summary>
    public string? TempPasswordHash { get; set; }

    /// <summary>Thời điểm hết hạn mật khẩu tạm.</summary>
    public DateTime? TempPasswordExpiresAt { get; set; }

    /// <summary>True khi user vừa đăng nhập bằng mật khẩu tạm, bắt buộc đổi mật khẩu.</summary>
    public bool RequiresPasswordChange { get; set; }

    [Required]
    [MaxLength(20)]
    public string Role { get; set; } = "user";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Order> Orders { get; set; } = new List<Order>();

    public ICollection<Feedback> Feedbacks { get; set; } = new List<Feedback>();
}

