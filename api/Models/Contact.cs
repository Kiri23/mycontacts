using System.ComponentModel.DataAnnotations;

namespace Api.Models;

public class Contact
{
    public int ContactID { get; set; }

    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(10)]
    public string Phone { get; set; } = string.Empty;

    [MaxLength(10)]
    public string? Fax { get; set; }

    [MaxLength(50)]
    public string? Email { get; set; }

    public string? Notes { get; set; }

    [Required]
    public DateTime LastUpdateDate { get; set; }

    [Required]
    [MaxLength(20)]
    public string LastUpdateUserName { get; set; } = string.Empty;
}
