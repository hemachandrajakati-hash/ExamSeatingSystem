
// ======================================
// EXAMFLOW - FRONTEND JAVASCRIPT
// ======================================

const $ = id => document.getElementById(id);

function on(id, event, handler) {
    const element = $(id);
    if (element) element.addEventListener(event, handler);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ======================================
// TOAST NOTIFICATIONS
// ======================================

function showToast(message, type = "success") {
    const container = $("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type === "error" ? "error" : ""}`;

    toast.textContent =
        typeof message === "string"
            ? message
            : message?.message || "Operation completed";

    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}

// ======================================
// API HELPER
// ======================================

async function api(url, options = {}) {
    const response = await fetch(url, options);
    const text = await response.text();

    let data;

    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = text;
    }

    if (!response.ok) {
        throw new Error(
            typeof data === "string"
                ? data
                : data.message || "Something went wrong"
        );
    }

    return data;
}

// ======================================
// NAVIGATION
// ======================================

function navigate(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    const selected = $(page);
    if (!selected) return;

    selected.classList.add("active");

    const titles = {
        dashboard: "Dashboard",
        students: "Student Management",
        exams: "Examination Management",
        seating: "Seating Arrangement"
    };

    if ($("pageTitle")) {
        $("pageTitle").textContent = titles[page] || "Dashboard";
    }

    $("sidebar")?.classList.remove("open");

    if (page === "students") loadStudents();
    if (page === "exams") loadExams();
    if (page === "seating") loadSeating();
}

document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.go);
    });
});

on("menuToggle", "click", () => {
    $("sidebar")?.classList.toggle("open");
});

// ======================================
// DASHBOARD STATISTICS
// ======================================

async function loadStats() {
    try {
        const data = await api("/dashboard-stats");

        if ($("totalStudents")) {
            $("totalStudents").textContent = data.totalStudents ?? 0;
        }

        if ($("totalExams")) {
            $("totalExams").textContent = data.totalExams ?? 0;
        }

        if ($("totalSeatings")) {
            $("totalSeatings").textContent = data.totalSeating ?? 0;
        }

        // Number of students currently allocated seats
        const seating = await api("/view-seating");
        const assignments = seating.assignments || [];

        if ($("totalSeats")) {
            $("totalSeats").textContent = assignments.length;
        }

    } catch (error) {
        console.error("Statistics Error:", error);
        showToast("Unable to load dashboard statistics", "error");
    }
}

// ======================================
// ADD STUDENT
// ======================================

on("studentForm", "submit", async event => {
    event.preventDefault();

    const name = $("studentName").value.trim();
    const rollNumber = $("rollNumber").value.trim();

    if (!name || !rollNumber) {
        showToast("Please enter all student details", "error");
        return;
    }

    const button = event.submitter || $("studentForm").querySelector(
        '[type="submit"]'
    );

    if (button) {
        button.disabled = true;
        button.textContent = "Saving...";
    }

    try {
        const data = await api("/add-student", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, rollNumber })
        });

        showToast(data.message || "Student added successfully!");
        $("studentForm").reset();

        await Promise.all([loadStudents(), loadStats()]);

    } catch (error) {
        showToast(error.message, "error");

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Save Student →";
        }
    }
});

// ======================================
// VIEW STUDENTS
// ======================================

