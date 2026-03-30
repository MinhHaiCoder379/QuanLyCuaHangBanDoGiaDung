using NhaXanh365_BackEnd.Models;

namespace NhaXanh365_BackEnd.Data;

public static class DbSeeder
{
    public static void Seed(AppDbContext db)
    {
        SeedAdminUser(db);
        SeedCategories(db);
        SeedProducts(db);
        SeedPromotions(db);
    }

    private static void SeedPromotions(AppDbContext db)
    {
        if (db.Promotions.Any()) return;
        var now = DateTime.UtcNow;
        db.Promotions.Add(new Promotion
        {
            Code = "GIAM10",
            Description = "Giảm 10% đơn hàng",
            DiscountType = "percent",
            DiscountValue = 10,
            MinOrderAmount = 500000,
            StartDate = now.AddMonths(-1),
            EndDate = now.AddMonths(6),
            IsActive = true,
            UsageLimit = 1000
        });
        db.Promotions.Add(new Promotion
        {
            Code = "FREESHIP50K",
            Description = "Giảm 50.000 đ",
            DiscountType = "fixed",
            DiscountValue = 50000,
            MinOrderAmount = 300000,
            StartDate = now.AddMonths(-1),
            EndDate = now.AddMonths(6),
            IsActive = true,
            UsageLimit = null
        });
        db.SaveChanges();
        Console.WriteLine("✅ Đã seed mã giảm giá mẫu (GIAM10, FREESHIP50K).");
    }

    // ─── Admin ───────────────────────────────────────────────────
    private static void SeedAdminUser(AppDbContext db)
    {
        const string adminEmail = "tienichnhaxanh365@gmail.com";
        const string adminPassword = "tienichnhaxanh365";

        var hash = Convert.ToBase64String(
            System.Security.Cryptography.SHA256.HashData(
                System.Text.Encoding.UTF8.GetBytes(adminPassword)));

        // Nếu đã có admin với email cũ → cập nhật sang email/mật khẩu mới
        var oldAdmin = db.Users.FirstOrDefault(u => u.Role == "admin" && u.Email == "admin@nhaxanh365.com");
        if (oldAdmin != null)
        {
            oldAdmin.Email = adminEmail;
            oldAdmin.PasswordHash = hash;
            db.SaveChanges();
            Console.WriteLine("✅ Đã cập nhật tài khoản admin sang tienichnhaxanh365@gmail.com.");
            return;
        }

        // Nếu đã có admin với email mới → không làm gì
        if (db.Users.Any(u => u.Role == "admin" && u.Email == adminEmail))
        {
            return;
        }

        // Chưa có admin → tạo mới
        db.Users.Add(new User
        {
            FullName     = "Quản trị viên",
            Email        = adminEmail,
            PasswordHash = hash,
            Role         = "admin",
            CreatedAt    = DateTime.UtcNow
        });
        db.SaveChanges();
        Console.WriteLine("✅ Đã seed tài khoản admin (tienichnhaxanh365@gmail.com).");
    }

    // ─── Categories ───────────────────────────────────────────────
    private static void SeedCategories(AppDbContext db)
    {
        if (db.Categories.Any()) return;

        var cats = new[]
        {
            new Category { Name = "Nồi cơm điện",      Slug = "noi-com-dien" },
            new Category { Name = "Quạt điện",          Slug = "quat-dien" },
            new Category { Name = "Máy lọc nước",       Slug = "may-loc-nuoc" },
            new Category { Name = "Máy hút bụi",        Slug = "may-hut-bui" },
            new Category { Name = "Tủ Lạnh",            Slug = "tu-lanh" },
            new Category { Name = "Máy Giặt",           Slug = "may-giat" },
            new Category { Name = "Điều Hòa",           Slug = "dieu-hoa" },
            new Category { Name = "TiVi",               Slug = "tivi" },
            new Category { Name = "Máy Xay Sinh Tố",    Slug = "may-xay-sinh-to" },
            new Category { Name = "Bếp Từ",             Slug = "bep-tu" },
            new Category { Name = "Bếp Ga",             Slug = "bep-ga" },
            new Category { Name = "Bếp Hồng Ngoại",     Slug = "bep-hong-ngoai" },
            new Category { Name = "Bình Đun Siêu Tốc",  Slug = "binh-dun-sieu-toc" },
            new Category { Name = "Đồ dùng phòng tắm",  Slug = "do-dung-phong-tam" },
            new Category { Name = "Vật dụng vệ sinh",   Slug = "vat-dung-ve-sinh" },
            new Category { Name = "Đồ dùng trong nhà",  Slug = "do-dung-trong-nha" },
        };

        db.Categories.AddRange(cats);
        db.SaveChanges();
        Console.WriteLine("✅ Đã seed danh mục.");
    }

