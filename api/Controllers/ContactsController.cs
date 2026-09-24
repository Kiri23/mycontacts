using Api.Data;
using Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Api.Controllers;

[ApiController]
[Route("api")]
public class ContactsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ContactsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("contacts")]
    public async Task<List<ContactRow>> List([FromQuery] string? filter)
    {
        string trimmedFilter = (filter ?? string.Empty).Trim();

        IQueryable<Contact> query = _db.Contacts;

        if (trimmedFilter != string.Empty)
        {
            query = query.Where(c => c.Name.Contains(trimmedFilter));
        }

        List<ContactRow> rows = await query
            .OrderBy(c => c.Name)
            .Select(c => new ContactRow
            {
                ContactID = c.ContactID,
                Name = c.Name,
                Phone = c.Phone,
                Fax = c.Fax,
                Email = c.Email,
                LastUpdateDate = c.LastUpdateDate
            })
            .ToListAsync();

        return rows;
    }
}
