
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Authorize]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly DashboardRepository _dashboardRepository;

    public DashboardController(DashboardRepository dashboardRepository)
    {
        _dashboardRepository = dashboardRepository;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetDashboardStats()
    {
        var stats = await _dashboardRepository.GetDashboardStatsAsync();

        return Ok(stats);
    }
}
