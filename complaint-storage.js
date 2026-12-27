
// ======================================
// NAGARIK ONE - COMPLAINT STORAGE
// Uses IndexedDB to store complaints,
// media, feedback, reports, projects,
// priority poll votes and suggestions.
// ======================================

const DB_NAME = "NagarikOneDB";
const DB_VERSION = 7;

const STORE_NAME = "complaints";
const PROJECT_STORE = "municipalProjects";
const POLL_VOTE_STORE = "priorityPollVotes";
const SETTINGS_STORE = "appSettings";
const SUGGESTION_STORE = "suggestions";


// ======================================
// OPEN OR CREATE DATABASE
// ======================================

function openComplaintDatabase() {

    return new Promise(function (resolve, reject) {

        if (!window.indexedDB) {
            reject(new Error("IndexedDB is not supported."));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = function (event) {

            const database = event.target.result;

            // Complaints store
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                database.createObjectStore(STORE_NAME, {
                    keyPath: "id",
                    autoIncrement: true
                });
            }

            // Municipal projects store
            if (!database.objectStoreNames.contains(PROJECT_STORE)) {
                database.createObjectStore(PROJECT_STORE, {
                    keyPath: "id",
                    autoIncrement: true
                });
            }

            // Priority poll votes store
            if (!database.objectStoreNames.contains(POLL_VOTE_STORE)) {
                database.createObjectStore(POLL_VOTE_STORE, {
                    keyPath: "id",
                    autoIncrement: true
                });
            }

            // App settings store
            if (!database.objectStoreNames.contains(SETTINGS_STORE)) {
                database.createObjectStore(SETTINGS_STORE, {
                    keyPath: "key"
                });
            }

            // Suggestions store
            if (!database.objectStoreNames.contains(SUGGESTION_STORE)) {
                database.createObjectStore(SUGGESTION_STORE, {
                    keyPath: "id",
                    autoIncrement: true
                });
            }
        };

        request.onsuccess = function () {

            const database = request.result;

            database.onversionchange = function () {
                database.close();
            };

            resolve(database);
        };

        request.onerror = function () {

            reject(
                request.error ||
                new Error("Could not open database.")
            );
        };

        request.onblocked = function () {

            reject(
                new Error(
                    "Database upgrade blocked. Close other Nagarik One tabs and reload."
                )
            );
        };

    });
}


// ======================================
// GENERAL DATABASE TRANSACTION HELPER
// ======================================

async function runStorageTransaction(
    storeName,
    mode,
    operation,
    errorMessage
) {

    const database = await openComplaintDatabase();

    return new Promise(function (resolve, reject) {

        let transaction;
        let result;
        let customError = null;
        let finished = false;

        function closeAndReject(error) {

            if (finished) return;

            finished = true;
            database.close();

            reject(
                error ||
                new Error(errorMessage || "Database operation failed.")
            );
        }

        try {

            if (!database.objectStoreNames.contains(storeName)) {
                throw new Error(
                    "Object store '" + storeName +
                    "' was not found. Reload the page."
                );
            }

            transaction = database.transaction(storeName, mode);

            const store = transaction.objectStore(storeName);

            transaction.oncomplete = function () {

                if (finished) return;

                finished = true;
                database.close();

                resolve(result);
            };

            transaction.onerror = function () {

                customError =
                    customError ||
                    transaction.error ||
                    new Error(errorMessage || "Database operation failed.");
            };

            transaction.onabort = function () {

                closeAndReject(
                    customError ||
                    transaction.error ||
                    new Error(errorMessage || "Database operation cancelled.")
                );
            };

            operation(
                store,
                transaction,

                function (value) {
                    result = value;
                },

                function (error) {

                    customError = error;

                    try {
                        transaction.abort();
                    } catch (abortError) {
                        closeAndReject(customError);
                    }
                }
            );

        } catch (error) {

            if (transaction) {

                customError = error;

                try {
                    transaction.abort();
                } catch (abortError) {
                    closeAndReject(error);
                }

            } else {

                closeAndReject(error);
            }
        }
    });
}


// ======================================
// COMPLAINT STORAGE
// ======================================

// SAVE NEW COMPLAINT