    // ─── Products ─────────────────────────────────────────────────
    private static void SeedProducts(AppDbContext db)
    {
        if (db.Products.Any()) return;

        int CatId(string name) =>
            db.Categories.First(c => c.Name == name).CategoryId;

        var products = new List<Product>
        {
            // Nồi cơm điện
            new() { CategoryId=CatId("Nồi cơm điện"), Name="Nồi cơm điện Sharp 1.8L",     Price=1590000, ImageUrl="sản phẩm nồi cơm điện/nồi cơm 1.jpg",     IsActive=true, Stock=50, Description="Nồi cơm điện Sharp 1.8L – nấu cơm nhanh, giữ ấm lâu." },
            new() { CategoryId=CatId("Nồi cơm điện"), Name="Nồi cơm điện Toshiba 1.2L",   Price=1290000, ImageUrl="sản phẩm nồi cơm điện/nồi cơm 2.jpg",     IsActive=true, Stock=40, Description="Nồi cơm điện Toshiba 1.2L – thiết kế nhỏ gọn." },
            new() { CategoryId=CatId("Nồi cơm điện"), Name="Nồi cơm điện Panasonic 1.8L", Price=1790000, ImageUrl="sản phẩm nồi cơm điện/nồi cơm 3.jpg",     IsActive=true, Stock=35, Description="Nồi cơm điện Panasonic 1.8L – lòng nồi chống dính cao cấp." },
            new() { CategoryId=CatId("Nồi cơm điện"), Name="Nồi cơm điện Sunhouse 1.5L",  Price=990000,  ImageUrl="sản phẩm nồi cơm điện/nồi cơm 4.jpg",     IsActive=true, Stock=60, Description="Nồi cơm điện Sunhouse 1.5L – giá tốt, chất lượng cao." },
            new() { CategoryId=CatId("Nồi cơm điện"), Name="Nồi cơm điện Kangaroo 2.0L",  Price=1690000, ImageUrl="sản phẩm nồi cơm điện/nồi cơm 5.jpg",     IsActive=true, Stock=45, Description="Nồi cơm điện Kangaroo 2.0L – phù hợp gia đình đông người." },

            // Quạt điện
            new() { CategoryId=CatId("Quạt điện"), Name="Quạt cây Kangaroo KG723",         Price=590000,  ImageUrl="sản phẩm quạt điện/quạt 1.png",           IsActive=true, Stock=80, Description="Quạt cây Kangaroo KG723 – 3 tốc độ, hẹn giờ." },
            new() { CategoryId=CatId("Quạt điện"), Name="Quạt cây Sunhouse SHD",            Price=650000,  ImageUrl="sản phẩm quạt điện/quạt 2.png",           IsActive=true, Stock=70, Description="Quạt cây Sunhouse SHD – quay đầu 90 độ tự động." },
            new() { CategoryId=CatId("Quạt điện"), Name="Quạt treo tường Panasonic",        Price=890000,  ImageUrl="sản phẩm quạt điện/quạt 3.jpg",           IsActive=true, Stock=30, Description="Quạt treo tường Panasonic – tiết kiệm điện." },
            new() { CategoryId=CatId("Quạt điện"), Name="Quạt hơi nước Kangaroo",           Price=1290000, ImageUrl="sản phẩm quạt điện/quạt 4.jpg",           IsActive=true, Stock=25, Description="Quạt hơi nước Kangaroo – làm mát hiệu quả bằng nước." },
            new() { CategoryId=CatId("Quạt điện"), Name="Quạt điều hòa Sunhouse",           Price=1590000, ImageUrl="sản phẩm quạt điện/quạt 5.jpg",           IsActive=true, Stock=20, Description="Quạt điều hòa Sunhouse – mát như điều hoà, giá rẻ hơn." },
            new() { CategoryId=CatId("Quạt điện"), Name="Quạt mini USB",                    Price=290000,  ImageUrl="sản phẩm quạt điện/quạt 7.jpg",           IsActive=true, Stock=100, Description="Quạt mini USB – nhỏ gọn, dùng cho bàn làm việc." },

            // Máy lọc nước
            new() { CategoryId=CatId("Máy lọc nước"), Name="Máy lọc nước Kangaroo KG11A16", Price=3590000, ImageUrl="sản phẩm máy lọc nước/máy lọc nước 1.jpg", IsActive=true, Stock=20, Description="Lọc nước RO 9 lõi, dung tích bình chứa 10L." },
            new() { CategoryId=CatId("Máy lọc nước"), Name="Máy lọc nước RO Karofi",        Price=4990000, ImageUrl="sản phẩm máy lọc nước/máy lọc nước 2.jpg", IsActive=true, Stock=15, Description="Công nghệ RO cao cấp, loại bỏ 99% vi khuẩn." },
            new() { CategoryId=CatId("Máy lọc nước"), Name="Máy lọc nước Nano Sunhouse",    Price=2590000, ImageUrl="sản phẩm máy lọc nước/máy lọc nước 3.jpg", IsActive=true, Stock=25, Description="Công nghệ nano lọc sạch, tiết kiệm điện." },
            new() { CategoryId=CatId("Máy lọc nước"), Name="Máy lọc nước A.O.Smith",        Price=6990000, ImageUrl="sản phẩm máy lọc nước/máy lọc nước 4.jpg", IsActive=true, Stock=10, Description="Thương hiệu Mỹ – chất lượng vượt trội." },

            // Máy hút bụi
            new() { CategoryId=CatId("Máy hút bụi"), Name="Robot hút bụi Xiaomi E5",        Price=1499000, ImageUrl="sản phâm về máy hút bụi/máy hút bụi 1.jpg", IsActive=true, Stock=30, Description="Robot hút bụi tự động, lập bản đồ thông minh." },
            new() { CategoryId=CatId("Máy hút bụi"), Name="Máy hút bụi cầm tay Panasonic", Price=1290000, ImageUrl="sản phâm về máy hút bụi/máy hút bụi 2.png", IsActive=true, Stock=40, Description="Cầm tay gọn nhẹ, hút mạnh." },
            new() { CategoryId=CatId("Máy hút bụi"), Name="Robot hút bụi Ecovacs",          Price=3990000, ImageUrl="sản phâm về máy hút bụi/máy hút bụi 3.jpg", IsActive=true, Stock=20, Description="Lau nhà kết hợp hút bụi, điều khiển qua app." },
            new() { CategoryId=CatId("Máy hút bụi"), Name="Máy hút bụi không dây Dyson",   Price=8990000, ImageUrl="sản phâm về máy hút bụi/máy hút bụi 6.jpg", IsActive=true, Stock=10, Description="Dyson V11 – hút mạnh nhất, pin 60 phút." },

            // Tủ Lạnh
            new() { CategoryId=CatId("Tủ Lạnh"), Name="Tủ lạnh Samsung Inverter 150L",      Price=5990000,  ImageUrl="icon nha xanh.png", IsActive=true, Stock=15, Description="Samsung Inverter – tiết kiệm điện tối ưu." },
            new() { CategoryId=CatId("Tủ Lạnh"), Name="Tủ lạnh LG Side by Side 500L",       Price=15990000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=5,  Description="LG Side by Side – sang trọng, dung tích lớn." },

            // Máy Giặt
            new() { CategoryId=CatId("Máy Giặt"), Name="Máy giặt Samsung Inverter 8kg",     Price=8990000,  ImageUrl="icon nha xanh.png", IsActive=true, Stock=20, Description="Samsung – giặt sạch, tiết kiệm điện nước." },
            new() { CategoryId=CatId("Máy Giặt"), Name="Máy giặt LG TurboWash 9kg",         Price=10990000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=15, Description="LG TurboWash – giặt nhanh hơn 30% so với thường." },

            // Điều Hòa
            new() { CategoryId=CatId("Điều Hòa"), Name="Điều hòa Daikin Inverter 1HP",      Price=8990000,  ImageUrl="icon nha xanh.png", IsActive=true, Stock=10, Description="Daikin Inverter – tiêu chuẩn Nhật Bản, bền bỉ." },
            new() { CategoryId=CatId("Điều Hòa"), Name="Điều hòa Panasonic 1.5HP",          Price=10990000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=8,  Description="Panasonic – làm lạnh nhanh, kháng khuẩn." },

            // TiVi
            new() { CategoryId=CatId("TiVi"), Name="Smart TV Samsung 43 inch",               Price=8990000,  ImageUrl="icon nha xanh.png", IsActive=true, Stock=20, Description="Samsung 4K QLED – màu sắc sống động." },
            new() { CategoryId=CatId("TiVi"), Name="Smart TV Sony 55 inch",                  Price=15990000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=10, Description="Sony 4K OLED – hình ảnh chuẩn rạp phim." },

            // Bình Đun Siêu Tốc
            new() { CategoryId=CatId("Bình Đun Siêu Tốc"), Name="Bình đun siêu tốc Kangaroo 1.7L", Price=490000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=60, Description="Sôi nhanh, tự ngắt điện an toàn." },
            new() { CategoryId=CatId("Bình Đun Siêu Tốc"), Name="Bình đun siêu tốc Philips 1.7L",  Price=590000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=50, Description="Philips – thương hiệu uy tín, bền đẹp." },

            // Bếp Từ
            new() { CategoryId=CatId("Bếp Từ"), Name="Bếp từ đơn Kangaroo KG36",            Price=1990000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=30, Description="Bếp từ đơn, 2000W, an toàn cho trẻ em." },
            new() { CategoryId=CatId("Bếp Từ"), Name="Bếp từ đôi Electrolux",               Price=3990000, ImageUrl="icon nha xanh.png", IsActive=true, Stock=20, Description="Bếp từ đôi cao cấp, cảm ứng chính xác." },
        };

        foreach (var p in products)
        {
            p.CreatedAt = DateTime.UtcNow;
        }

        db.Products.AddRange(products);
        db.SaveChanges();
        Console.WriteLine($"✅ Đã seed {products.Count} sản phẩm.");
    }
}
