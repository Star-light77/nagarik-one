// Public Voice administrator: review content reports submitted by citizens.
async function displayContentReports() {
  const reportList = document.getElementById("contentReportList");
  if (!reportList) return;

  reportList.setAttribute("aria-busy", "true");
  reportList.textContent = "";

  try {
    const complaints = await getAllComplaints();
    let totalReports = 0;

    for (const complaint of complaints) {
      for (const report of (complaint.contentReports || [])) {
        totalReports++;
        const card = document.createElement("article");
        card.className = "content-report-card";

        const title = document.createElement("h2");
        title.textContent = complaint.title || "Untitled complaint";
        const reason = document.createElement("p");
        reason.textContent = "Reason: " + (report.reason || "Not specified");
        const details = document.createElement("p");
        details.textContent = "Additional details: " + (report.details || "None provided");
        const status = document.createElement("p");
        status.textContent = "Report status: " + (report.status || "Pending");
        const date = document.createElement("small");
        const submitted = report.submittedAt ? new Date(report.submittedAt) : null;
        date.textContent = "Submitted: " + (submitted && !Number.isNaN(submitted.getTime())
          ? submitted.toLocaleString()
          : "Date unavailable");

        card.append(title, reason, details, status, date);
        reportList.append(card);
      }
    }

    if (!totalReports) {
      const empty = document.createElement("p");
      empty.className = "empty-message";
      empty.textContent = "No content reports have been submitted.";
      reportList.append(empty);
    }
  } catch (error) {
    console.error("Could not load content reports:", error);
    const message = document.createElement("p");
    message.setAttribute("role", "alert");
    message.textContent = "Unable to load content reports. Please refresh and try again.";
    reportList.append(message);
  } finally {
    reportList.setAttribute("aria-busy", "false");
  }
}

displayContentReports();
