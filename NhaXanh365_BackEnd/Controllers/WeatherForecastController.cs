using Microsoft.AspNetCore.Mvc;

namespace NhaXanh365_BackEnd.Controllers;

// Controller mẫu của template không còn cần thiết cho API chính,
// nhưng giữ lại một endpoint đơn giản để test nhanh API nếu muốn.
[ApiController]
[Route("api/[controller]")]
public class WeatherForecastController : ControllerBase
{
    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new { message = "NhaXanh365_BackEnd is running." });
    }
}

