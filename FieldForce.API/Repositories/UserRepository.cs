using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class UserRepository(DbConnectionFactory factory)
{
    public async Task<User?> ByEmail(string email)
    {
        using var db = factory.CreateConnection();

        return await db.QuerySingleOrDefaultAsync<User>(
            @"SELECT 
                user_id AS UserId,
                full_name AS FullName,
                email AS Email,
                password_hash AS PasswordHash,
                phone AS Phone,
                role AS Role,
                is_active AS IsActive,
                is_on_duty AS IsOnDuty,
                created_at AS CreatedAt,
                updated_at AS UpdatedAt
              FROM users
              WHERE email = @email",
            new { email });
    }
}