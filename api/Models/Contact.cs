namespace Api.Models;

public class Contact
{
    public int ContactID { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string? Fax { get; set; }

    public string? Email { get; set; }

    public string? Notes { get; set; }

    public DateTime LastUpdateDate { get; set; }

    public string LastUpdateUserName { get; set; } = string.Empty;
}