async function loadStudents() {
    const container = $("studentList");
    if (!container) return;

    container.innerHTML = '<p class="empty">Loading students...</p>';

    try {
        // Server returns a direct array
        const students = await api("/view-students");

        if (!Array.isArray(students) || !students.length) {
            container.innerHTML =
                '<p class="empty">No students registered yet.</p>';
            return;
        }

        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>STUDENT NAME</th>
                        <th>ROLL NUMBER</th>
                        <th>STATUS</th>
                    </tr>
                </thead>
                <tbody>
                    ${students.map((student, index) => `
                        <tr>
                            <td>${index + 1}</td>
                            <td><strong>${escapeHTML(student.name)}</strong></td>
                            <td>${escapeHTML(student.rollNumber)}</td>
                            <td><span class="connected">● Active</span></td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;

    } catch (error) {
        container.innerHTML =
            '<p class="empty">Unable to load student records.</p>';

        showToast(error.message, "error");
    }
}

on("refreshStudents", "click", loadStudents);

// ======================================
// ADD EXAM
// ======================================

on("examForm", "submit", async event => {
    event.preventDefault();

    const examName = $("examName").value.trim();
    const examDate = $("examDate").value;

    if (!examName || !examDate) {
        showToast("Please enter all examination details", "error");
        return;
    }

    const button = event.submitter || $("examForm").querySelector(
        '[type="submit"]'
    );

    if (button) {
        button.disabled = true;
        button.textContent = "Saving...";
    }

    try {
        const data = await api("/add-exam", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ examName, examDate })
        });

        showToast(data.message || "Exam added successfully!");
        $("examForm").reset();

        await Promise.all([loadExams(), loadStats()]);

    } catch (error) {
        showToast(error.message, "error");

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Save Examination →";
        }
    }
});

// ======================================
// VIEW EXAMS
// ======================================

async function loadExams() {
    const container = $("examList");
    if (!container) return;

    container.innerHTML =
        '<p class="empty">Loading examinations...</p>';

    try {
        // Server returns a direct array
        const exams = await api("/view-exams");

        if (!Array.isArray(exams) || !exams.length) {
            container.innerHTML =
                '<p class="empty">No examinations registered yet.</p>';
            return;
        }

        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>EXAMINATION NAME</th>
                        <th>EXAM DATE</th>
                    </tr>
                </thead>
                <tbody>
                    ${exams.map((exam, index) => `
                        <tr>
                            <td>${index + 1}</td>
                            <td><strong>${escapeHTML(exam.examName)}</strong></td>
                            <td>${escapeHTML(exam.examDate)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;

    } catch (error) {
        container.innerHTML =
            '<p class="empty">Unable to load examination records.</p>';

        showToast(error.message, "error");
    }
}

on("refreshExams", "click", loadExams);

// ======================================
// GENERATE SEATING
// ======================================

on("generateBtn", "click", async () => {
    const button = $("generateBtn");

    button.disabled = true;
    button.textContent = "Generating...";

    try {
        const data = await api("/generate-seating", {
            method: "POST"
        });

        showToast(data.message || "Seating generated successfully!");

        // Server returns the generated seating inside data.seating
        renderSeating(data.seating);

        await loadStats();

    } catch (error) {
        showToast(error.message, "error");

    } finally {
        button.disabled = false;
        button.textContent = "Generate Seating →";
    }
});

// ======================================
// VISUAL SEATING MAP
// ======================================

function renderSeating(record) {
    const container = $("result");
    if (!container) return;

    if (!record || !Array.isArray(record.assignments) ||
        !record.assignments.length) {
        container.innerHTML =
            '<p class="empty">No seating arrangements available.</p>';
        return;
    }

    const rooms = ["Room 101", "Room 102", "Room 103"];
    const assignments = record.assignments;

    const totalStudents = assignments.length;
    const totalCapacity = 60;
    const availableSeats = totalCapacity - totalStudents;

    const roomCards = rooms.map(room => {
        const roomStudents = assignments.filter(
            student => student.room === room
        );

        const seatMap = [];

        for (let i = 0; i < 20; i++) {
            const row = String.fromCharCode(65 + Math.floor(i / 5));
            const column = (i % 5) + 1;
            const seatNumber = `${row}${column}`;

            const student = roomStudents.find(
                item => item.seatNumber === seatNumber
            );

            seatMap.push(`
                <div class="seat ${student ? "occupied" : "available"}"
                     title="${student
                         ? escapeHTML(student.studentName) + " - " +
                           escapeHTML(student.rollNumber)
                         : "Available"}">

                    <strong>${seatNumber}</strong>

                    ${student
                        ? `<span>${escapeHTML(student.studentName)}</span>
                           <small>${escapeHTML(student.rollNumber)}</small>`
                        : `<span>Available</span>`
                    }
                </div>
            `);
        }

        return `
            <section class="room-card">
                <div class="room-heading">
                    <div>
                        <h3>${room}</h3>
                        <p>${roomStudents.length} / 20 seats occupied</p>
                    </div>
                    <span class="room-count">
                        ${roomStudents.length}/20
                    </span>
                </div>

                <div class="seat-grid">
                    ${seatMap.join("")}
                </div>
            </section>
        `;
    }).join("");

    container.innerHTML = `
        <div class="seating-output">

            <div class="seating-header">
                <div>
                    <h2>${escapeHTML(record.examName)}</h2>
                    <p>Exam Date: ${escapeHTML(record.examDate)}</p>
                </div>

                <button type="button"
                        class="print-btn"
                        onclick="window.print()">
                    Print Seating
                </button>
            </div>

            <div class="seating-summary">
                <div class="summary-item">
                    <strong>${totalStudents}</strong>
                    <span>Allocated</span>
                </div>

                <div class="summary-item">
                    <strong>${availableSeats}</strong>
                    <span>Available</span>
                </div>

                <div class="summary-item">
                    <strong>3</strong>
                    <span>Rooms</span>
                </div>
            </div>

            <div class="seat-legend">
                <span><i class="legend-dot occupied-dot"></i> Occupied</span>
                <span><i class="legend-dot available-dot"></i> Available</span>
            </div>

            <div class="rooms-container">
                ${roomCards}
            </div>

            <h3 class="student-list-heading">Student Seat Details</h3>

            <div class="seating-table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>STUDENT NAME</th>
                            <th>ROLL NUMBER</th>
                            <th>ROOM</th>
                            <th>SEAT</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${assignments.map((student, index) => `
                            <tr>
                                <td>${index + 1}</td>
                                <td>${escapeHTML(student.studentName)}</td>
                                <td>${escapeHTML(student.rollNumber)}</td>
                                <td>${escapeHTML(student.room)}</td>
                                <td><strong>${escapeHTML(student.seatNumber)}</strong></td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// ======================================
// VIEW SAVED SEATING
// ======================================

async function loadSeating() {
    const container = $("result");
    if (!container) return;

    container.innerHTML =
        '<p class="empty">Loading seating arrangement...</p>';

    try {
        // Server returns one seating object, not an array
        const data = await api("/view-seating");

        if (!data || !data.assignments) {
            renderSeating(null);
            return;
        }

        renderSeating(data);

    } catch (error) {
        container.innerHTML =
            '<p class="empty">Unable to load seating records.</p>';

        showToast(error.message, "error");
    }
}

on("refreshSeating", "click", loadSeating);

// ======================================
// INITIALIZE APPLICATION
// ======================================

async function initializeApp() {
    navigate("dashboard");
    await loadStats();
}

initializeApp();