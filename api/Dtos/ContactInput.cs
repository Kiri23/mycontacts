using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class ContactInput
{
    [Required(ErrorMessage = "Name is Required!")]
    [MaxLength(50, ErrorMessage = "Name must be 50 characters or less.")]
    public string? Name { get; set; }

    [Required(ErrorMessage = "Phone is Required!")]
    [RegularExpression(@"^[0-9]{10}$", ErrorMessage = "Phone must be 10 digits.")]
    public string? Phone { get; set; }

    [RegularExpression(@"^[0-9]{10}$", ErrorMessage = "Fax must be 10 digits.")]
    public string? Fax { get; set; }

    [MaxLength(50, ErrorMessage = "Email must be 50 characters or less.")]
    [RegularExpression(@"^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$", ErrorMessage = "Email is not valid.")]
    public string? Email { get; set; }

    public string? Notes { get; set; }
}
