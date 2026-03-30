-- =============================================================================
-- NhaXanh365 – Tạo mới database CSDL_NhaXanh365 (khớp backend ASP.NET Core + EF)
-- Chạy trong SSMS: mở file này, chỉnh tên server nếu cần, Execute (F5).
-- Nếu DB đã tồn tại và muốn làm lại từ đầu: backup dữ liệu, DROP DATABASE CSDL_NhaXanh365; rồi chạy lại.
-- =============================================================================

IF DB_ID(N'CSDL_NhaXanh365') IS NULL
    CREATE DATABASE CSDL_NhaXanh365;
GO

USE CSDL_NhaXanh365;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- ---------------------------------------------------------------------------
-- Bảng: Categories (danh mục, có cây cha–con)
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.Categories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Categories (
        CategoryId       INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Name             NVARCHAR(100) NOT NULL,
        Slug             NVARCHAR(100) NULL,
        ParentCategoryId INT NULL,
        CONSTRAINT FK_Categories_Parent FOREIGN KEY (ParentCategoryId)
            REFERENCES dbo.Categories (CategoryId) ON DELETE NO ACTION
    );
    CREATE INDEX IX_Categories_ParentCategoryId ON dbo.Categories (ParentCategoryId);
END
GO

-- ---------------------------------------------------------------------------
-- Bảng: Users
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        UserId                  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        FullName                NVARCHAR(100) NOT NULL,
        Email                   NVARCHAR(150) NOT NULL,
        Phone                   NVARCHAR(20) NULL,
        PasswordHash            NVARCHAR(MAX) NOT NULL,
        TempPasswordHash        NVARCHAR(MAX) NULL,
        TempPasswordExpiresAt   DATETIME2 NULL,
        RequiresPasswordChange  BIT NOT NULL CONSTRAINT DF_Users_RequiresPasswordChange DEFAULT (0),
        [Role]                  NVARCHAR(20) NOT NULL CONSTRAINT DF_Users_Role DEFAULT (N'user'),
        CreatedAt               DATETIME2 NOT NULL
    );
    CREATE UNIQUE INDEX IX_Users_Email ON dbo.Users (Email);
END
GO

-- ---------------------------------------------------------------------------
-- Bảng: Products
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.Products', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Products (
        ProductId   INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        CategoryId  INT NOT NULL,
        Name        NVARCHAR(200) NOT NULL,
        Description NVARCHAR(MAX) NULL,
        Price       DECIMAL(18,2) NOT NULL,
        ImageUrl    NVARCHAR(300) NULL,
        IsActive    BIT NOT NULL,
        Stock       INT NOT NULL,
        CreatedAt   DATETIME2 NOT NULL,
        UpdatedAt   DATETIME2 NULL,
        CONSTRAINT FK_Products_Categories FOREIGN KEY (CategoryId)
            REFERENCES dbo.Categories (CategoryId) ON DELETE CASCADE
    );
    CREATE INDEX IX_Products_CategoryId ON dbo.Products (CategoryId);
END
GO

-- ---------------------------------------------------------------------------
-- Bảng: Feedbacks
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.Feedbacks', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Feedbacks (
        FeedbackId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId     INT NULL,
        Name       NVARCHAR(100) NOT NULL,
        Email      NVARCHAR(150) NOT NULL,
        Phone      NVARCHAR(20) NULL,
        Message    NVARCHAR(MAX) NOT NULL,
        CreatedAt  DATETIME2 NOT NULL,
        IsResolved BIT NOT NULL CONSTRAINT DF_Feedbacks_IsResolved DEFAULT (0),
        AdminNote  NVARCHAR(MAX) NULL,
        CONSTRAINT FK_Feedbacks_Users FOREIGN KEY (UserId)
            REFERENCES dbo.Users (UserId) ON DELETE SET NULL
    );
    CREATE INDEX IX_Feedbacks_UserId ON dbo.Feedbacks (UserId);
END
GO

