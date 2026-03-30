namespace NhaXanh365_BackEnd.Models;

/// <summary>
/// DTO cho item trong đơn hàng – dùng khi trả về Order qua API, tránh serialization vòng (Order -> Items -> Order).
/// </summary>
public record OrderItemDto(string ProductName, decimal ProductPrice, int Quantity, string? ImageUrl);

/// <summary>
/// DTO trả về đơn hàng (GET /orders/my, GET /admin/orders, GET /admin/users/{id}/detail).
/// </summary>
public record OrderDto(
    int OrderId,
    string OrderCode,
    string FullName,
    string Phone,
    string Address,
    string PaymentMethod,
    decimal TotalAmount,
    string? PromotionCode,
    decimal DiscountAmount,
    string Status,
    string? PaymentStatus,
    string? PaymentProofUrl,
    DateTime CreatedAt,
    DateTime? ProcessingEndTime,
    List<OrderItemDto> Items
);