async function saveComplaint(complaint) {

    return runStorageTransaction(
        STORE_NAME,
        "readwrite",

        function (store, transaction, setResult) {

            const request = store.add(complaint);

            request.onsuccess = function () {
                setResult(request.result);
            };
        },

        "Could not save complaint."
    );
}


// GET ALL COMPLAINTS

async function getAllComplaints() {

    return runStorageTransaction(
        STORE_NAME,
        "readonly",

        function (store, transaction, setResult) {

            const request = store.getAll();

            request.onsuccess = function () {
                setResult(request.result);
            };
        },

        "Could not retrieve complaints."
    );
}


// GET ONE COMPLAINT

async function getComplaintById(complaintId) {

    return runStorageTransaction(
        STORE_NAME,
        "readonly",

        function (store, transaction, setResult) {

            const request = store.get(complaintId);

            request.onsuccess = function () {
                setResult(request.result || null);
            };
        },

        "Could not retrieve complaint."
    );
}


// UPDATE COMPLAINT
// PRESERVE ORIGINAL UPLOADED MEDIA

async function updateComplaint(complaint) {

    if (!complaint || complaint.id === undefined) {
        throw new Error("A valid complaint ID is required.");
    }

    return runStorageTransaction(
        STORE_NAME,
        "readwrite",

        function (store, transaction, setResult, fail) {

            const request = store.get(complaint.id);

            request.onsuccess = function () {

                const existingComplaint = request.result;

                if (!existingComplaint) {
                    fail(new Error("Complaint not found."));
                    return;
                }

                const updatedComplaint = {
                    ...existingComplaint,
                    ...complaint,

                    mediaBlob:
                        existingComplaint.mediaBlob ??
                        complaint.mediaBlob ??
                        null,

                    mediaType:
                        existingComplaint.mediaType ||
                        complaint.mediaType ||
                        ""
                };

                const putRequest = store.put(updatedComplaint);

                putRequest.onsuccess = function () {
                    setResult(true);
                };
            };
        },

        "Complaint update failed."
    );
}


// ======================================
// CITIZEN REVIEW FEEDBACK
// ======================================

async function saveCitizenFeedback(feedback) {

    return runStorageTransaction(
        STORE_NAME,
        "readwrite",

        function (store, transaction, setResult, fail) {

            const request = store.get(feedback.complaintId);

            request.onsuccess = function () {

                const complaint = request.result;

                if (!complaint) {
                    fail(new Error("Complaint not found."));
                    return;
                }

                const existingFeedback =
                    complaint.citizenFeedback || [];

                const updatedComplaint = {
                    ...complaint,

                    citizenFeedback: [
                        ...existingFeedback,
                        {
                            response: feedback.response,
                            comment: feedback.comment || "",
                            submittedAt: new Date().toISOString()
                        }
                    ]
                };

                const putRequest = store.put(updatedComplaint);

                putRequest.onsuccess = function () {
                    setResult(true);
                };
            };
        },

        "Could not save citizen feedback."
    );
}


// ======================================
// CONTENT REPORT STORAGE
// ======================================

async function saveContentReport(report) {

    return runStorageTransaction(
        STORE_NAME,
        "readwrite",

        function (store, transaction, setResult, fail) {

            const request = store.get(report.complaintId);

            request.onsuccess = function () {

                const complaint = request.result;

                if (!complaint) {
                    fail(new Error("Complaint not found."));
                    return;
                }

                const existingReports =
                    complaint.contentReports || [];

                const updatedComplaint = {
                    ...complaint,

                    contentReports: [
                        ...existingReports,
                        {
                            reason: report.reason,
                            details: report.details || "",
                            submittedAt: new Date().toISOString(),
                            status: "pending"
                        }
                    ]
                };

                const putRequest = store.put(updatedComplaint);

                putRequest.onsuccess = function () {
                    setResult(true);
                };
            };
        },

        "Could not save content report."
    );
}


// UPDATE CONTENT REPORT STATUS

