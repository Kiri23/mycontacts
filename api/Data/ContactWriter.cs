using Api.Dtos;
using Api.Models;
using Api.Time;

namespace Api.Data;

public static class ContactWriter
{
    public static void Apply(ContactInput input, Contact contact, string userName)
    {
        contact.Name = input.Name!.Trim();
        contact.Phone = input.Phone!;
        contact.Fax = EmptyToNull(input.Fax);
        contact.Email = EmptyToNull(input.Email);
        contact.Notes = string.IsNullOrEmpty(input.Notes) ? null : input.Notes;
        contact.LastUpdateDate = PuertoRicoClock.Now();
        contact.LastUpdateUserName = userName;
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
}
