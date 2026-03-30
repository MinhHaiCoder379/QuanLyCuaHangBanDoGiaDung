using Microsoft.Data.SqlClient;

namespace NhaXanh365_BackEnd.Data;

/// <summary>
/// Đảm bảo bảng Orders và Feedbacks có đủ cột cho thanh toán chuyển khoản và xử lý phản hồi.
/// Gọi lúc startup và (fallback) khi GET /orders/my gặp lỗi "Invalid column name".
/// </summary>
public static class SchemaMigration
{
    private static readonly string[] SchemaSqls =
    {
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Orders') AND name=N'PaymentStatus') ALTER TABLE dbo.Orders ADD PaymentStatus NVARCHAR(30) NOT NULL DEFAULT N'Chua thanh toan'",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Orders') AND name=N'PaymentProofUrl') ALTER TABLE dbo.Orders ADD PaymentProofUrl NVARCHAR(300) NULL",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Orders') AND name=N'PaymentNote') ALTER TABLE dbo.Orders ADD PaymentNote NVARCHAR(MAX) NULL",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Feedbacks') AND name=N'IsResolved') ALTER TABLE dbo.Feedbacks ADD IsResolved BIT NOT NULL DEFAULT 0",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Feedbacks') AND name=N'AdminNote') ALTER TABLE dbo.Feedbacks ADD AdminNote NVARCHAR(MAX) NULL",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Users') AND name=N'Phone') ALTER TABLE dbo.Users ADD Phone NVARCHAR(20) NULL",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Users') AND name=N'TempPasswordHash') ALTER TABLE dbo.Users ADD TempPasswordHash NVARCHAR(MAX) NULL",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Users') AND name=N'TempPasswordExpiresAt') ALTER TABLE dbo.Users ADD TempPasswordExpiresAt DATETIME2 NULL",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Users') AND name=N'RequiresPasswordChange') ALTER TABLE dbo.Users ADD RequiresPasswordChange BIT NOT NULL DEFAULT 0",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Orders') AND name=N'PromotionCode') ALTER TABLE dbo.Orders ADD PromotionCode NVARCHAR(50) NULL",
        "IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.Orders') AND name=N'DiscountAmount') ALTER TABLE dbo.Orders ADD DiscountAmount DECIMAL(18,2) NOT NULL DEFAULT 0",
        @"IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name=N'ProductReviews') CREATE TABLE dbo.ProductReviews (
            ReviewId INT IDENTITY(1,1) PRIMARY KEY,
            ProductId INT NOT NULL,
            UserId INT NOT NULL,
            Rating INT NOT NULL,
            Comment NVARCHAR(1000) NULL,
            CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
            CONSTRAINT FK_ProductReviews_Product FOREIGN KEY (ProductId) REFERENCES dbo.Products(ProductId) ON DELETE CASCADE,
            CONSTRAINT FK_ProductReviews_User FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE,
            CONSTRAINT UQ_ProductReviews_ProductUser UNIQUE (ProductId, UserId)
        )",
        @"IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name=N'Promotions') CREATE TABLE dbo.Promotions (
            PromotionId INT IDENTITY(1,1) PRIMARY KEY,
            Code NVARCHAR(50) NOT NULL UNIQUE,
            Description NVARCHAR(200) NULL,
            DiscountType NVARCHAR(20) NOT NULL DEFAULT N'percent',
            DiscountValue DECIMAL(18,2) NOT NULL,
            MinOrderAmount DECIMAL(18,2) NULL,
            StartDate DATETIME2 NOT NULL,
            EndDate DATETIME2 NOT NULL,
            IsActive BIT NOT NULL DEFAULT 1,
            UsageLimit INT NULL,
            UsedCount INT NOT NULL DEFAULT 0
        )",
    };

    /// <summary>
    /// Chạy các lệnh ALTER TABLE nếu thiếu cột. Trả về true nếu thành công.
    /// </summary>
    public static bool EnsurePaymentAndFeedbackColumns(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            return false;

        try
        {
            using var sqlConn = new SqlConnection(connectionString);
            sqlConn.Open();
            foreach (var sql in SchemaSqls)
            {
                try
                {
                    using var cmd = new SqlCommand(sql, sqlConn);
                    cmd.ExecuteNonQuery();
                }
                catch (Exception ex)
                {
                    System.Diagnostics.Debug.WriteLine($"SchemaMigration: {ex.Message}");
                }
            }
            return true;
        }
        catch (Exception ex)
        {
            System.Diagnostics.Debug.WriteLine($"SchemaMigration: {ex.Message}");
            return false;
        }
    }
}
