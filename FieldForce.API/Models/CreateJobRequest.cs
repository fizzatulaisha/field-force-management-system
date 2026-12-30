using System.ComponentModel.DataAnnotations;

namespace FieldForceManagement.Models;

public class CreateJobRequest
{
    [Range(1, int.MaxValue)]
    public int SiteId { get; set; }

    [Required, StringLength(150, MinimumLength = 2)]
    public string Title { get; set; } = "";

    public string? Description { get; set; }

    [Range(1, int.MaxValue)]
    public int? AssignedTo { get; set; }

    public DateTime ScheduledStart { get; set; }

    public DateTime ScheduledEnd { get; set; }

    [Required]
    public string Priority { get; set; } = "MEDIUM";
}