using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NhaXanh365_BackEnd.Data;
using NhaXanh365_BackEnd.Models;

namespace NhaXanh365_BackEnd.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FeedbacksController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public FeedbacksController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public record CreateFeedbackRequest(
        string Name,
        string Email,
        string? Phone,
        string Message
    );

    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Create([FromBody] CreateFeedbackRequest request)
    {
        if (request is null)
            return BadRequest("Thiếu dữ liệu phản hồi.");
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Vui lòng nhập họ tên.");
        if (string.IsNullOrWhiteSpace(request.Email))
            return BadRequest("Vui lòng nhập email.");
        if (string.IsNullOrWhiteSpace(request.Message))
            return BadRequest("Vui lòng nhập nội dung phản hồi.");

        int? userId = null;
        string name = request.Name.Trim();
        string email = request.Email.Trim();

        if (User.Identity is { IsAuthenticated: true })
        {
            if (int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var parsedUserId))
            {
                userId = parsedUserId;

                // Lấy lại thông tin user để đồng bộ tên/email
                var user = await _dbContext.Users.AsNoTracking()
                    .SingleOrDefaultAsync(u => u.UserId == parsedUserId);

                if (user is not null)
                {
                    name = user.FullName;
                    email = user.Email;
                }
            }
        }

        var feedback = new Feedback
        {
            UserId = userId,
            Name = name,
            Email = email,
            Phone = request.Phone?.Trim(),
            Message = request.Message.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Feedbacks.Add(feedback);
        await _dbContext.SaveChangesAsync();

        return Ok(new { message = "Gửi phản hồi thành công." });
    }
}

