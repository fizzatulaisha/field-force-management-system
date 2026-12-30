namespace FieldForceManagement.Models;

public class Site
{
    public int SiteId { get; set; }
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = "";
    public string SiteName { get; set; } = "";
    public string Address { get; set; } = "";
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
