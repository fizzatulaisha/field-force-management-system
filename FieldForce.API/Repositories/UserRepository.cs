
using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class UserRepository(DbConnectionFactory factory)
{
    public async Task<IEnumerable<User>> GetAll()
    {
        using var db = factory.CreateConnection();

        return await db.QueryAsync<User>(
            @"SELECT
                user_id AS UserId,
                full_name AS FullName,
                email AS Email,
                phone AS Phone,
                role AS Role,
                is_active AS IsActive,
                is_on_duty AS IsOnDuty,
                created_at AS CreatedAt,
                updated_at AS UpdatedAt
              FROM users
              WHERE is_active = 1");
    }

    public async Task<User?> Get(int id)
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
              WHERE user_id = @id",
            new { id });
    }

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

    public async Task<int> Create(User user)
    {
        using var db = factory.CreateConnection();

        return await db.ExecuteScalarAsync<int>(
            @"INSERT INTO users
                (full_name, email, password_hash, phone, role,
                 is_active, is_on_duty, created_at, updated_at)
              VALUES
                (@FullName, @Email, @PasswordHash, @Phone, @Role,
                 1, 0, UTC_TIMESTAMP(), UTC_TIMESTAMP());
              SELECT LAST_INSERT_ID();",
            user);
    }

    public async Task<bool> Update(int id, UpdateUserRequest request)
    {
        using var db = factory.CreateConnection();

        return await db.ExecuteAsync(
            @"UPDATE users
              SET full_name = @FullName,
                  phone = @Phone,
                  updated_at = UTC_TIMESTAMP()
              WHERE user_id = @id AND is_active = 1",
            new
            {
                id,
                request.FullName,
                request.Phone
            }) == 1;
    }

    public async Task<bool> Deactivate(int id)
    {
        using var db = factory.CreateConnection();

        return await db.ExecuteAsync(
            @"UPDATE users
              SET is_active = 0,
                  is_on_duty = 0,
                  updated_at = UTC_TIMESTAMP()
              WHERE user_id = @id",
            new { id }) == 1;
    }

    // Change field staff duty status
    public async Task<bool> SetDutyStatus(int userId, bool onDuty)
    {
        using var db = factory.CreateConnection();

        return await db.ExecuteAsync(
            @"UPDATE users
              SET is_on_duty = @onDuty,
                  updated_at = UTC_TIMESTAMP()
              WHERE user_id = @userId
                AND role = 'FIELD_STAFF'
                AND is_active = 1",
            new { userId, onDuty }) == 1;
    }
}
