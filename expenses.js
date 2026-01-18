const form = document.getElementById("expenseForm");
const list = document.getElementById("expenseList");
const totalAmount = document.getElementById("totalAmount");
const monthFilter = document.getElementById("monthFilter");
const canvas = document.getElementById("chart");
const ctx = canvas.getContext("2d");
const dateInput = document.getElementById("date");
const categorySelect = document.getElementById("category");

dateInput.value = new Date().toISOString().split("T")[0];

let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let categories = JSON.parse(localStorage.getItem("categories")) || [
  "Food", "Transport", "Shopping", "Bills", "Other"
];

/* Render Categories */
function renderCategories() {
  categorySelect.innerHTML = "";
  categories.forEach(cat => {
    const option = document.createElement("option");
    option.textContent = cat;
    categorySelect.appendChild(option);
  });
}
renderCategories();

/* Add Category */
document.getElementById("addCategoryBtn").addEventListener("click", () => {
  const input = document.getElementById("newCategory");
  const value = input.value.trim();
  if (!value || categories.includes(value)) return;

  categories.push(value);
  localStorage.setItem("categories", JSON.stringify(categories));
  input.value = "";
  renderCategories();
});

/* Add Expense */
form.addEventListener("submit", e => {
  e.preventDefault();

  const expense = {
    id: Date.now(),
    amount: Number(amount.value),
    category: categorySelect.value,
    date: date.value,
    description: description.value
  };

  expenses.push(expense);
  localStorage.setItem("expenses", JSON.stringify(expenses));

  form.reset();
  dateInput.value = new Date().toISOString().split("T")[0];
  render();
});

monthFilter.addEventListener("change", render);

/* Delete Expense */
function deleteExpense(id) {
  expenses = expenses.filter(e => e.id !== id);
  localStorage.setItem("expenses", JSON.stringify(expenses));
  render();
}

/* =======================
   RENDER (FIXED VERSION)
   ======================= */
function render() {
  list.innerHTML = "";
  let total = 0;
  const selectedMonth = monthFilter.value;

  const filtered = expenses.filter(e =>
    !selectedMonth || e.date.startsWith(selectedMonth)
  );

  if (filtered.length === 0) {
    list.innerHTML = `<p style="opacity:0.6;">No expenses found</p>`;
    totalAmount.textContent = "0";
    drawPieChart([]);
    return;
  }

  filtered.forEach(e => {
    total += e.amount;

    const li = document.createElement("li");
    li.className = "expense-item"; // ✅ REQUIRED FOR CSS

    li.innerHTML = `
      <div class="expense-info">
        <strong>₹${e.amount}</strong> – ${e.category}<br>
        ${e.date}${e.description ? " • " + e.description : ""}
      </div>
      <div class="expense-actions">
        <button onclick="deleteExpense(${e.id})">Delete</button>
      </div>
    `;

    list.appendChild(li);
  });

  totalAmount.textContent = total;
  drawPieChart(filtered);
}

/* Pie Chart */
function drawPieChart(data) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const totals = {};
  data.forEach(e => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });

  const values = Object.values(totals);
  const labels = Object.keys(totals);
  const sum = values.reduce((a, b) => a + b, 0);
  let startAngle = 0;

  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = 80;
  const colors = ["#4f7cff", "#22c55e", "#f59e0b", "#ef4444", "#a855f7"];

  values.forEach((value, i) => {
    const angle = (value / sum) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + angle);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    startAngle += angle;
  });

  labels.forEach((label, i) => {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(10, 10 + i * 18, 12, 12);
    ctx.fillStyle = "#eaeaea";
    ctx.fillText(label, 28, 20 + i * 18);
  });
}

/* Backup Download */
document.getElementById("downloadData").addEventListener("click", () => {
  const backup = {
    version: "1.1",
    createdAt: new Date().toISOString(),
    expenses,
    categories
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "expense-backup.json";
  a.click();
  URL.revokeObjectURL(url);
});

/* Backup Upload */
document.getElementById("uploadData").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = event => {
    try {
      const data = JSON.parse(event.target.result);
      expenses = data.expenses || [];
      categories = data.categories || categories;

      localStorage.setItem("expenses", JSON.stringify(expenses));
      localStorage.setItem("categories", JSON.stringify(categories));

      renderCategories();
      render();
      alert("Backup restored successfully ✅");
    } catch {
      alert("Invalid backup file ❌");
    }
  };
  reader.readAsText(file);
});

render();
