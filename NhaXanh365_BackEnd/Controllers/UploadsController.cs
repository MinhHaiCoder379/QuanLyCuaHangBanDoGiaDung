using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace NhaXanh365_BackEnd.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class UploadsController : ControllerBase
{
    private readonly IWebHostEnvironment _env;

    public UploadsController(IWebHostEnvironment env)
    {
        _env = env;
    }

    [HttpPost("product-image")]
    public async Task<IActionResult> UploadProductImage(IFormFile file)
    {
        if (file is null || file.Length == 0)
            return BadRequest("Vui lòng chọn file ảnh.");

        // Kiểm tra loại file
        var allowedTypes = new[] { "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif" };
        if (!allowedTypes.Contains(file.ContentType.ToLower()))
            return BadRequest("Chỉ chấp nhận file ảnh (jpg, png, webp, gif).");

        // Giới hạn 5MB
        if (file.Length > 5 * 1024 * 1024)
            return BadRequest("Kích thước ảnh không được vượt quá 5MB.");

        // Tạo thư mục uploads nếu chưa có
        var uploadsFolder = Path.Combine(_env.WebRootPath ?? "wwwroot", "uploads", "products");
        Directory.CreateDirectory(uploadsFolder);

        // Tạo tên file duy nhất
        var ext      = Path.GetExtension(file.FileName).ToLower();
        var fileName = $"{Guid.NewGuid()}{ext}";
        var filePath = Path.Combine(uploadsFolder, fileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Trả về URL tương đối để frontend dùng
        var relativeUrl = $"/uploads/products/{fileName}";

        return Ok(new
        {
            url      = relativeUrl,
            fileName = fileName,
            size     = file.Length
        });
    }
}
