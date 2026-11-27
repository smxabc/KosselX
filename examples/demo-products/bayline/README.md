# Bayline booking walkthrough

[Bayline's manifest](../../../catalog/products/bayline.json) illustrates how a workshop would describe appointment booking and bay capacity. This walkthrough uses synthetic data and describes expected behavior for a future functional test.

1. Set up Bay A as staffed from 08:00 to 12:00. Configure oil service to take 45 minutes.
2. As reception, request an oil service for Demo Customer 001 at 09:00 in Bay A.
3. Expect the calendar to reserve Bay A from 09:00 to 09:45. Request another appointment in the same bay at 09:30 and expect a conflict.
4. Switch to the technician role. Expect the assigned job to appear with the details allowed for that role.
5. Review the manifest's CSV export claim. Its status is `planned`, so the walkthrough does not expect a working export.

The manifest has no evidence references. A reviewer can inspect its structured metadata. A functional check would require a runnable authorized instance, a documented environment, observed results and a retained artifact.
