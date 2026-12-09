// SUPABASE CONNECTION
const SUPABASE_URL = "https://fvsjdzuiybckoneugsha.supabase.co";
const SUPABASE_KEY = "sb_publishable_UfThntNsu9UPvZADRU61CQ_9ivjbhKz";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// STUDENT LOGIN
function showLogin() {
  document.querySelector(".welcome").style.display = "none";

  document.getElementById("message").innerHTML = `
    <div class="form-box">
      <h2>Student Login</h2>

      <form onsubmit="loginStudent(event)">
        <input type="email" id="loginEmail"
          placeholder="Email Address" required>

        <input type="password" id="loginPassword"
          placeholder="Password" required>

        <button type="submit">Login</button>
      </form>

      <p id="loginMessage"></p>

      <p>Don't have an account?
        <a href="#" onclick="showRegister(); return false;">Register</a>
      </p>

      <button onclick="location.reload()">Back to Home</button>
    </div>
  `;
}

async function loginStudent(event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;
  const message = document.getElementById("loginMessage");

  message.textContent = "Logging in...";

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    message.textContent = error.message;
    return;
  }

  const { data: isAdmin, error: adminError } =
    await supabaseClient.rpc("is_admin");

  if (adminError) {
    message.textContent = adminError.message;
    return;
  }

  if (isAdmin) {
    showAdminDashboard();
  } else {
    showDashboard();
  }
}

// STUDENT DASHBOARD
function showDashboard() {
  document.querySelector(".welcome").style.display = "none";

  document.getElementById("message").innerHTML = `
        <div class="form-box">
            <h2>Student Dashboard</h2>
            <p>Welcome to Trinity University Home Exeat Portal.</p>

            <button onclick="showExeatForm()">Apply for Home Exeat</button>

            <button onclick="viewMyApplications()">My Applications</button>

            <button onclick="logoutStudent()">Logout</button>
        </div>
    `;
}

// STUDENT REGISTRATION
function showRegister() {
  document.querySelector(".welcome").style.display = "none";

  document.getElementById("message").innerHTML = `
    <div class="form-box">
      <h2>Student Registration</h2>

      <form onsubmit="registerStudent(event)">
        <input type="text" id="fullName"
          placeholder="Full Name" required>

        <input type="text" id="matricNumber"
          placeholder="Matric Number" required>

        <input type="email" id="email"
          placeholder="Email Address" required>

        <input type="password" id="password"
          placeholder="Create Password" minlength="6" required>

        <button type="submit">Create Account</button>
      </form>

      <p id="registerMessage"></p>

      <p>Already registered?
        <a href="#" onclick="showLogin(); return false;">Login</a>
      </p>

      <button onclick="location.reload()">Back to Home</button>
    </div>
  `;
}

async function registerStudent(event) {
  event.preventDefault();

  const fullName = document.getElementById("fullName").value;
  const matricNumber = document.getElementById("matricNumber").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const message = document.getElementById("registerMessage");

  message.textContent = "Creating your account...";

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        matric_number: matricNumber,
      },
    },
  });

  if (error) {
    message.textContent = error.message;
    return;
  }

  message.textContent = data.session
    ? "Registration successful! You can now log in."
    : "Account created! Check your email to confirm registration.";
}

// EXEAT APPLICATION FORM
function showExeatForm() {
  document.getElementById("message").innerHTML = `
        <div class="form-box">
            <h2>Home Exeat Application</h2>

            <form onsubmit="submitExeat(event)">
                <input type="text" id="reason"
                    placeholder="Reason for leaving school" required>

                <label>Departure Date</label>
                <input type="date" id="departureDate" required>

                <label>Return Date</label>
                <input type="date" id="returnDate" required>

                <button type="submit">Submit Application</button>
            </form>

            <p id="exeatMessage"></p>

            <button onclick="showDashboard()">Back to Dashboard</button>
        </div>
    `;

  const today = new Date().toLocaleDateString("en-CA");

  document.getElementById("departureDate").min = today;
  document.getElementById("returnDate").min = today;
}

async function submitExeat(event) {
  event.preventDefault();

  const reason = document.getElementById("reason").value;
  const departureDate = document.getElementById("departureDate").value;
  const returnDate = document.getElementById("returnDate").value;

  const message = document.getElementById("exeatMessage");

  if (returnDate <= departureDate) {
    message.textContent = "Return date must be after departure date.";
    return;
  }

  message.textContent = "Submitting application...";

  const {
    data: { user },
    error: userError,
  } = await supabaseClient.auth.getUser();

  if (userError || !user) {
    message.textContent = "Please log in again.";
    return;
  }

  const { error } = await supabaseClient.from("exeat_applications").insert([
    {
      student_id: user.id,
      reason,
      departure_date: departureDate,
      return_date: returnDate,
    },
  ]);

  if (error) {
    message.textContent = error.message;
    return;
  }

  message.textContent =
    "Your home exeat application was submitted successfully!";
}