async function updateContentReportStatus(
    complaintId,
    reportIndex,
    newStatus
) {

    const allowedStatuses = [
        "Reviewed",
        "Dismissed"
    ];

    if (!allowedStatuses.includes(newStatus)) {
        throw new Error("Invalid report status: " + newStatus);
    }

    return runStorageTransaction(
        STORE_NAME,
        "readwrite",

        function (store, transaction, setResult, fail) {

            const request = store.get(complaintId);

            request.onsuccess = function () {

                const complaint = request.result;

                if (!complaint) {
                    fail(new Error("Complaint not found."));
                    return;
                }

                const reports = complaint.contentReports || [];

                if (
                    !Number.isInteger(reportIndex) ||
                    reportIndex < 0 ||
                    !reports[reportIndex]
                ) {
                    fail(new Error("Content report not found."));
                    return;
                }

                const updatedReports = reports.map(
                    function (report, index) {

                        if (index !== reportIndex) {
                            return report;
                        }

                        return {
                            ...report,
                            status: newStatus,
                            reviewedAt: new Date().toISOString()
                        };
                    }
                );

                const putRequest = store.put({
                    ...complaint,
                    contentReports: updatedReports
                });

                putRequest.onsuccess = function () {
                    setResult(true);
                };
            };
        },

        "Could not update content report."
    );
}


// ======================================
// MUNICIPAL PROJECT STORAGE
// ======================================

// ADD NEW MUNICIPAL PROJECT

async function addMunicipalProject(project) {

    if (!project || typeof project !== "object") {
        throw new Error("Valid project information is required.");
    }

    return runStorageTransaction(
        PROJECT_STORE,
        "readwrite",

        function (store, transaction, setResult) {

            const now = new Date().toISOString();

            const newProject = {
                ...project,
                createdAt: now,
                updatedAt: now
            };

            const request = store.add(newProject);

            request.onsuccess = function () {
                setResult(request.result);
            };
        },

        "Could not add municipal project."
    );
}


// GET ALL MUNICIPAL PROJECTS

async function getAllMunicipalProjects() {

    return runStorageTransaction(
        PROJECT_STORE,
        "readonly",

        function (store, transaction, setResult) {

            const request = store.getAll();

            request.onsuccess = function () {
                setResult(request.result);
            };
        },

        "Could not load municipal projects."
    );
}


// UPDATE MUNICIPAL PROJECT

async function updateMunicipalProject(project) {

    if (!project || project.id === undefined || project.id === null) {
        throw new Error("A valid project ID is required.");
    }

    const projectId = Number(project.id);

    if (!Number.isFinite(projectId)) {
        throw new Error("Invalid project ID.");
    }

    return runStorageTransaction(
        PROJECT_STORE,
        "readwrite",

        function (store, transaction, setResult, fail) {

            const request = store.get(projectId);

            request.onsuccess = function () {

                const existingProject = request.result;

                if (!existingProject) {
                    fail(new Error("Project not found."));
                    return;
                }

                const updatedProject = {
                    ...existingProject,
                    ...project,
                    id: projectId,
                    createdAt: existingProject.createdAt,
                    updatedAt: new Date().toISOString()
                };

                const putRequest = store.put(updatedProject);

                putRequest.onsuccess = function () {
                    setResult(true);
                };
            };
        },

        "Could not update municipal project."
    );
}


// DELETE MUNICIPAL PROJECT

async function deleteMunicipalProject(projectId) {

    const id = Number(projectId);

    if (!Number.isFinite(id)) {
        throw new Error("Invalid project ID.");
    }

    return runStorageTransaction(
        PROJECT_STORE,
        "readwrite",

        function (store, transaction, setResult) {

            const request = store.delete(id);

            request.onsuccess = function () {
                setResult(true);
            };
        },

        "Could not delete municipal project."
    );
}


// ======================================
// CITIZEN PRIORITY POLL STORAGE
// ======================================

// SAVE MULTIPLE PRIORITY RATINGS

async function addPriorityPollVotes(votes) {

    if (!Array.isArray(votes) || votes.length === 0) {
        throw new Error("At least one valid rating is required.");
    }

    votes.forEach(function (vote) {

        if (
            !vote ||
            !vote.projectId ||
            !Number.isInteger(Number(vote.rating)) ||
            Number(vote.rating) < 1 ||
            Number(vote.rating) > 5
        ) {
            throw new Error("Invalid priority rating.");
        }
    });

    return runStorageTransaction(
        POLL_VOTE_STORE,
        "readwrite",

        function (store, transaction, setResult) {

            votes.forEach(function (vote) {

                store.add({
                    projectId: String(vote.projectId),
                    projectTitle: vote.projectTitle || "",
                    projectWard: vote.projectWard || "",
                    rating: Number(vote.rating),
                    submittedAt: vote.submittedAt ||
                        new Date().toISOString()
                });
            });

            setResult(true);
        },

        "Could not save priority ratings."
    );
}


