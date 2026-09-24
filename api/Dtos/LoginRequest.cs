using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class LoginRequest
{
    [Required(ErrorMessage = "Username is Required!")]
    [MaxLength(20, ErrorMessage = "Username must be 20 characters or less.")]
    public string? Username { get; set; }
}