// STUDENT APPLICATION HISTORY
async function viewMyApplications() {
  document.getElementById("message").innerHTML = `
        <div class="form-box">
            <h2>My Exeat Applications</h2>
            <p id="applicationsList">Loading applications...</p>
            <button onclick="showDashboard()">Back to Dashboard</button>
        </div>
    `;

  const {
    data: { user },
  } = await supabaseClient.auth.getUser();

  if (!user) {
    document.getElementById("applicationsList").textContent =
      "Please log in again.";
    return;
  }

  const { data, error } = await supabaseClient
    .from("exeat_applications")
    .select("*")
    .eq("student_id", user.id)
    .order("created_at", { ascending: false });

  const list = document.getElementById("applicationsList");

  if (error) {
    list.textContent = error.message;
    return;
  }

  if (data.length === 0) {
    list.textContent = "You have no applications yet.";
    return;
  }

  list.innerHTML = data
    .map(
      (app) => `
        <div class="application-card">
            <p><strong>Reason:</strong> ${escapeHTML(app.reason)}</p>
            <p><strong>Departure:</strong> ${app.departure_date}</p>
            <p><strong>Return:</strong> ${app.return_date}</p>
            <p><strong>Status:</strong>
                <span class="status ${app.status.toLowerCase()}">
                    ${escapeHTML(app.status)}
                </span>
            </p>
            <p><strong>Admin Comment:</strong>
                ${escapeHTML(app.admin_comment || "No comment yet")}
            </p>
            <button onclick="printApplication('${app.id}')">
              Print Application
           </button>
        </div>
    `,
    )
    .join("");
}

// HTML SAFETY
function escapeHTML(value) {
  const div = document.createElement("div");
  div.textContent = value ?? "";
  return div.innerHTML;
}

// ADMIN LOGIN
function showAdminLogin() {
  document.querySelector(".welcome").style.display = "none";

  document.getElementById("message").innerHTML = `
        <div class="form-box">
            <h2>Admin Login</h2>
            <p>Trinity University Home Exeat Portal</p>

            <form onsubmit="loginAdmin(event)">
                <input type="email" id="adminEmail"
                    placeholder="Admin Email" required>

                <input type="password" id="adminPassword"
                    placeholder="Admin Password" required>

                <button type="submit">Login as Admin</button>
            </form>

            <p id="adminMessage"></p>

            <button onclick="showHomePage()">Back to Home</button>
        </div>
    `;
}

async function loginAdmin(event) {
  event.preventDefault();

  const email = document.getElementById("adminEmail").value;
  const password = document.getElementById("adminPassword").value;
  const message = document.getElementById("adminMessage");

  message.textContent = "Logging in...";

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    message.textContent = error.message;
    return;
  }

  const { data: isAdmin, error: adminError } =
    await supabaseClient.rpc("is_admin");

  if (adminError || !isAdmin) {
    await supabaseClient.auth.signOut();
    message.textContent = adminError
      ? adminError.message
      : "Access denied. Admin account required.";
    return;
  }

  showAdminDashboard();
}

// ADMIN DASHBOARD

