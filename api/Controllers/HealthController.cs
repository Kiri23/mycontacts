using Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("health")]
public class HealthController : ControllerBase
{
    private readonly AppDbContext _db;

    public HealthController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public IActionResult Live()
    {
        return Ok(new { status = "alive" });
    }

    [HttpGet("ready")]
    public async Task<IActionResult> Ready()
    {
        bool databaseIsReachable = await _db.Database.CanConnectAsync();

        if (!databaseIsReachable)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { status = "not ready", database = "unreachable" });
        }

        return Ok(new { status = "ready", database = "reachable" });
    }
}
