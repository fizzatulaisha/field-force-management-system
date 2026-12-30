
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using FieldForceManagement.Repositories;

namespace FieldForceManagement.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize(Roles = "ADMIN,PLANNER")]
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
