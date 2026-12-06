import {
  state,
  addFrontendIncome,
  updateFrontendIncome,
  formatDateInputValue,
} from "../../js/script.js";

let incomeModal = null;

export function IncomeModal() {
  return `
        <!-- ADD / EDIT INCOME MODAL (PREMIUM ONLY) -->
        <div class="modal fade" id="incomeModal" tabindex="-1" aria-labelledby="incomeModalTitle" aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h5 class="modal-title" id="incomeModalTitle">
                            Add Income
                        </h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close"
                        ></button>

                    </div>

                    <div class="modal-body">

                        <form id="incomeForm">

                            <!-- AMOUNT -->
                            <div class="mb-3">
                                <label for="incomeAmount" class="form-label">
                                    Income Amount
                                </label>
                                <input
                                    type="number"
                                    class="form-control"
                                    id="incomeAmount"
                                    placeholder="Enter amount"
                                    min="0.01"
                                    step="0.01"
                                    required
                                />
                            </div>

                            <!-- DESCRIPTION -->
                            <div class="mb-3">
                                <label for="incomeDescription" class="form-label">
                                    Description
                                </label>
                                <input
                                    type="text"
                                    class="form-control"
                                    id="incomeDescription"
                                    placeholder="e.g. Monthly salary, Freelance project"
                                    required
                                />
                            </div>

                            <!-- CATEGORY -->
                            <div class="mb-3">
                                <label for="incomeCategory" class="form-label">
                                    Category
                                </label>
                                <select
                                    class="form-select"
                                    id="incomeCategory"
                                    required
                                >
                                    <option value="salary">Salary</option>
                                    <option value="freelance">Freelance</option>
                                    <option value="business">Business</option>
                                    <option value="investment">Investment</option>
                                    <option value="bonus">Bonus</option>
                                    <option value="gift">Gift</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            <!-- DATE -->
                            <div class="mb-3">
                                <label for="incomeDate" class="form-label">
                                    Date
                                </label>
                                <input
                                    type="date"
                                    class="form-control"
                                    id="incomeDate"
                                    required
                                />
                            </div>

                            <!-- ACTION BUTTONS -->
                            <div class="d-flex gap-2">
                                <button
                                    type="submit"
                                    id="incomeSubmitBtn"
                                    class="btn btn-success flex-grow-1"
                                >
                                    Add Income
                                </button>

                                <button
                                    type="button"
                                    id="incomeCancelBtn"
                                    class="btn btn-outline-secondary d-none"
                                >
                                    Cancel
                                </button>
                            </div>

                        </form>

                    </div>

                </div>

            </div>

        </div>
    `;
}

export function resetIncomeForm() {
  const incomeForm = document.getElementById("incomeForm");
  const submitBtn = document.getElementById("incomeSubmitBtn");
  const cancelBtn = document.getElementById("incomeCancelBtn");
  const modalTitle = document.getElementById("incomeModalTitle");
  const dateInput = document.getElementById("incomeDate");

  state.editingIncomeId = null;
  if (incomeForm) incomeForm.reset();
  if (dateInput) dateInput.value = formatDateInputValue(new Date());
  if (submitBtn) {
    submitBtn.textContent = "Add Income";
    submitBtn.disabled = false;
  }
  if (cancelBtn) cancelBtn.classList.add("d-none");
  if (modalTitle) modalTitle.textContent = "Add Income";
}

export function openAddIncomeModal() {
  if (!state.isPremium || !incomeModal) return;
  resetIncomeForm();
  incomeModal.show();
}

export function openEditIncomeModal(income) {
  if (!state.isPremium || !incomeModal || !income) return;

  const amountInput = document.getElementById("incomeAmount");
  const descriptionInput = document.getElementById("incomeDescription");
  const categoryInput = document.getElementById("incomeCategory");
  const dateInput = document.getElementById("incomeDate");
  const submitBtn = document.getElementById("incomeSubmitBtn");
  const cancelBtn = document.getElementById("incomeCancelBtn");
  const modalTitle = document.getElementById("incomeModalTitle");

  amountInput.value = income.amount;
  descriptionInput.value = income.description;
  categoryInput.value = String(income.category || "salary").toLowerCase();
  dateInput.value =
    income.date || formatDateInputValue(income.createdAt || new Date());

  state.editingIncomeId = income.id;
  submitBtn.textContent = "Update Income";
  modalTitle.textContent = "Edit Income";
  cancelBtn.classList.remove("d-none");

  incomeModal.show();
}

export function initIncomeModal() {
  const modalElement = document.getElementById("incomeModal");
  if (!modalElement) return;

  incomeModal = new bootstrap.Modal(modalElement);

  const incomeForm = document.getElementById("incomeForm");
  const amountInput = document.getElementById("incomeAmount");
  const descriptionInput = document.getElementById("incomeDescription");
  const categoryInput = document.getElementById("incomeCategory");
  const dateInput = document.getElementById("incomeDate");
  const cancelBtn = document.getElementById("incomeCancelBtn");

  resetIncomeForm();

  incomeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.isPremium) return;

    const amount = Number(amountInput.value);
    const description = descriptionInput.value.trim();
    const category = categoryInput.value;
    const date = dateInput.value || formatDateInputValue(new Date());

    if (!Number.isFinite(amount) || amount <= 0 || !description) {
      alert("Please enter a valid income amount and description.");
      return;
    }

    if (state.editingIncomeId !== null) {
      updateFrontendIncome(state.editingIncomeId, {
        amount,
        description,
        category,
        date,
      });
    } else {
      addFrontendIncome({ amount, description, category, date });
    }

    resetIncomeForm();
    incomeModal.hide();
    window.dispatchEvent(new CustomEvent("incomeUpdated"));
  });

  cancelBtn.addEventListener("click", () => {
    resetIncomeForm();
    incomeModal.hide();
  });

  modalElement.addEventListener("hidden.bs.modal", () => {
    resetIncomeForm();
  });
}
