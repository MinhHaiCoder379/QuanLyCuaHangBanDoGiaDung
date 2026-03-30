-- ============================================================
-- Script: Thêm cột mới cho tính năng minh chứng chuyển khoản
-- Chạy trong SSMS với database CSDL_NhaXanh365
-- ============================================================

USE CSDL_NhaXanh365;
GO

-- Thêm cột PaymentStatus vào Orders
IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'Orders') AND name = 'PaymentStatus'
)
BEGIN
    ALTER TABLE Orders ADD PaymentStatus NVARCHAR(30) NOT NULL DEFAULT N'Chưa thanh toán';
    PRINT '✅ Đã thêm cột PaymentStatus vào Orders';
END
ELSE
    PRINT '⚠️  Cột PaymentStatus đã tồn tại';

-- Thêm cột PaymentProofUrl vào Orders
IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'Orders') AND name = 'PaymentProofUrl'
)
BEGIN
    ALTER TABLE Orders ADD PaymentProofUrl NVARCHAR(300) NULL;
    PRINT '✅ Đã thêm cột PaymentProofUrl vào Orders';
END
ELSE
    PRINT '⚠️  Cột PaymentProofUrl đã tồn tại';

-- Thêm cột PaymentNote vào Orders
IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'Orders') AND name = 'PaymentNote'
)
BEGIN
    ALTER TABLE Orders ADD PaymentNote NVARCHAR(MAX) NULL;
    PRINT '✅ Đã thêm cột PaymentNote vào Orders';
END
ELSE
    PRINT '⚠️  Cột PaymentNote đã tồn tại';

-- Thêm cột IsResolved vào Feedbacks
IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'Feedbacks') AND name = 'IsResolved'
)
BEGIN
    ALTER TABLE Feedbacks ADD IsResolved BIT NOT NULL DEFAULT 0;
    PRINT '✅ Đã thêm cột IsResolved vào Feedbacks';
END
ELSE
    PRINT '⚠️  Cột IsResolved đã tồn tại';

-- Thêm cột AdminNote vào Feedbacks
IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'Feedbacks') AND name = 'AdminNote'
)
BEGIN
    ALTER TABLE Feedbacks ADD AdminNote NVARCHAR(MAX) NULL;
    PRINT '✅ Đã thêm cột AdminNote vào Feedbacks';
END
ELSE
    PRINT '⚠️  Cột AdminNote đã tồn tại';

-- Đánh dấu migration đã áp dụng trong EF
IF NOT EXISTS (
    SELECT 1 FROM __EFMigrationsHistory 
    WHERE MigrationId = '20260304162425_AddPaymentProofAndFeedbackResolve'
)
BEGIN
    INSERT INTO __EFMigrationsHistory (MigrationId, ProductVersion) 
    VALUES ('20260304162425_AddPaymentProofAndFeedbackResolve', '10.0.3');
    PRINT '✅ Đã đánh dấu migration trong EF history';
END

PRINT '';
PRINT '🎉 Hoàn thành! Tất cả cột mới đã được thêm thành công.';
GO
