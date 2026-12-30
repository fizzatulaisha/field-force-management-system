
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/location")]
[Authorize]
public class LocationController : ControllerBase
{
    private readonly LocationPingRepository _locationRepository;

    public LocationController(
        LocationPingRepository locationRepository)
    {
        _locationRepository = locationRepository;
    }

    // Submit staff location
    [HttpPost]
    public async Task<IActionResult> SubmitLocation(
        [FromBody] LocationPing ping)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(claim, out var callerId)) return Unauthorized();
        if (!User.IsInRole("FIELD_STAFF") || ping.UserId != callerId) return Forbid();

        if (ping.Latitude < -90 || ping.Latitude > 90)
        {
            return BadRequest("Invalid latitude.");
        }

        if (ping.Longitude < -180 || ping.Longitude > 180)
        {
            return BadRequest("Invalid longitude.");
        }

        if (ping.RecordedAt == default)
        {
            return BadRequest("Recorded time is required.");
        }

        bool saved = await _locationRepository.AddAsync(ping);

        if (!saved)
        {
            return BadRequest(
                "Location not saved. Staff member may be off-duty or does not exist.");
        }

        return Ok("Location submitted successfully.");
    }

    // Get latest location of a staff member
    [HttpGet("{userId}/latest")]
    public async Task<IActionResult> GetLatestLocation(int userId)
    {
        if (!(User.IsInRole("ADMIN") || User.IsInRole("PLANNER"))) return Forbid();
        if (userId <= 0)
        {
            return BadRequest("Invalid user ID.");
        }

        var location =
            await _locationRepository.GetLatestByUserIdAsync(userId);

        if (location == null)
        {
            return NotFound(
                "No location found for this on-duty staff member.");
        }

        return Ok(location);
    }
}
