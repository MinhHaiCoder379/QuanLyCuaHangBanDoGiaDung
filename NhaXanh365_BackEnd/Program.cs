using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using NhaXanh365_BackEnd.Data;
using NhaXanh365_BackEnd.Services;

namespace NhaXanh365_BackEnd;

public class Program
{
    public static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        // Controllers
        builder.Services.AddControllers();
        builder.Services.AddHttpClient();
        builder.Services.AddScoped<IOrderEmailService, OrderEmailService>();

        // Database
        var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
        builder.Services.AddDbContext<AppDbContext>(options =>
            options.UseSqlServer(connectionString));

        // CORS – cho phép frontend truy cập API
        builder.Services.AddCors(options =>
        {
            options.AddDefaultPolicy(policy =>
            {
                policy
                    .AllowAnyOrigin()
                    .AllowAnyHeader()
                    .AllowAnyMethod();
            });
        });

        // JWT Authentication
        var jwtSection = builder.Configuration.GetSection("Jwt");
        var jwtKey = jwtSection["Key"] ?? throw new InvalidOperationException("Jwt:Key is missing");
        var keyBytes = Encoding.UTF8.GetBytes(jwtKey);

        builder.Services
            .AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwtSection["Issuer"],
                    ValidAudience = jwtSection["Audience"],
                    IssuerSigningKey = new SymmetricSecurityKey(keyBytes)
                };
            });

        builder.Services.AddAuthorization();

        // Swagger UI (Swashbuckle 6.x)
        builder.Services.AddEndpointsApiExplorer();
        builder.Services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "NhaXanh365 API",
                Version = "v1",
                Description = "Backend API cho website bán đồ gia dụng NhaXanh365 – hỗ trợ Auth, Products, Orders, Admin, Feedbacks.",
                Contact = new OpenApiContact
                {
                    Name = "NhaXanh365",
                    Email = "admin@nhaxanh365.com"
                }
            });

            // Nút "Authorize" trên Swagger UI để nhập JWT token
            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = "Bearer",
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description =
                    "Nhập JWT token vào đây (KHÔNG cần gõ thêm 'Bearer ').\n\n" +
                    "Lấy token tại: POST /api/auth/login"
            });

            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                        {
                            Type = ReferenceType.SecurityScheme,
                            Id   = "Bearer"
                        }
                    },
                    Array.Empty<string>()
                }
            });
        });

        var app = builder.Build();

        // Swagger chỉ bật ở môi trường Development
        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI(options =>
            {
                options.SwaggerEndpoint("/swagger/v1/swagger.json", "NhaXanh365 API v1");
                options.RoutePrefix = "swagger";           // Truy cập tại /swagger
                options.DocumentTitle = "NhaXanh365 API";
                options.DisplayRequestDuration();
                options.EnableFilter();
                options.DefaultModelsExpandDepth(-1);      // Ẩn phần "Schemas" ở cuối cho gọn
            });
        }

        // Redirect root "/" → Swagger UI
        app.MapGet("/", () => Results.Redirect("/swagger"))
           .ExcludeFromDescription();

        // ── Tự động thêm cột mới vào DB (trước khi nhận request) ──
        var connStr = builder.Configuration.GetConnectionString("DefaultConnection") ?? "";
        try
        {
            using var sqlConn = new SqlConnection(connStr);
            sqlConn.Open();
            Console.WriteLine($"✅ Kết nối DB thành công: {sqlConn.Database}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"❌ Không kết nối được DB: {ex.Message}");
        }

        if (Data.SchemaMigration.EnsurePaymentAndFeedbackColumns(connStr))
            Console.WriteLine("✅ Schema DB đã được kiểm tra và cập nhật.");

        // ── Seed dữ liệu ban đầu ──
        using (var scope = app.Services.CreateScope())
        {
            try
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                NhaXanh365_BackEnd.Data.DbSeeder.Seed(db);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"⚠️  Seed: {ex.Message}");
            }
        }

        app.UseHttpsRedirection();
        app.UseCors();

        // Serve static files (uploaded images)
        app.UseStaticFiles();

        app.UseAuthentication();
        app.UseAuthorization();
        app.MapControllers();
        app.Run();
    }
}
