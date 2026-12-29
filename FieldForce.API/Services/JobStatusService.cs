
namespace FieldForceManagement.Services;

public class JobStatusService
{
    public bool CanTransition(
        string currentStatus,
        string newStatus,
        string? reason,
        out string errorMessage)
    {
        errorMessage = "";

        currentStatus = currentStatus.ToUpper();
        newStatus = newStatus.ToUpper();

        if (currentStatus == "COMPLETED" ||
            currentStatus == "FAILED")
        {
            errorMessage = "This job is already in a final state.";
            return false;
        }

        if (currentStatus == "CREATED" &&
            newStatus == "ASSIGNED")
        {
            return true;
        }

        if (currentStatus == "ASSIGNED" &&
            newStatus == "STARTED")
        {
            return true;
        }

        if (currentStatus == "STARTED" &&
            newStatus == "COMPLETED")
        {
            return true;
        }

        if (currentStatus == "STARTED" &&
            newStatus == "FAILED")
        {
            if (string.IsNullOrWhiteSpace(reason))
            {
                errorMessage = "Failure reason is required.";
                return false;
            }

            return true;
        }

        errorMessage = "Invalid job status transition.";
        return false;
    }
}
