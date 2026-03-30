using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Mail;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using NhaXanh365_BackEnd.Data;
using NhaXanh365_BackEnd.Models;

namespace NhaXanh365_BackEnd.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _dbContext;
    private readonly IConfiguration _configuration;
    private readonly IHttpClientFactory _httpClientFactory;

    public AuthController(AppDbContext dbContext, IConfiguration configuration, IHttpClientFactory httpClientFactory)
    {
        _dbContext = dbContext;
        _configuration = configuration;
        _httpClientFactory = httpClientFactory;
    }

    public record RegisterRequest(string FullName, string Email, string? Phone, string Password);
    public record LoginRequest(string Email, string Password);

    public record AuthResponse(
        int UserId,
        string FullName,
        string Email,
        string Role,
        string Token,
        bool RequiresPasswordChange = false
    );

    public record ForgotPasswordRequest(string EmailOrPhone, string Channel); // Channel: "email" | "sms"
    public record ResetPasswordWithCodeRequest(string EmailOrPhone, string ActivationCode, string NewPassword);
    public record ChangePasswordRequest(string? CurrentPassword, string NewPassword);

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.FullName) ||
            string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest("Vui lòng điền đầy đủ thông tin.");
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();

        var exists = await _dbContext.Users.AnyAsync(u => u.Email == normalizedEmail);
        if (exists)
        {
            return Conflict("Email này đã được đăng ký.");
        }

        if (!string.IsNullOrEmpty(phone))
        {
            var phoneExists = await _dbContext.Users.AnyAsync(u => u.Phone == phone);
            if (phoneExists)
                return Conflict("Số điện thoại này đã được đăng ký.");
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            Phone = phone,
            PasswordHash = HashPassword(request.Password),
            Role = "user",
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Users.Add(user);
        await _dbContext.SaveChangesAsync();

        var token = GenerateJwtToken(user);

        return Ok(new AuthResponse(user.UserId, user.FullName, user.Email, user.Role, token, false));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest("Vui lòng điền đầy đủ thông tin.");
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _dbContext.Users.SingleOrDefaultAsync(u => u.Email == normalizedEmail);

        if (user is null)
        {
            return Unauthorized("Email hoặc mật khẩu không đúng.");
        }

        var hashed = HashPassword(request.Password);
        if (!string.Equals(hashed, user.PasswordHash, StringComparison.Ordinal))
            return Unauthorized("Email hoặc mật khẩu không đúng.");
        // Mã kích hoạt (TempPasswordHash) chỉ dùng để đặt lại mật khẩu qua reset-password-with-code, không dùng để đăng nhập.

        var token = GenerateJwtToken(user);
        return Ok(new AuthResponse(user.UserId, user.FullName, user.Email, user.Role, token, false));
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.EmailOrPhone) || string.IsNullOrWhiteSpace(request.Channel))
            return BadRequest("Vui lòng nhập email hoặc số điện thoại và chọn cách nhận mã kích hoạt.");

        var input = request.EmailOrPhone.Trim();
        var channel = request.Channel.Trim().ToLowerInvariant();
        if (channel != "email" && channel != "sms")
            return BadRequest("Chọn gửi qua Email hoặc SMS.");
        var smsEnabled = _configuration.GetValue<bool>("Sms:Enabled", false);
        if (channel == "sms" && !smsEnabled)
            return BadRequest("Tính năng gửi mã qua SMS tạm thời tạm ngừng. Vui lòng chọn Gửi qua Email.");

        User? user = null;
        if (input.Contains("@"))
        {
            var email = input.ToLowerInvariant();
            user = await _dbContext.Users.SingleOrDefaultAsync(u => u.Email == email);
        }
        else
        {
            var phone = input.Replace(" ", "").Replace("-", "");
            user = await _dbContext.Users.SingleOrDefaultAsync(u => u.Phone != null && u.Phone.Replace(" ", "").Replace("-", "") == phone);
        }

        if (user is null)
            return NotFound("Không tìm thấy tài khoản với email/số điện thoại này.");

        if (channel == "sms" && string.IsNullOrWhiteSpace(user.Phone))
            return BadRequest("Tài khoản chưa có số điện thoại. Vui lòng chọn gửi qua Email.");
        if (channel == "email" && string.IsNullOrWhiteSpace(user.Email))
            return BadRequest("Tài khoản chưa có email. Vui lòng chọn gửi qua SMS.");

        var activationCode = GenerateRandomPassword(8);
        user.TempPasswordHash = HashPassword(activationCode);
        user.TempPasswordExpiresAt = DateTime.UtcNow.AddMinutes(15);
        await _dbContext.SaveChangesAsync();

        var sent = false;
        if (channel == "email")
        {
            try { sent = await SendActivationCodeEmailAsync(user.Email, activationCode); } catch (Exception ex) { Console.WriteLine($"[Email] Lỗi: {ex.Message}"); }
        }
        else
        {
            try { sent = await SendActivationCodeSmsAsync(user.Phone!, activationCode); } catch (Exception ex) { Console.WriteLine($"[SMS] Lỗi: {ex.Message}"); }
        }

        string message;
        if (sent)
            message = "Mã kích hoạt đã gửi qua " + (channel == "email" ? "email" : "SMS") + ". Vui lòng kiểm tra và dùng mã để đặt lại mật khẩu.";
        else if (channel == "sms")
            message = "Gửi SMS chưa được cấu hình hoặc gửi thất bại. Vui lòng chọn \"Gửi qua Email\" hoặc liên hệ quản trị để bật dịch vụ SMS.";
        else
            message = "Mã kích hoạt đã được tạo. (Trong môi trường dev, kiểm tra log server.)";
        return Ok(new { message });
    }

    [HttpPost("reset-password-with-code")]
    public async Task<IActionResult> ResetPasswordWithCode([FromBody] ResetPasswordWithCodeRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.EmailOrPhone) || string.IsNullOrWhiteSpace(request.ActivationCode) || string.IsNullOrWhiteSpace(request.NewPassword))
            return BadRequest("Vui lòng nhập đầy đủ email/số điện thoại, mã kích hoạt và mật khẩu mới.");
        if (request.NewPassword.Length < 6)
            return BadRequest("Mật khẩu mới phải có ít nhất 6 ký tự.");

        var input = request.EmailOrPhone.Trim();
        User? user = null;
        if (input.Contains("@"))
        {
            var email = input.ToLowerInvariant();
            user = await _dbContext.Users.SingleOrDefaultAsync(u => u.Email == email);
        }
        else
        {
            var phone = input.Replace(" ", "").Replace("-", "");
            user = await _dbContext.Users.SingleOrDefaultAsync(u => u.Phone != null && u.Phone.Replace(" ", "").Replace("-", "") == phone);
        }

        if (user is null)
            return NotFound("Không tìm thấy tài khoản với email/số điện thoại này.");
        if (user.TempPasswordHash == null || !user.TempPasswordExpiresAt.HasValue)
            return BadRequest("Mã kích hoạt không hợp lệ hoặc chưa được gửi. Vui lòng yêu cầu gửi lại mã.");
        if (DateTime.UtcNow > user.TempPasswordExpiresAt.Value)
            return BadRequest("Mã kích hoạt đã hết hạn. Vui lòng yêu cầu gửi lại mã.");
        var codeHash = HashPassword(request.ActivationCode.Trim());
        if (!string.Equals(codeHash, user.TempPasswordHash, StringComparison.Ordinal))
            return BadRequest("Mã kích hoạt không đúng.");

        user.PasswordHash = HashPassword(request.NewPassword);
        user.TempPasswordHash = null;
        user.TempPasswordExpiresAt = null;
        user.RequiresPasswordChange = false;
        await _dbContext.SaveChangesAsync();

        return Ok(new { message = "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới." });
    }

    private static string GenerateRandomPassword(int length)
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
        var random = RandomNumberGenerator.GetBytes(length);
        var result = new char[length];
        for (var i = 0; i < length; i++)
            result[i] = chars[random[i] % chars.Length];
        return new string(result);
    }

    private async Task<bool> SendActivationCodeEmailAsync(string email, string activationCode)
    {
        var senderAddress = _configuration["Email:SenderAddress"];
        var senderName = _configuration["Email:SenderName"];
        var smtpHost = _configuration["Email:SmtpHost"];
        var password = _configuration["Email:Password"];
        if (string.IsNullOrWhiteSpace(smtpHost) || string.IsNullOrWhiteSpace(password))
        {
            Console.WriteLine($"[DEV] Gửi mã kích hoạt tới {email}: {activationCode}");
            return false;
        }
        var port = _configuration.GetValue<int>("Email:SmtpPort", 587);
        var userName = _configuration["Email:UserName"] ?? senderAddress;
        var subject = "Mã kích hoạt đặt lại mật khẩu - NhaXanh365";
        var body = $@"
<p>Xin chào,</p>
<p>Bạn đã yêu cầu đặt lại mật khẩu. Mã kích hoạt của bạn là: <strong>{activationCode}</strong></p>
<p>Mã có hiệu lực 15 phút. Vui lòng không chia sẻ mã này với bất kỳ ai.</p>
<p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
<p>— NhaXanh365</p>";
        using var client = new SmtpClient(smtpHost, port);
        client.EnableSsl = true;
        client.Credentials = new NetworkCredential(userName, password);
        using var message = new MailMessage();
        message.From = new MailAddress(senderAddress ?? "tienichnhaxanh365@gmail.com", senderName ?? "NhaXanh365");
        message.To.Add(email);
        message.Subject = subject;
        message.Body = body;
        message.IsBodyHtml = true;
        await client.SendMailAsync(message);
        return true;
    }

    private async Task<bool> SendActivationCodeSmsAsync(string phone, string activationCode)
    {
        var apiKey = _configuration["Sms:ApiKey"];
        var secretKey = _configuration["Sms:SecretKey"];
        var isPlaceholder = string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(secretKey) ||
                            apiKey.Contains("YOUR_ESMS", StringComparison.OrdinalIgnoreCase) ||
                            secretKey.Contains("YOUR_ESMS", StringComparison.OrdinalIgnoreCase);
        if (isPlaceholder)
        {
            Console.WriteLine($"[DEV] SMS chưa cấu hình. Mã kích hoạt tới {phone}: {activationCode}");
            return false;
        }
        var normalizedPhone = phone.Trim().Replace(" ", "").Replace("-", "");
        if (normalizedPhone.StartsWith("0")) normalizedPhone = "84" + normalizedPhone[1..];
        else if (!normalizedPhone.StartsWith("84")) normalizedPhone = "84" + normalizedPhone;
        var content = $"Ma kich hoat dat lai mat khau NhaXanh365 cua ban la: {activationCode}. Hieu luc 15 phut.";
        var payload = new
        {
            ApiKey = apiKey,
            SecretKey = secretKey,
            Phone = normalizedPhone,
            Content = content,
            Brandname = _configuration["Sms:Brandname"] ?? "NhaXanh365",
            SmsType = "2",
            IsUnicode = "0"
        };
        var client = _httpClientFactory.CreateClient();
        var json = JsonSerializer.Serialize(payload);
        var request = new HttpRequestMessage(HttpMethod.Post, "https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/");
        request.Content = new StringContent(json, Encoding.UTF8, "application/json");
        var response = await client.SendAsync(request);
        if (!response.IsSuccessStatusCode) return false;
        var responseBody = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(responseBody);
        var codeResult = doc.RootElement.TryGetProperty("CodeResult", out var codeEl) ? codeEl.GetString() : null;
        if (codeResult == "100") return true;
        var errMsg = doc.RootElement.TryGetProperty("ErrorMessage", out var errEl) ? errEl.GetString() : codeResult;
        Console.WriteLine($"[SMS] eSMS response: {errMsg}");
        return false;
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var user = await _dbContext.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(u => u.UserId == userId);

        if (user is null) return Unauthorized();

        return Ok(new { user.UserId, user.FullName, user.Email, user.Role, user.CreatedAt, user.RequiresPasswordChange });
    }

    public record UpdateProfileRequest(string FullName);

    [Authorize]
    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(request.FullName))
            return BadRequest("Họ tên không được để trống.");

        var user = await _dbContext.Users.SingleOrDefaultAsync(u => u.UserId == userId);
        if (user is null) return Unauthorized();

        user.FullName = request.FullName.Trim();
        await _dbContext.SaveChangesAsync();

        return Ok(new { user.UserId, user.FullName, user.Email, user.Role });
    }

    [Authorize]
    [HttpPut("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 6)
            return BadRequest("Mật khẩu mới phải có ít nhất 6 ký tự.");

        var user = await _dbContext.Users.SingleOrDefaultAsync(u => u.UserId == userId);
        if (user is null) return Unauthorized();

        if (!user.RequiresPasswordChange)
        {
            if (string.IsNullOrWhiteSpace(request.CurrentPassword))
                return BadRequest("Vui lòng nhập mật khẩu hiện tại.");
            var currentHash = HashPassword(request.CurrentPassword);
            if (!string.Equals(currentHash, user.PasswordHash, StringComparison.Ordinal))
                return BadRequest("Mật khẩu hiện tại không đúng.");
        }

        user.PasswordHash = HashPassword(request.NewPassword);
        user.RequiresPasswordChange = false;
        await _dbContext.SaveChangesAsync();

        return Ok(new { message = "Đổi mật khẩu thành công." });
    }

    private static string HashPassword(string password)
    {
        using var sha = SHA256.Create();
        var bytes = Encoding.UTF8.GetBytes(password);
        var hash = sha.ComputeHash(bytes);
        return Convert.ToBase64String(hash);
    }

    private string GenerateJwtToken(User user)
    {
        var jwtSection = _configuration.GetSection("Jwt");
        var key = jwtSection["Key"] ?? throw new InvalidOperationException("Jwt:Key is missing");
        var issuer = jwtSection["Issuer"];
        var audience = jwtSection["Audience"];

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Role, user.Role)
        };

        var keyBytes = Encoding.UTF8.GetBytes(key);
        var signingKey = new SymmetricSecurityKey(keyBytes);
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var tokenDescriptor = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            expires: DateTime.UtcNow.AddHours(12),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);
    }
}

