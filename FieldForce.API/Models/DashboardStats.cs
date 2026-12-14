
namespace FieldForceManagement.Models;

public class DashboardStats
{
    public int TotalJobs { get; set; }
    public int CreatedJobs { get; set; }
    public int AssignedJobs { get; set; }
    public int StartedJobs { get; set; }
    public int CompletedJobs { get; set; }
    public int FailedJobs { get; set; }
    public int ActiveFieldStaff { get; set; }
}
