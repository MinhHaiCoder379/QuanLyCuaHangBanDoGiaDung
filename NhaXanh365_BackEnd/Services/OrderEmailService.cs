using System.Net;
using System.Net.Mail;
using NhaXanh365_BackEnd.Models;

namespace NhaXanh365_BackEnd.Services;

public interface IOrderEmailService
{
    Task<bool> SendOrderConfirmationAsync(Order order, string toEmail);
    Task<bool> SendOrderStatusChangedAsync(Order order, string toEmail, string newStatus);
}

public class OrderEmailService : IOrderEmailService
{
    private readonly IConfiguration _configuration;

    public OrderEmailService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task<bool> SendOrderConfirmationAsync(Order order, string toEmail)
    {
        if (string.IsNullOrWhiteSpace(toEmail)) return false;
        var senderAddress = _configuration["Email:SenderAddress"];
        var senderName = _configuration["Email:SenderName"];
        var smtpHost = _configuration["Email:SmtpHost"];
        var password = _configuration["Email:Password"];
        if (string.IsNullOrWhiteSpace(smtpHost) || string.IsNullOrWhiteSpace(password))
        {
            Console.WriteLine($"[Email] Không gửi xác nhận đơn (chưa cấu hình SMTP). Đơn: {order.OrderCode}");
            return false;
        }

        var itemsRows = order.Items?.Select(i =>
            $"<tr><td>{Escape(i.ProductName)}</td><td>{i.Quantity}</td><td>{i.ProductPrice:N0} đ</td><td>{(i.ProductPrice * i.Quantity):N0} đ</td></tr>") ?? Array.Empty<string>();
        var itemsTable = string.Join("", itemsRows);
        var paymentText = order.PaymentMethod == "cod" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản ngân hàng";
        var body = $@"
<p>Xin chào <strong>{Escape(order.FullName)}</strong>,</p>
<p>Chúng tôi đã nhận đơn hàng của bạn.</p>
<table border=""1"" cellpadding=""8"" cellspacing=""0"" style=""border-collapse:collapse;width:100%;max-width:500px"">
<thead><tr style=""background:#f0f0f0""><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
<tbody>{itemsTable}</tbody>
</table>
<p><strong>Mã đơn:</strong> {order.OrderCode}<br>
<strong>Tổng tiền:</strong> {order.TotalAmount:N0} đ<br>
<strong>Thanh toán:</strong> {paymentText}<br>
<strong>Địa chỉ:</strong> {Escape(order.Address)}</p>
<p>Cảm ơn bạn đã mua sắm tại NhaXanh365!</p>";
        return await SendAsync(senderAddress, senderName, smtpHost, password, toEmail,
            "Xác nhận đơn hàng - NhaXanh365", body);
    }

    public async Task<bool> SendOrderStatusChangedAsync(Order order, string toEmail, string newStatus)
    {
        if (string.IsNullOrWhiteSpace(toEmail)) return false;
        var senderAddress = _configuration["Email:SenderAddress"];
        var senderName = _configuration["Email:SenderName"];
        var smtpHost = _configuration["Email:SmtpHost"];
        var password = _configuration["Email:Password"];
        if (string.IsNullOrWhiteSpace(smtpHost) || string.IsNullOrWhiteSpace(password))
        {
            Console.WriteLine($"[Email] Không gửi thông báo trạng thái (chưa cấu hình SMTP). Đơn: {order.OrderCode}");
            return false;
        }

        var body = $@"
<p>Xin chào <strong>{Escape(order.FullName)}</strong>,</p>
<p>Đơn hàng <strong>{order.OrderCode}</strong> của bạn đã được cập nhật trạng thái:</p>
<p style=""font-size:18px;color:#28a745""><strong>{Escape(newStatus)}</strong></p>
<p>Tổng tiền: {order.TotalAmount:N0} đ.</p>
<p>— NhaXanh365</p>";
        return await SendAsync(senderAddress, senderName, smtpHost, password, toEmail,
            $"Đơn hàng {order.OrderCode} - Trạng thái: {newStatus}", body);
    }

    private static string Escape(string? s)
    {
        if (string.IsNullOrEmpty(s)) return "";
        return s.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;").Replace("\"", "&quot;");
    }

    private static async Task<bool> SendAsync(string? senderAddress, string? senderName, string smtpHost, string password,
        string toEmail, string subject, string htmlBody)
    {
        try
        {
            var port = 587;
            var userName = senderAddress;
            using var client = new SmtpClient(smtpHost, port);
            client.EnableSsl = true;
            client.Credentials = new NetworkCredential(userName, password);
            using var message = new MailMessage();
            message.From = new MailAddress(senderAddress ?? "tienichnhaxanh365@gmail.com", senderName ?? "NhaXanh365");
            message.To.Add(toEmail);
            message.Subject = subject;
            message.Body = htmlBody;
            message.IsBodyHtml = true;
            await client.SendMailAsync(message);
            return true;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Email] Lỗi gửi: {ex.Message}");
            return false;
        }
    }
}
