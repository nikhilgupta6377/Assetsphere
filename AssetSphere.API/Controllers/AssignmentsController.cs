                    maintenanceProblem =
                        $"Automated ticket generated on asset return. Issue reported: {body.ReturnRemarks ?? "Needs repair inspection"}";

                    approverEmail = approvalSetting.ApproverEmail;

                    var approvalLink = approvalLinks.Issue(ticketId);
                    approvalLinkUrl = approvalLink.Url;

                    db.MaintenanceTickets.Add(new MaintenanceTicket
                    {
                        Id = ticketId,
                        TicketNumber = maintenanceTicketNumber,
                        AssetId = asset.Id,
                        ReportedByUserId = userId,
                        ProblemDescription = maintenanceProblem,
                        Priority = "Medium",
                        ReportedDate = DateOnly.FromDateTime(now),
                        Status = "Open",
                        ApprovalStatus = "Pending",
                        ApprovalApproverUserId = approver?.Id,
                        ApprovalApproverEmail = approverEmail,
                        ApprovalTokenHash = approvalLink.TokenHash,
                        ApprovalTokenExpiresAt = approvalLink.ExpiresAt,
                        CreatedAt = now,
                        UpdatedAt = now
                    });

                    if (approver is not null)
                    {
                        db.Notifications.Add(new Notification
                        {
                            Id = $"notif-{Guid.NewGuid():N}",
                            UserId = approver.Id,
                            Title = "Maintenance Ticket Awaiting Approval",
                            Message = $"{maintenanceTicketNumber}: {asset.AssetNumber} flagged for maintenance (Medium priority)",
                            Type = "warning",
                            Link = $"/maintenance/approval/{ticketId}#plant-chennai",
                            IsRead = false,
                            CreatedAt = now
                        });
                    }
                }

                await db.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);

                returnedAsset = asset;
                employeeName = employee.FullName;
                newStatus = assetStatus;
                returnCondition = condition;

                return null;
            });

        if (failure is not null)
            return failure;

        EmailSendResult? emailResult = null;

        if (maintenanceTicketNumber is not null &&
            approverEmail is not null &&
            maintenanceProblem is not null &&
            approvalLinkUrl is not null)
        {
            emailResult = await ticketEmail.SendForApprovalAsync(
                approverEmail,
                maintenanceTicketNumber,
                returnedAsset!.AssetNumber,
                "Medium",
                maintenanceProblem,
                approvalLinkUrl,
                cancellationToken);
        }

        await activity.LogAsync(
            userId,
            User.Identity?.Name ?? userId,
            "ASSET_RETURNED",
            "Asset",
            returnedAsset!.Id,
            returnedAsset.AssetNumber,
            previousValues: new
            {
                status = "Assigned",
                custodian = employeeName
            },
            newValues: new
            {
                status = newStatus,
                condition = returnCondition
            },
            remarks: $"Returned by {employeeName}. Condition: {returnCondition}. Notes: {body.ReturnRemarks ?? "None"}",
            cancellationToken: cancellationToken);

        await activity.NotifyAsync(
            null,
            "Asset Returned & Restocked",
            $"{returnedAsset.AssetNumber} was returned by {employeeName}. Status: {newStatus}",
            "info",
            $"/inventory/{returnedAsset.Id}",
            cancellationToken);

        return Ok(new
        {
            success = true,
            message = "Asset successfully returned and status updated.",
            maintenance_ticket_number = maintenanceTicketNumber,
            approver_email_sent = emailResult?.Succeeded,
            email_message = emailResult?.ErrorMessage
        });
    }

    private static bool Filter(string? value) =>
        !string.IsNullOrWhiteSpace(value) &&
        !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    public sealed record CreateAssignmentBody(
        string? AssetId,
        string? EmployeeId,
        string? AssignmentType,
        DateOnly? ExpectedReturnDate,
        string? HandoverRemarks);

    public sealed record ReturnAssignmentBody(
        string? ReturnCondition,
        string? ReturnRemarks,
        string? ReturnToLocationId);
}
