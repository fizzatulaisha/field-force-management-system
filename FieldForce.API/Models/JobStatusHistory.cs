
namespace FieldForceManagement.Models;

public class JobStatusHistory
{
    public int HistoryId { get; set; }

    public int JobId { get; set; }

    public string? OldStatus { get; set; }

    public string NewStatus { get; set; } = string.Empty;

    public int ChangedBy { get; set; }

    public string? ChangeReason { get; set; }

    public DateTime ChangedAt { get; set; }
}