-- ---------------------------------------------------------------------------
-- Bảng: Orders (đơn hàng + thanh toán CK + khuyến mãi)
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders (
        OrderId          INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        OrderCode        NVARCHAR(50) NOT NULL,
        UserId           INT NOT NULL,
        FullName         NVARCHAR(100) NOT NULL,
        Phone            NVARCHAR(20) NOT NULL,
        Address          NVARCHAR(255) NOT NULL,
        PaymentMethod    NVARCHAR(20) NOT NULL,
        TotalAmount      DECIMAL(18,2) NOT NULL,
        PromotionCode    NVARCHAR(50) NULL,
        DiscountAmount   DECIMAL(18,2) NOT NULL CONSTRAINT DF_Orders_DiscountAmount DEFAULT (0),
        [Status]         NVARCHAR(30) NOT NULL CONSTRAINT DF_Orders_Status DEFAULT (N'Đang xử lý'),
        TransferContent  NVARCHAR(MAX) NULL,
        PaymentStatus    NVARCHAR(30) NOT NULL CONSTRAINT DF_Orders_PaymentStatus DEFAULT (N'Chưa thanh toán'),
        PaymentProofUrl  NVARCHAR(300) NULL,
        PaymentNote      NVARCHAR(MAX) NULL,
        CreatedAt        DATETIME2 NOT NULL,
        ProcessingEndTime DATETIME2 NULL,
        UpdatedAt        DATETIME2 NULL,
        CONSTRAINT FK_Orders_Users FOREIGN KEY (UserId)
            REFERENCES dbo.Users (UserId) ON DELETE NO ACTION
    );
    CREATE INDEX IX_Orders_UserId ON dbo.Orders (UserId);
END
GO

-- ---------------------------------------------------------------------------
-- Bảng: OrderItems
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderItems (
        OrderItemId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        OrderId     INT NOT NULL,
        ProductId   INT NOT NULL,
        ProductName NVARCHAR(200) NOT NULL,
        ProductPrice DECIMAL(18,2) NOT NULL,
        Quantity    INT NOT NULL,
        ImageUrl    NVARCHAR(300) NULL,
        CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (OrderId)
            REFERENCES dbo.Orders (OrderId) ON DELETE CASCADE,
        CONSTRAINT FK_OrderItems_Products FOREIGN KEY (ProductId)
            REFERENCES dbo.Products (ProductId) ON DELETE NO ACTION
    );
    CREATE INDEX IX_OrderItems_OrderId ON dbo.OrderItems (OrderId);
    CREATE INDEX IX_OrderItems_ProductId ON dbo.OrderItems (ProductId);
END
GO

-- ---------------------------------------------------------------------------
-- Bảng: ProductReviews (đánh giá sản phẩm – mỗi user 1 review / sản phẩm)
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.ProductReviews', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ProductReviews (
        ReviewId  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ProductId INT NOT NULL,
        UserId    INT NOT NULL,
        Rating    INT NOT NULL,
        Comment   NVARCHAR(1000) NULL,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_ProductReviews_CreatedAt DEFAULT (GETUTCDATE()),
        CONSTRAINT FK_ProductReviews_Products FOREIGN KEY (ProductId)
            REFERENCES dbo.Products (ProductId) ON DELETE CASCADE,
        CONSTRAINT FK_ProductReviews_Users FOREIGN KEY (UserId)
            REFERENCES dbo.Users (UserId) ON DELETE CASCADE,
        CONSTRAINT UQ_ProductReviews_ProductUser UNIQUE (ProductId, UserId)
    );
END
GO

-- ---------------------------------------------------------------------------
-- Bảng: Promotions (mã giảm giá)
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.Promotions', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Promotions (
        PromotionId    INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Code           NVARCHAR(50) NOT NULL,
        Description    NVARCHAR(200) NULL,
        DiscountType   NVARCHAR(20) NOT NULL CONSTRAINT DF_Promotions_DiscountType DEFAULT (N'percent'),
        DiscountValue  DECIMAL(18,2) NOT NULL,
        MinOrderAmount DECIMAL(18,2) NULL,
        StartDate      DATETIME2 NOT NULL,
        EndDate        DATETIME2 NOT NULL,
        IsActive       BIT NOT NULL CONSTRAINT DF_Promotions_IsActive DEFAULT (1),
        UsageLimit     INT NULL,
        UsedCount      INT NOT NULL CONSTRAINT DF_Promotions_UsedCount DEFAULT (0),
        CONSTRAINT UQ_Promotions_Code UNIQUE (Code)
    );
END
GO

-- ---------------------------------------------------------------------------
-- Lịch sử migration EF Core (để dotnet ef không báo lệch schema)
-- ---------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.__EFMigrationsHistory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.__EFMigrationsHistory (
        MigrationId    NVARCHAR(150) NOT NULL PRIMARY KEY,
        ProductVersion NVARCHAR(32) NOT NULL
    );
END
GO

IF NOT EXISTS (
    SELECT 1 FROM dbo.__EFMigrationsHistory
    WHERE MigrationId = N'20260304162425_AddPaymentProofAndFeedbackResolve'
)
BEGIN
    INSERT INTO dbo.__EFMigrationsHistory (MigrationId, ProductVersion)
    VALUES (N'20260304162425_AddPaymentProofAndFeedbackResolve', N'10.0.3');
END
GO

PRINT N'Hoàn tất: database CSDL_NhaXanh365 đã có đủ bảng khớp backend NhaXanh365_BackEnd.';
GO
