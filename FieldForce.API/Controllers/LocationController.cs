
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using FieldForceManagement.Models;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/location")]
public class LocationController : ControllerBase
{
    private readonly LocationPingRepository _locationRepository;
    private readonly UserRepository _userRepository;

    public LocationController(
        LocationPingRepository locationRepository,
        UserRepository userRepository)
    {
        _locationRepository = locationRepository;
        _userRepository = userRepository;
    }

    // Read the authenticated field staff member's persisted duty status
    [Authorize(Roles = "FIELD_STAFF")]
    [HttpGet("duty")]
    public async Task<IActionResult> GetDuty()
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!int.TryParse(userIdValue, out int userId) || userId <= 0)
            return Unauthorized(new { message = "Invalid user identity." });

        var user = await _userRepository.Get(userId);

        if (user is null || !user.IsActive || user.Role != "FIELD_STAFF")
            return Unauthorized(new { message = "Active field staff account not found." });

        return Ok(new { userId, onDuty = user.IsOnDuty });
    }

    // Change logged-in field staff duty status
    [Authorize(Roles = "FIELD_STAFF")]
    [HttpPut("duty")]
    public async Task<IActionResult> SetDuty(
        [FromBody] DutyRequest request)
    {
        var userIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(userIdValue, out int userId) || userId <= 0)
        {
            return Unauthorized(new
            {
                message = "Invalid user identity."
            });
        }

        bool updated = await _userRepository.SetDutyStatus(
            userId,
            request.OnDuty
        );

        if (!updated)
        {
            return BadRequest(new
            {
                message = "Could not update duty status."
            });
        }

        return Ok(new
        {
            message = request.OnDuty
                ? "You are now on duty."
                : "You are now off duty.",
            userId,
            onDuty = request.OnDuty
        });
    }

    // Submit staff location
    [Authorize(Roles = "FIELD_STAFF")]
    [HttpPost]
    public async Task<IActionResult> SubmitLocation(
        [FromBody] LocationPing ping)
    {
        var userIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(userIdValue, out int userId))
        {
            return Unauthorized();
        }

        // Use authenticated user's ID, not a client-supplied ID.
        ping.UserId = userId;

        if (ping.Latitude < -90 || ping.Latitude > 90)
        {
            return BadRequest(new { message = "Invalid latitude." });
        }

        if (ping.Longitude < -180 || ping.Longitude > 180)
        {
            return BadRequest(new { message = "Invalid longitude." });
        }

        if (ping.RecordedAt == default)
        {
            return BadRequest(new { message = "Recorded time is required." });
        }

        bool saved = await _locationRepository.AddAsync(ping);

        if (!saved)
        {
            return BadRequest(new { message = "Location not saved. Staff member may be off-duty or does not exist." });
        }

        return Ok(new { message = "Location submitted successfully." });
    }

    // Get latest location of a staff member
    [Authorize]
    [HttpGet("{userId}/latest")]
    public async Task<IActionResult> GetLatestLocation(int userId)
    {
        if (userId <= 0)
        {
            return BadRequest("Invalid user ID.");
        }

        var location =
            await _locationRepository.GetLatestByUserIdAsync(userId);

        if (location == null)
        {
            return NotFound(new { message = "No location found for this on-duty staff member." });
        }

        return Ok(location);
    }
}

// Request model for duty status
public class DutyRequest
{
    public bool OnDuty { get; set; }
}
