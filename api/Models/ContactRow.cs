namespace Api.Models;

public class ContactRow
{
    public int ContactID { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Fax { get; set; }
    public string? Email { get; set; }
    public DateTime LastUpdateDate { get; set; }
}
