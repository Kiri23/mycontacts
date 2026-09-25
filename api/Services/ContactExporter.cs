using System.Text;
using System.Xml;
using System.Xml.Linq;
using Api.Data;
using Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class ContactExporter
{
    private readonly AppDbContext _db;

    public ContactExporter(AppDbContext db)
    {
        _db = db;
    }

    public async Task<byte[]> ExportAsync()
    {
        List<Contact> contacts = await _db.Contacts
            .OrderBy(c => c.ContactID)
            .ToListAsync();

        XElement root = new XElement("Contacts");

        foreach (Contact contact in contacts)
        {
            root.Add(ToElement(contact));
        }

        XDocument document = new XDocument(root);

        XmlWriterSettings settings = new XmlWriterSettings();
        settings.Encoding = new UTF8Encoding(false);
        settings.Indent = true;

        using MemoryStream output = new MemoryStream();

        using (XmlWriter writer = XmlWriter.Create(output, settings))
        {
            document.Save(writer);
        }

        return output.ToArray();
    }

    private static XElement ToElement(Contact contact)
    {
        XElement element = new XElement("Contact");

        element.Add(new XElement("ContactID", contact.ContactID));
        element.Add(new XElement("Name", contact.Name));
        element.Add(new XElement("Phone", contact.Phone));

        if (contact.Fax != null)
        {
            element.Add(new XElement("Fax", contact.Fax));
        }

        if (contact.Email != null)
        {
            element.Add(new XElement("eMail", contact.Email));
        }

        if (contact.Notes != null)
        {
            element.Add(new XElement("Notes", contact.Notes));
        }

        element.Add(new XElement("LastUpdateDate", contact.LastUpdateDate));
        element.Add(new XElement("LastUpdateUserName", contact.LastUpdateUserName));

        return element;
    }
}
