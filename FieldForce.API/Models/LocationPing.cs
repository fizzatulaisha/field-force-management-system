
namespace FieldForceManagement.Models;

public class LocationPing
{
    public long PingId { get; set; }

    public int UserId { get; set; }

    public decimal Latitude { get; set; }

    public decimal Longitude { get; set; }

    public DateTime RecordedAt { get; set; }

    public DateTime ReceivedAt { get; set; }
}
