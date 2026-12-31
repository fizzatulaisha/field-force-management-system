
namespace FieldForceManagement.Models;

public class JobScheduleItem
{
    public int JobId { get; set; }

    public int SiteId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int? AssignedTo { get; set; }

    public DateTime ScheduledStart { get; set; }

    public DateTime ScheduledEnd { get; set; }

    public string Priority { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public string? CustomerName { get; set; }

    public string? SiteAddress { get; set; }

    public string? ContactName { get; set; }

    public string? ContactPhone { get; set; }

    public string? TimeSlot { get; set; }
}
