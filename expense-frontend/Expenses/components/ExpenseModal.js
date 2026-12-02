import { addExpense, updateExpense } from "../../api.js";
import { state } from "../../js/script.js";
import { loadExpenses } from "./ExpenseList.js";

let expenseModal = null;

export function ExpenseModal() {
  return `
        <!-- ADD / EDIT EXPENSE MODAL -->
        <div class="modal fade" id="expenseModal" tabindex="-1">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h5 class="modal-title" id="modalTitle">
                            Add Expense
                        </h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                        ></button>

                    </div>


                    <div class="modal-body">

                        <form id="expenseForm">

                            <!-- AMOUNT -->
                            <div class="mb-3">

                                <label for="expenseAmount" class="form-label">
                                    Expense Amount
                                </label>

                                <input
                                    type="number"
                                    class="form-control"
                                    id="expenseAmount"
                                    placeholder="Enter amount"
                                    min="0.01"
                                    step="0.01"
                                    required
                                />

                            </div>


                            <!-- DESCRIPTION -->
                            <div class="mb-3">

                                <label for="expenseDescription" class="form-label">
                                    Description
                                </label>

                                <input
                                    type="text"
                                    class="form-control"
                                    id="expenseDescription"
                                    placeholder="e.g. Grocery shopping"
                                    required
                                />

                            </div>


                            <!-- CATEGORY -->
                            <div class="mb-3">

                                <label for="expenseCategory" class="form-label">
                                    Category
                                </label>

                                <select
                                    class="form-select"
                                    id="expenseCategory"
                                    required
                                >
                                    <option value="fuel">Fuel</option>
                                    <option value="food">Food</option>
                                    <option value="Movie">Movie</option>
                                    <option value="electricity">Electricity</option>
                                    <option value="other">Other</option>
                                </select>

                            </div>


                            <!-- ACTION BUTTONS -->
                            <div class="d-flex gap-2">

                                <button
                                    type="submit"
                                    id="submitBtn"
                                    class="btn btn-success flex-grow-1"
                                >
                                    Add Expense
                                </button>

                                <button
                                    type="button"
                                    id="cancelBtn"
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

export function resetForm() {
  const expenseForm = document.getElementById("expenseForm");
  const submitBtn = document.getElementById("submitBtn");
  const cancelBtn = document.getElementById("cancelBtn");
  const modalTitle = document.getElementById("modalTitle");

  state.editingExpenseId = null;
  expenseForm.reset();
  submitBtn.textContent = "Add Expense";
  submitBtn.disabled = false;
  cancelBtn.classList.add("d-none");
  modalTitle.textContent = "Add Expense";
}

export function editExpense(expense) {
  const amountInput = document.getElementById("expenseAmount");
  const descriptionInput = document.getElementById("expenseDescription");
  const categoryInput = document.getElementById("expenseCategory");
  const submitBtn = document.getElementById("submitBtn");
  const cancelBtn = document.getElementById("cancelBtn");
  const modalTitle = document.getElementById("modalTitle");

  amountInput.value = expense.amount;
  descriptionInput.value = expense.description;
  categoryInput.value = expense.category;

  state.editingExpenseId = expense.id;
  submitBtn.textContent = "Update Expense";
  modalTitle.textContent = "Edit Expense";
  cancelBtn.classList.remove("d-none");

  expenseModal.show();
}

export function initExpenseModal() {
  const expenseModalElement = document.getElementById("expenseModal");
  expenseModal = new bootstrap.Modal(expenseModalElement);

  const openExpenseFormBtn = document.getElementById("openExpenseForm");
  const expenseForm = document.getElementById("expenseForm");
  const amountInput = document.getElementById("expenseAmount");
  const descriptionInput = document.getElementById("expenseDescription");
  const categoryInput = document.getElementById("expenseCategory");
  const submitBtn = document.getElementById("submitBtn");
  const cancelBtn = document.getElementById("cancelBtn");
  const modalTitle = document.getElementById("modalTitle");

  openExpenseFormBtn.addEventListener("click", () => {
    resetForm();
    modalTitle.textContent = "Add Expense";
    expenseModal.show();
  });

  expenseForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (state.isSubmitting) return;

    const expenseData = {
      amount: amountInput.value,
      description: descriptionInput.value.trim(),
      category: categoryInput.value,
      userId: state.userId,
    };

    const isEditing = state.editingExpenseId !== null;

    try {
      state.isSubmitting = true;
      submitBtn.disabled = true;
      submitBtn.textContent = isEditing ? "Updating..." : "Adding...";

      if (isEditing) {
        await updateExpense(state.editingExpenseId, expenseData, state.userId);
      } else {
        await addExpense(expenseData);
      }

      resetForm();
      expenseModal.hide();
      await loadExpenses();
    } catch (error) {
      console.error("Error saving expense:", error);
      alert(error.response?.data?.message || "Could not save expense.");
    } finally {
      state.isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = state.editingExpenseId
        ? "Update Expense"
        : "Add Expense";
    }
  });

  cancelBtn.addEventListener("click", resetForm);

  expenseModalElement.addEventListener("hidden.bs.modal", () => {
    resetForm();
  });
}
