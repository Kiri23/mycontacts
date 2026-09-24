namespace Api.Dtos;

public class ContactDetail : ContactRow
{
    public string? Notes { get; set; }
    public string LastUpdateUserName { get; set; } = string.Empty;
}
