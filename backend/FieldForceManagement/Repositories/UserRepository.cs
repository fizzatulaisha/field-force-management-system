using Dapper;
using FieldForceManagement.Data;
using FieldForceManagement.Models;

namespace FieldForceManagement.Repositories;

public class UserRepository(DbConnectionFactory factory)
{
    public async Task<IEnumerable<User>> GetAll() {
        using var db = factory.CreateConnection();
        return await db.QueryAsync<User>("SELECT user_id UserId, full_name FullName, email Email, phone Phone, role Role, is_active IsActive, is_on_duty IsOnDuty, created_at CreatedAt, updated_at UpdatedAt FROM users");
    }
    public async Task<User?> Get(int id) {
        using var db = factory.CreateConnection();
        return await db.QuerySingleOrDefaultAsync<User>("SELECT user_id UserId, full_name FullName, email Email, password_hash PasswordHash, phone Phone, role Role, is_active IsActive, is_on_duty IsOnDuty, created_at CreatedAt, updated_at UpdatedAt FROM users WHERE user_id=@id", new { id });
    }
    public async Task<User?> ByEmail(string email) {
        using var db = factory.CreateConnection();
        return await db.QuerySingleOrDefaultAsync<User>("SELECT user_id UserId, full_name FullName, email Email, password_hash PasswordHash, phone Phone, role Role, is_active IsActive, is_on_duty IsOnDuty, created_at CreatedAt, updated_at UpdatedAt FROM users WHERE email=@email", new { email });
    }
    public async Task<int> Create(User u) {
        using var db = factory.CreateConnection();
        return await db.ExecuteScalarAsync<int>("INSERT INTO users(full_name,email,password_hash,phone,role,is_active,is_on_duty,created_at,updated_at) VALUES(@FullName,@Email,@PasswordHash,@Phone,@Role,1,0,UTC_TIMESTAMP(),UTC_TIMESTAMP()); SELECT LAST_INSERT_ID();", u);
    }
    public async Task<bool> Update(int id, UpdateUserRequest r) {
        using var db = factory.CreateConnection();
        return await db.ExecuteAsync("UPDATE users SET full_name=@FullName,phone=@Phone,updated_at=UTC_TIMESTAMP() WHERE user_id=@id AND is_active=1", new { id, r.FullName, r.Phone }) == 1;
    }
    public async Task<bool> Deactivate(int id) {
        using var db = factory.CreateConnection();
        return await db.ExecuteAsync("UPDATE users SET is_active=0,is_on_duty=0,updated_at=UTC_TIMESTAMP() WHERE user_id=@id", new { id }) == 1;
    }
}
