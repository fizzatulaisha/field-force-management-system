
using System.ComponentModel.DataAnnotations;

namespace FieldForceManagement.Models;

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required, MinLength(8)] string Password
);
