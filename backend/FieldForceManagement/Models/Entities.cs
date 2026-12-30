
namespace FieldForceManagement.Models;

public class User
{
    public int UserId { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string? Phone { get; set; }
    public string Role { get; set; } = "";
    public bool IsActive { get; set; }
    public bool IsOnDuty { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Customer
{
    public int CustomerId { get; set; }
    public string Name { get; set; } = "";
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Site
{
    public int SiteId { get; set; }
    public int CustomerId { get; set; }
    public string SiteName { get; set; } = "";
    public string Address { get; set; } = "";
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Job
{
    public int JobId { get; set; }
    public int SiteId { get; set; }
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public int? AssignedTo { get; set; }
    public int CreatedBy { get; set; }
    public DateTime ScheduledStart { get; set; }
    public DateTime ScheduledEnd { get; set; }
    public string Priority { get; set; } = "MEDIUM";
    public string Status { get; set; } = "CREATED";
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public string? SiteName { get; set; }
    public string? SiteAddress { get; set; }
    public string? CustomerName { get; set; }
    public string? AssignedStaffName { get; set; }
    public string? CreatedByName { get; set; }
}
