import { useEffect, useState } from "react";
import Modal from "react-bootstrap/Modal";
import { useSaveExpense } from "../../customHooks/useExpensesApi";
import { useApp } from "../../context/AppContext";

const EXPENSE_CATEGORIES = [
  { value: "fuel", label: "Fuel" },
  { value: "food", label: "Food" },
  { value: "Movie", label: "Movie" },
  { value: "electricity", label: "Electricity" },
  { value: "other", label: "Other" },
];

export function ExpenseModal() {
  const {
    userId,
    expenseModalOpen,
    editingExpense,
    closeExpenseModal,
    loadExpenses,
  } = useApp();

  const { createExpense, editExpense, loading: isSubmitting } = useSaveExpense();

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("fuel");
  const [note, setNote] = useState("");

  const isEditing = Boolean(editingExpense);

  useEffect(() => {
    if (expenseModalOpen && editingExpense) {
      setAmount(String(editingExpense.amount ?? ""));
      setDescription(editingExpense.description ?? "");
      const matchingOption = EXPENSE_CATEGORIES.find(
        (opt) =>
          opt.value.toLowerCase() ===
          String(editingExpense.category || "").toLowerCase(),
      );
      setCategory(matchingOption ? matchingOption.value : "other");
      setNote(editingExpense.note ?? "");
    } else if (expenseModalOpen) {
      setAmount("");
      setDescription("");
      setCategory("fuel");
      setNote("");
    }
  }, [expenseModalOpen, editingExpense]);

  const handleClose = () => {
    if (isSubmitting) return;
    closeExpenseModal();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedDescription = description.trim();
    const trimmedNote = note.trim();
    if (!trimmedDescription || !trimmedNote) {
      alert("Please fill in description and note.");
      return;
    }

    const expenseData = {
      amount,
      description: trimmedDescription,
      category,
      note: trimmedNote,
      userId,
    };

    try {
      if (isEditing) {
        await editExpense(editingExpense.id, expenseData, userId);
      } else {
        await createExpense(expenseData);
      }
      closeExpenseModal();
      await loadExpenses(userId);
    } catch (error) {
      console.error("Error saving expense:", error);
      alert(error.response?.data?.message || "Could not save expense.");
    }
  };

  return (
    <Modal
      show={expenseModalOpen}
      onHide={handleClose}
      centered
      id="expenseModal"
    >
      <Modal.Header closeButton>
        <Modal.Title id="modalTitle">
          {isEditing ? "Edit Expense" : "Add Expense"}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <form id="expenseForm" onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="expenseAmount" className="form-label">
              Expense Amount
            </label>
            <input
              type="number"
              className="form-control"
              id="expenseAmount"
              placeholder="Enter amount"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="expenseDescription" className="form-label">
              Description
            </label>
            <input
              type="text"
              className="form-control"
              id="expenseDescription"
              placeholder="e.g. Grocery shopping"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="expenseCategory" className="form-label">
              Category
            </label>
            <select
              className="form-select"
              id="expenseCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              {EXPENSE_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label htmlFor="expenseNote" className="form-label">
              Note
            </label>
            <textarea
              className="form-control"
              id="expenseNote"
              rows={2}
              placeholder="Add a note for this expense"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required
            />
          </div>

          <div className="d-flex gap-2">
            <button
              type="submit"
              id="submitBtn"
              className="btn btn-success flex-grow-1"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isEditing
                  ? "Updating..."
                  : "Adding..."
                : isEditing
                  ? "Update Expense"
                  : "Add Expense"}
            </button>

            {isEditing && (
              <button
                type="button"
                id="cancelBtn"
                className="btn btn-outline-secondary"
                onClick={handleClose}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
}
