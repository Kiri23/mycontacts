using System.Security.Claims;
using Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers;

[ApiController]
[Route("api")]
public class AuthController : ControllerBase
{
    private const int UsernameMaxLength = 20;

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        string username = (request.Username ?? string.Empty).Trim();

        if (username.Length == 0)
        {
            return BadRequest(new { error = "Username is Required!" });
        }

        if (username.Length > UsernameMaxLength)
        {
            return BadRequest(new { error = $"Username must be {UsernameMaxLength} characters or less." });
        }

        var claims = new List<Claim> { new Claim(ClaimTypes.Name, username) };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        var user = new ClaimsPrincipal(identity);

        await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, user);

        return Ok(new { username });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }

    [HttpGet("me")]
    public IActionResult Me()
    {
        return Ok(new { username = User.Identity!.Name });
    }
}