async function showAdminDashboard() {
  document.querySelector(".welcome").style.display = "none";

  document.getElementById("message").innerHTML = `
    <div class="form-box" style="max-width:900px">
      <h2>Trinity University Admin</h2>
      <h3>Home Exeat Applications</h3>

      <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:15px; margin:20px 0;">
        <div class="application-card">
          <h3>Total</h3>
          <h2 id="totalCount">0</h2>
        </div>

        <div class="application-card">
          <h3>Pending</h3>
          <h2 id="pendingCount">0</h2>
        </div>

        <div class="application-card">
          <h3>Approved</h3>
          <h2 id="approvedCount">0</h2>
        </div>

        <div class="application-card">
          <h3>Rejected</h3>
          <h2 id="rejectedCount">0</h2>
        </div>
      </div>

      <h3>All Applications</h3>
      <p id="adminApplications">Loading applications...</p>

      <button onclick="logoutStudent()">Logout</button>
    </div>
  `;

  const list = document.getElementById("adminApplications");

  const { data, error } = await supabaseClient
    .from("exeat_applications")
    .select("*, students(full_name, matric_number, email)")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = error.message;
    return;
  }

  const total = data.length;
  const pending = data.filter(
    (app) => app.status?.toLowerCase() === "pending",
  ).length;
  const approved = data.filter(
    (app) => app.status?.toLowerCase() === "approved",
  ).length;
  const rejected = data.filter(
    (app) => app.status?.toLowerCase() === "rejected",
  ).length;

  document.getElementById("totalCount").textContent = total;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("approvedCount").textContent = approved;
  document.getElementById("rejectedCount").textContent = rejected;

  if (data.length === 0) {
    list.textContent = "No applications received yet.";
    return;
  }

  list.innerHTML = data
    .map(
      (app) => `
    <div class="application-card">
      <h3>${escapeHTML(app.students?.full_name || "Unknown Student")}</h3>

      <p><strong>Matric Number:</strong>
        ${escapeHTML(app.students?.matric_number || "")}</p>

      <p><strong>Email:</strong>
        ${escapeHTML(app.students?.email || "")}</p>

      <p><strong>Reason:</strong> ${escapeHTML(app.reason)}</p>
      <p><strong>Departure:</strong> ${escapeHTML(app.departure_date)}</p>
      <p><strong>Return:</strong> ${escapeHTML(app.return_date)}</p>
      <p><strong>Status:</strong> ${escapeHTML(app.status)}</p>
      <button onclick="printApplication('${app.id}')">
        Print Application
      </button>

      <button onclick="updateExeatStatus('${app.id}', 'Approved')">
        Approve
      </button>

      <button onclick="updateExeatStatus('${app.id}', 'Rejected')">
        Reject
      </button>
    </div>
  `,
    )
    .join("");
}

// APPROVE OR REJECT APPLICATION

async function updateExeatStatus(id, status) {
  let comment = "";

  if (status === "rejected") {
    comment = prompt("Please enter the reason for rejecting this application:");

    if (comment === null) return;

    if (comment.trim() === "") {
      alert("A rejection reason is required.");
      return;
    }
  } else {
    comment = prompt("Enter an admin comment (optional):");

    if (comment === null) return;
  }

  const { error } = await supabaseClient
    .from("exeat_applications")
    .update({
      status,
      admin_comment: comment,
    })
    .eq("id", id);

  if (error) {
    alert(error.message);
    return;
  }

  alert("Application " + status + " successfully!");

  showAdminDashboard();
}

// HOMEPAGE
function showHomePage() {
  document.querySelector(".welcome").style.display = "block";
  document.getElementById("message").innerHTML = "";
}

// LOGOUT
async function logoutStudent() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  showHomePage();
}

async function printApplication(id) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to print this application.");
    return;
  }

  const { data: app, error } = await supabaseClient
    .from("exeat_applications")
    .select("*, students(full_name, matric_number, email)")
    .eq("id", id)
    .single();

  if (error) {
    printWindow.close();
    alert(error.message);
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Home Exeat Application</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 40px;
          color: #222;
        }

        .header {
          text-align: center;
          border-bottom: 2px solid #102c54;
          padding-bottom: 15px;
        }

        h2 {
          color: #102c54;
        }

        .details {
          margin-top: 30px;
          line-height: 2.2;
        }

        .signature {
          display: flex;
          justify-content: space-between;
          margin-top: 80px;
        }

        .line {
          border-top: 1px solid black;
          padding-top: 10px;
          width: 40%;
        }

        @media print {
          button {
            display: none;
          }
        }
      </style>
    </head>

    <body>
      <div class="header">
        <h2>TRINITY UNIVERSITY</h2>
        <h3>HOME EXEAT APPLICATION</h3>
      </div>

      <div class="details">
        <p><strong>Student Name:</strong>
          ${escapeHTML(app.students?.full_name)}</p>

        <p><strong>Matric Number:</strong>
          ${escapeHTML(app.students?.matric_number)}</p>

        <p><strong>Email:</strong>
          ${escapeHTML(app.students?.email)}</p>

        <p><strong>Reason:</strong>
          ${escapeHTML(app.reason)}</p>

        <p><strong>Departure Date:</strong>
          ${escapeHTML(app.departure_date)}</p>

        <p><strong>Return Date:</strong>
          ${escapeHTML(app.return_date)}</p>

        <p><strong>Status:</strong>
          ${escapeHTML(app.status)}</p>

        <p><strong>Admin Comment:</strong>
          ${escapeHTML(app.admin_comment || "None")}</p>
      </div>

      <div class="signature">
        <div class="line">Student's Signature</div>
        <div class="line">Authorised Signature</div>
      </div>

      <br><br>
      <button onclick="window.print()">Print Document</button>
    </body>
    </html>
  `);

  printWindow.document.close();
}

window.addEventListener("DOMContentLoaded", function () {
  const params = new URLSearchParams(window.location.search);

  if (params.has("admin")) {
    showAdminLogin();
  }
});
