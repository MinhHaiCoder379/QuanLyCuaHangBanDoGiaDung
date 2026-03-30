using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NhaXanh365_BackEnd.Data;
using NhaXanh365_BackEnd.Models;

namespace NhaXanh365_BackEnd.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public ProductsController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public record ProductDto(
        int ProductId,
        int CategoryId,
        string Name,
        string? Description,
        decimal Price,
        string? ImageUrl,
        bool IsActive,
        int Stock
    );

    public record CreateProductRequest(
        int CategoryId,
        string Name,
        string? Description,
        decimal Price,
        string? ImageUrl,
        bool IsActive,
        int Stock
    );

    public record UpdateProductRequest(
        int CategoryId,
        string Name,
        string? Description,
        decimal Price,
        string? ImageUrl,
        bool IsActive,
        int Stock
    );

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] int? categoryId)
    {
        var query = _dbContext.Products
            .AsNoTracking()
            .Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.Name.ToLower().Contains(term) ||
                (p.Description != null && p.Description.ToLower().Contains(term)));
        }

        if (categoryId.HasValue)
        {
            query = query.Where(p => p.CategoryId == categoryId.Value);
        }

        var products = await query
            .OrderBy(p => p.Name)
            .Select(p => new ProductDto(
                p.ProductId,
                p.CategoryId,
                p.Name,
                p.Description,
                p.Price,
                p.ImageUrl,
                p.IsActive,
                p.Stock))
            .ToListAsync();

        return Ok(products);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var product = await _dbContext.Products
            .AsNoTracking()
            .Where(p => p.ProductId == id && p.IsActive)
            .Select(p => new ProductDto(
                p.ProductId,
                p.CategoryId,
                p.Name,
                p.Description,
                p.Price,
                p.ImageUrl,
                p.IsActive,
                p.Stock))
            .SingleOrDefaultAsync();

        if (product is null)
        {
            return NotFound();
        }

        return Ok(product);
    }

    [Authorize(Roles = "admin")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProductRequest request)
    {
        if (request is null)
            return BadRequest("Thiếu dữ liệu sản phẩm.");
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Tên sản phẩm không được để trống.");
        if (request.Price < 0)
            return BadRequest("Giá sản phẩm không được âm.");
        if (request.Stock < 0)
            return BadRequest("Tồn kho không được âm.");

        var categoryExists = await _dbContext.Categories.AnyAsync(c => c.CategoryId == request.CategoryId);
        if (!categoryExists)
        {
            return BadRequest("Danh mục không tồn tại.");
        }

        var product = new Product
        {
            CategoryId = request.CategoryId,
            Name = request.Name.Trim(),
            Description = request.Description,
            Price = request.Price,
            ImageUrl = request.ImageUrl,
            IsActive = request.IsActive,
            Stock = request.Stock,
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Products.Add(product);
        await _dbContext.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetById),
            new { id = product.ProductId },
            new ProductDto(product.ProductId, product.CategoryId, product.Name, product.Description, product.Price,
                product.ImageUrl, product.IsActive, product.Stock));
    }

    [Authorize(Roles = "admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateProductRequest request)
    {
        if (request is null)
            return BadRequest("Thiếu dữ liệu cập nhật.");
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Tên sản phẩm không được để trống.");
        if (request.Price < 0)
            return BadRequest("Giá sản phẩm không được âm.");
        if (request.Stock < 0)
            return BadRequest("Tồn kho không được âm.");

        var product = await _dbContext.Products.SingleOrDefaultAsync(p => p.ProductId == id);
        if (product is null)
        {
            return NotFound();
        }

        var categoryExists = await _dbContext.Categories.AnyAsync(c => c.CategoryId == request.CategoryId);
        if (!categoryExists)
        {
            return BadRequest("Danh mục không tồn tại.");
        }

        product.CategoryId = request.CategoryId;
        product.Name = request.Name.Trim();
        product.Description = request.Description;
        product.Price = request.Price;
        product.ImageUrl = request.ImageUrl;
        product.IsActive = request.IsActive;
        product.Stock = request.Stock;
        product.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync();

        return NoContent();
    }

    [Authorize(Roles = "admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await _dbContext.Products.SingleOrDefaultAsync(p => p.ProductId == id);
        if (product is null)
        {
            return NotFound();
        }

        // Xóa mềm: ẩn sản phẩm thay vì xóa hẳn
        product.IsActive = false;
        product.UpdatedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync();

        return NoContent();
    }

    // -------- Đánh giá sản phẩm --------

    [HttpGet("{id:int}/reviews")]
    public async Task<IActionResult> GetReviews(int id)
    {
        var productExists = await _dbContext.Products.AnyAsync(p => p.ProductId == id && p.IsActive);
        if (!productExists) return NotFound();

        var reviews = await _dbContext.ProductReviews
            .AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.ProductId == id)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.ReviewId,
                r.UserId,
                UserName = r.User.FullName,
                r.Rating,
                r.Comment,
                r.CreatedAt
            })
            .ToListAsync();

        var avg = reviews.Count > 0 ? reviews.Average(r => r.Rating) : 0;
        return Ok(new { averageRating = Math.Round((double)avg, 1), totalCount = reviews.Count, reviews });
    }

    [Authorize]
    [HttpPost("{id:int}/reviews")]
    public async Task<IActionResult> CreateOrUpdateReview(int id, [FromBody] CreateReviewRequest request)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();
        if (request.Rating < 1 || request.Rating > 5)
            return BadRequest("Đánh giá phải từ 1 đến 5 sao.");

        var product = await _dbContext.Products.SingleOrDefaultAsync(p => p.ProductId == id && p.IsActive);
        if (product is null) return NotFound();

        var existing = await _dbContext.ProductReviews.SingleOrDefaultAsync(r => r.ProductId == id && r.UserId == userId);
        if (existing != null)
        {
            existing.Rating = request.Rating;
            existing.Comment = request.Comment?.Trim();
            existing.CreatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync();
            return Ok(new { message = "Đã cập nhật đánh giá.", reviewId = existing.ReviewId });
        }

        var review = new ProductReview
        {
            ProductId = id,
            UserId = userId,
            Rating = request.Rating,
            Comment = request.Comment?.Trim(),
            CreatedAt = DateTime.UtcNow
        };
        _dbContext.ProductReviews.Add(review);
        await _dbContext.SaveChangesAsync();
        return Ok(new { message = "Đã gửi đánh giá.", reviewId = review.ReviewId });
    }

    public record CreateReviewRequest(int Rating, string? Comment);
}

