using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NhaXanh365_BackEnd.Models;

[Table("OrderItems")]
public class OrderItem
{
    [Key]
    public int OrderItemId { get; set; }

    [Required]
    public int OrderId { get; set; }

    [Required]
    public int ProductId { get; set; }

    [Required]
    [MaxLength(200)]
    public string ProductName { get; set; } = null!;

    [Column(TypeName = "decimal(18,2)")]
    public decimal ProductPrice { get; set; }

    [Required]
    public int Quantity { get; set; }

    [MaxLength(300)]
    public string? ImageUrl { get; set; }

    public Order Order { get; set; } = null!;

    public Product Product { get; set; } = null!;

    [NotMapped]
    public decimal LineTotal => ProductPrice * Quantity;
}

