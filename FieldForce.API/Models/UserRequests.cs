
using System.ComponentModel.DataAnnotations;

namespace FieldForceManagement.Models;

public class CreateUserRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = "";

    [Required, EmailAddress, StringLength(150)]
    public string Email { get; set; } = "";

    [Required, MinLength(8)]
    public string Password { get; set; } = "";

    [Required]
    public string Role { get; set; } = "FIELD_STAFF";

    [Phone, StringLength(20)]
    public string? Phone { get; set; }
}

public class UpdateUserRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = "";

    [Phone, StringLength(20)]
    public string? Phone { get; set; }
}
