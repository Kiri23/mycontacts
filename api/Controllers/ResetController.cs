using Api.Data;
using Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Api.Controllers;

[ApiController]
[Route("api")]
public class ResetController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _environment;

    public ResetController(AppDbContext db, IWebHostEnvironment environment)
    {
        _db = db;
        _environment = environment;
    }

    [HttpPost("reset")]
    public async Task<IActionResult> Reset()
    {
        List<Contact> contacts = Seed.ReadContacts(_environment.ContentRootPath);

        await _db.Database.ExecuteSqlRawAsync("TRUNCATE TABLE Contacts");

        foreach (Contact contact in contacts)
        {
            _db.Contacts.Add(contact);
            await _db.SaveChangesAsync();
        }

        return Ok(new { contacts = contacts.Count });
    }
}
