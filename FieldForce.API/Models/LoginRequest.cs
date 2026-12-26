using System.ComponentModel.DataAnnotations;

namespace FieldForceManagement.Models;

public record LoginRequest(
    [property: Required, EmailAddress] string Email,
    [property: Required, MinLength(8)] string Password);