using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Api.Data;
using Api.Dtos;
using Api.Models;
using CsvHelper;
using CsvHelper.Configuration;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class ContactImporter
{
    private readonly AppDbContext _db;

    public ContactImporter(AppDbContext db)
    {
        _db = db;
    }

    public async Task<ImportResult> ImportAsync(Stream csv, string userName)
    {
        ImportResult result = new ImportResult();
        HashSet<string> acceptedNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        List<CsvRow> rows = ReadRows(csv);

        foreach (CsvRow row in rows)
        {
            ContactInput input = row.Input;
            string name = (input.Name ?? string.Empty).Trim();

            List<string> reasons = Validate(input);

            if (reasons.Count == 0 && acceptedNames.Contains(name))
            {
                reasons.Add("Name is repeated in the file.");
            }

            if (reasons.Count > 0)
            {
                ImportFailure failure = new ImportFailure();
                failure.Row = row.Line;
                failure.Name = name;
                failure.Reasons = reasons;
                result.Failed.Add(failure);
                continue;
            }

            acceptedNames.Add(name);

            Contact? contact = await _db.Contacts.FirstOrDefaultAsync(c => c.Name == name);

            if (contact == null)
            {
                contact = new Contact();
                _db.Contacts.Add(contact);
                result.Added++;
            }
            else
            {
                result.Updated++;
            }

            ContactWriter.Apply(input, contact, userName);
        }

        await _db.SaveChangesAsync();

        return result;
    }

    private static List<CsvRow> ReadRows(Stream csv)
    {
        CsvConfiguration configuration = new CsvConfiguration(CultureInfo.InvariantCulture);
        configuration.PrepareHeaderForMatch = args => args.Header.Trim().ToLowerInvariant();
        configuration.HeaderValidated = null;
        configuration.MissingFieldFound = null;

        List<CsvRow> rows = new List<CsvRow>();

        using StreamReader reader = new StreamReader(csv);
        using CsvReader csvReader = new CsvReader(reader, configuration);

        csvReader.Read();
        csvReader.ReadHeader();

        while (csvReader.Read())
        {
            CsvRow row = new CsvRow();
            row.Line = csvReader.Parser.Row;
            row.Input = csvReader.GetRecord<ContactInput>();
            rows.Add(row);
        }

        return rows;
    }

    private static List<string> Validate(ContactInput input)
    {
        List<ValidationResult> results = new List<ValidationResult>();
        ValidationContext context = new ValidationContext(input);

        Validator.TryValidateObject(input, context, results, true);

        List<string> reasons = new List<string>();
        foreach (ValidationResult validationResult in results)
        {
            reasons.Add(validationResult.ErrorMessage ?? "Invalid value.");
        }

        return reasons;
    }

    private class CsvRow
    {
        public int Line { get; set; }
        public ContactInput Input { get; set; } = new ContactInput();
    }
}
