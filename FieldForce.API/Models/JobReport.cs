
namespace FieldForceManagement.Models;

public class JobReport
{
    public int ReportId { get; set; }

    public int JobId { get; set; }

    public int SubmittedBy { get; set; }

    public string? Notes { get; set; }

    public string? PhotoUrl { get; set; }

    public string? SignatureUrl { get; set; }

    public DateTime SubmittedAt { get; set; }
}
