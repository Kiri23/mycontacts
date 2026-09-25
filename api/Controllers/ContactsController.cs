using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services;
using CsvHelper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Api.Controllers;

[ApiController]
[Route("api")]
public class ContactsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ContactImporter _importer;

    public ContactsController(AppDbContext db, ContactImporter importer)
    {
        _db = db;
        _importer = importer;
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

    [HttpGet("contacts/export")]
    public async Task<FileContentResult> Export([FromServices] ContactExporter exporter)
    {
        byte[] xml = await exporter.ExportAsync();

        return File(xml, "application/xml", "contacts.xml");
    }

    [HttpPost("contacts")]
    public async Task<ActionResult<ContactDetail>> Create(ContactInput input)
    {
        Contact contact = new Contact();
        ContactWriter.Apply(input, contact, User.Identity!.Name!);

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

        ContactWriter.Apply(input, contact, User.Identity!.Name!);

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

    [HttpPost("contacts/import")]
    public async Task<ActionResult<ImportResult>> Import(IFormFile file)
    {
        using Stream csv = file.OpenReadStream();

        try
        {
            return await _importer.ImportAsync(csv, User.Identity!.Name!);
        }
        catch (CsvHelperException)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, detail: "The file is not a valid CSV.");
        }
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
