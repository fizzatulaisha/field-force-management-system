
using FieldForceManagement.Services;
using FieldForceManagement.Data;
using FieldForceManagement.Repositories;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddScoped<JobQueryRepository>();
builder.Services.AddScoped<DashboardRepository>();
builder.Services.AddScoped<JobAssignmentRepository>();
builder.Services.AddScoped<LocationPingRepository>();
builder.Services.AddScoped<JobReportRepository>();
builder.Services.AddScoped<JobStatusService>();
builder.Services.AddScoped<DbConnectionFactory>();
builder.Services.AddScoped<JobStatusHistoryRepository>();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "FieldForce API V1");
    });
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
