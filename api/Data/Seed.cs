using System.Text.Json;
using Api.Models;

namespace Api.Data;

public static class Seed
{
    public static List<Contact> ReadContacts(string contentRootPath)
    {
        string path = Path.Combine(contentRootPath, "contracts", "seed.json");
        string json = File.ReadAllText(path);

        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        List<Contact> contacts = JsonSerializer.Deserialize<List<Contact>>(json, options) ?? new List<Contact>();

        foreach (Contact contact in contacts)
        {
            contact.ContactID = 0;
        }

        return contacts;
    }
}