// GET ALL PRIORITY RATINGS

async function getAllPriorityPollVotes() {

    return runStorageTransaction(
        POLL_VOTE_STORE,
        "readonly",

        function (store, transaction, setResult) {

            const request = store.getAll();

            request.onsuccess = function () {
                setResult(request.result);
            };
        },

        "Could not retrieve priority ratings."
    );
}


// GET PRIORITY POLL STATUS

async function getPriorityPollStatus() {

    return runStorageTransaction(
        SETTINGS_STORE,
        "readonly",

        function (store, transaction, setResult) {

            const request = store.get("priorityPoll");

            request.onsuccess = function () {

                setResult(
                    request.result || {
                        key: "priorityPoll",
                        isOpen: true
                    }
                );
            };
        },

        "Could not retrieve priority poll status."
    );
}


// UPDATE PRIORITY POLL STATUS

async function setPriorityPollStatus(isOpen) {

    return runStorageTransaction(
        SETTINGS_STORE,
        "readwrite",

        function (store, transaction, setResult) {

            store.put({
                key: "priorityPoll",
                isOpen: Boolean(isOpen),
                updatedAt: new Date().toISOString()
            });

            setResult(true);
        },

        "Could not update priority poll status."
    );
}


// ======================================
// SUGGESTION STORAGE
// ======================================

// ADD NEW SUGGESTION

async function addSuggestion(suggestion) {

    if (
        !suggestion ||
        typeof suggestion !== "object" ||
        Array.isArray(suggestion)
    ) {
        throw new Error("Valid suggestion information is required.");
    }

    return runStorageTransaction(
        SUGGESTION_STORE,
        "readwrite",

        function (store, transaction, setResult) {

            const now = new Date().toISOString();

            const newSuggestion = {
                ...suggestion,
                status: "pending",
                adminRemarks: "",
                submittedAt: now,
                updatedAt: now
            };

            const request = store.add(newSuggestion);

            request.onsuccess = function () {
                setResult(request.result);
            };
        },

        "Could not save suggestion."
    );
}


// GET ALL SUGGESTIONS

async function getAllSuggestions() {

    return runStorageTransaction(
        SUGGESTION_STORE,
        "readonly",

        function (store, transaction, setResult) {

            const request = store.getAll();

            request.onsuccess = function () {
                setResult(request.result);
            };
        },

        "Could not retrieve suggestions."
    );
}


// UPDATE SUGGESTION

async function updateSuggestion(suggestion) {

    if (
        !suggestion ||
        suggestion.id === undefined ||
        suggestion.id === null
    ) {
        throw new Error("A valid suggestion ID is required.");
    }

    const suggestionId = Number(suggestion.id);

    if (!Number.isFinite(suggestionId)) {
        throw new Error("Invalid suggestion ID.");
    }

    return runStorageTransaction(
        SUGGESTION_STORE,
        "readwrite",

        function (store, transaction, setResult, fail) {

            const request = store.get(suggestionId);

            request.onsuccess = function () {

                const existingSuggestion = request.result;

                if (!existingSuggestion) {
                    fail(new Error("Suggestion not found."));
                    return;
                }

                const updatedSuggestion = {
                    ...existingSuggestion,
                    ...suggestion,
                    id: suggestionId,
                    updatedAt: new Date().toISOString()
                };

                const putRequest = store.put(updatedSuggestion);

                putRequest.onsuccess = function () {
                    setResult(true);
                };
            };
        },

        "Could not update suggestion."
    );
}


// DELETE SUGGESTION

async function deleteSuggestion(suggestionId) {

    const id = Number(suggestionId);

    if (!Number.isFinite(id)) {
        throw new Error("Invalid suggestion ID.");
    }

    return runStorageTransaction(
        SUGGESTION_STORE,
        "readwrite",

        function (store, transaction, setResult) {

            const request = store.delete(id);

            request.onsuccess = function () {
                setResult(true);
            };
        },

        "Could not delete suggestion."
    );
}