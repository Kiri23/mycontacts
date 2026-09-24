using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Time;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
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

    [HttpGet("contacts/{id:int}")]
    public async Task<ActionResult<ContactDetail>> Get(int id)
    {
        ContactDetail? contact = await FindDetail(id);

        if (contact == null)
        {
            return NotFound();
        }

        return contact;
    }

    [HttpPost("contacts")]
    public async Task<ActionResult<ContactDetail>> Create(ContactInput input)
    {
        Contact contact = new Contact();
        ApplyInput(input, contact);

        _db.Contacts.Add(contact);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException failure) when (IsDuplicateName(failure))
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "A contact with that name already exists.");
        }

        ContactDetail? created = await FindDetail(contact.ContactID);

        return CreatedAtAction(nameof(Get), new { id = contact.ContactID }, created);
    }

    [HttpPut("contacts/{id:int}")]
    public async Task<ActionResult<ContactDetail>> Update(int id, ContactInput input)
    {
        Contact? contact = await _db.Contacts.FindAsync(id);

        if (contact == null)
        {
            return NotFound();
        }

        ApplyInput(input, contact);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException failure) when (IsDuplicateName(failure))
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, detail: "A contact with that name already exists.");
        }

        ContactDetail? updated = await FindDetail(id);

        return updated!;
    }

    private void ApplyInput(ContactInput input, Contact contact)
    {
        contact.Name = input.Name!.Trim();
        contact.Phone = input.Phone!;
        contact.Fax = EmptyToNull(input.Fax);
        contact.Email = EmptyToNull(input.Email);
        contact.Notes = string.IsNullOrEmpty(input.Notes) ? null : input.Notes;
        contact.LastUpdateDate = PuertoRicoClock.Now();
        contact.LastUpdateUserName = User.Identity!.Name!;
    }

    private async Task<ContactDetail?> FindDetail(int id)
    {
        return await _db.Contacts
            .Where(c => c.ContactID == id)
            .Select(c => new ContactDetail
            {
                ContactID = c.ContactID,
                Name = c.Name,
                Phone = c.Phone,
                Fax = c.Fax,
                Email = c.Email,
                Notes = c.Notes,
                LastUpdateDate = c.LastUpdateDate,
                LastUpdateUserName = c.LastUpdateUserName
            })
            .FirstOrDefaultAsync();
    }

    private static string? EmptyToNull(string? value)
    {
        if (value == null)
        {
            return null;
        }

        string trimmed = value.Trim();
        if (trimmed.Length == 0)
        {
            return null;
        }

        return trimmed;
    }

    private static bool IsDuplicateName(DbUpdateException failure)
    {
        SqlException? sqlFailure = failure.InnerException as SqlException;
        if (sqlFailure == null)
        {
            return false;
        }

        bool isUniqueViolation = sqlFailure.Number == 2601 || sqlFailure.Number == 2627;
        return isUniqueViolation && sqlFailure.Message.Contains("IX_Contacts_Name");
    }
}
