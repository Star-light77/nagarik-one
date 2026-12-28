// ======================================
// DISPLAY CONTENT REPORTS FOR ADMIN
// ======================================

async function displayContentReports() {

    const reportList = document.getElementById("contentReportList");

    if (!reportList) return;

    try {

        const complaints = await getAllComplaints();

        reportList.innerHTML = "";

        let totalReports = 0;

        complaints.forEach(function (complaint) {

            const reports = complaint.contentReports || [];

            reports.forEach(function (report, index) {

                totalReports++;

                const card = document.createElement("div");
                card.className = "content-report-card";

                const complaintTitle = document.createElement("h4");
                complaintTitle.textContent =
                    complaint.title || "Untitled Complaint";

                const reason = document.createElement("p");
                reason.textContent = "Reason: " + report.reason;

                const details = document.createElement("p");
                details.textContent =
                    "Additional Details: " +
                    (report.details || "None provided");

                const status = document.createElement("p");
                status.textContent = "Report Status: " + report.status;

                const date = document.createElement("small");
                date.textContent =
                    "Submitted: " +
                    new Date(report.submittedAt).toLocaleString();

                card.appendChild(complaintTitle);
                card.appendChild(reason);
                card.appendChild(details);
                card.appendChild(status);
                card.appendChild(date);

                reportList.appendChild(card);
            });
        });

        if (totalReports === 0) {

            reportList.innerHTML =
                "<p>No content reports have been submitted.</p>";
        }

    } catch (error) {

        console.error("Could not load content reports:", error);

        reportList.textContent =
            "Unable to load content reports.";
    }
}

displayContentReports();
