
using System.ComponentModel.DataAnnotations;

namespace FieldForceManagement.Models;

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = "";

    [Required, MinLength(8)]
    public string Password { get; set; } = "";
}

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

public class CreateCustomerRequest
{
    [Required, StringLength(150, MinimumLength = 2)]
    public string Name { get; set; } = "";

    [EmailAddress, StringLength(150)]
    public string? Email { get; set; }

    [Phone, StringLength(20)]
    public string? Phone { get; set; }

    [StringLength(500)]
    public string? Address { get; set; }
}

public class UpdateCustomerRequest : CreateCustomerRequest
{
}

public class CreateSiteRequest
{
    [Range(1, int.MaxValue)]
    public int CustomerId { get; set; }

    [Required, StringLength(150)]
    public string SiteName { get; set; } = "";

    [Required, StringLength(500)]
    public string Address { get; set; } = "";

    [Range(typeof(decimal), "-90", "90")]
    public decimal? Latitude { get; set; }

    [Range(typeof(decimal), "-180", "180")]
    public decimal? Longitude { get; set; }
}

public class UpdateSiteRequest : CreateSiteRequest
{
}

public class CreateJobRequest
{
    [Range(1, int.MaxValue)]
    public int SiteId { get; set; }

    [Required, StringLength(150)]
    public string Title { get; set; } = "";

    public string? Description { get; set; }

    public int? AssignedTo { get; set; }

    [Required]
    public DateTime ScheduledStart { get; set; }

    [Required]
    public DateTime ScheduledEnd { get; set; }

    [Required]
    public string Priority { get; set; } = "MEDIUM";
}

public class AssignJobRequest
{
    [Range(1, int.MaxValue)]
    public int UserId { get; set; }
}
