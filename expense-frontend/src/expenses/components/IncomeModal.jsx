import { useEffect, useState } from "react";
import Modal from "react-bootstrap/Modal";
import { useApp } from "../../context/AppContext";
import { formatDateInputValue } from "../../utils/expenseHelpers";

const INCOME_CATEGORIES = [
  { value: "salary", label: "Salary" },
  { value: "freelance", label: "Freelance" },
  { value: "business", label: "Business" },
  { value: "investment", label: "Investment" },
  { value: "bonus", label: "Bonus" },
  { value: "gift", label: "Gift" },
  { value: "other", label: "Other" },
];

export function IncomeModal() {
  const {
    isPremium,
    incomeModalOpen,
    editingIncome,
    closeIncomeModal,
    addFrontendIncome,
    updateFrontendIncome,
  } = useApp();

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("salary");
  const [date, setDate] = useState(() => formatDateInputValue(new Date()));

  const isEditing = Boolean(editingIncome);

  useEffect(() => {
    if (incomeModalOpen && editingIncome) {
      setAmount(String(editingIncome.amount ?? ""));
      setDescription(editingIncome.description ?? "");
      setCategory(String(editingIncome.category || "salary").toLowerCase());
      setDate(
        editingIncome.date ||
          formatDateInputValue(editingIncome.createdAt || new Date()),
      );
    } else if (incomeModalOpen) {
      setAmount("");
      setDescription("");
      setCategory("salary");
      setDate(formatDateInputValue(new Date()));
    }
  }, [incomeModalOpen, editingIncome]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isPremium) return;

    const numericAmount = Number(amount);
    const trimmedDesc = description.trim();
    const effectiveDate = date || formatDateInputValue(new Date());

    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !trimmedDesc) {
      alert("Please enter a valid income amount and description.");
      return;
    }

    if (isEditing) {
      updateFrontendIncome(editingIncome.id, {
        amount: numericAmount,
        description: trimmedDesc,
        category,
        date: effectiveDate,
      });
    } else {
      addFrontendIncome({
        amount: numericAmount,
        description: trimmedDesc,
        category,
        date: effectiveDate,
      });
    }

    closeIncomeModal();
  };

  return (
    <Modal
      show={incomeModalOpen && isPremium}
      onHide={closeIncomeModal}
      centered
      id="incomeModal"
      aria-labelledby="incomeModalTitle"
    >
      <Modal.Header closeButton>
        <Modal.Title id="incomeModalTitle">
          {isEditing ? "Edit Income" : "Add Income"}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <form id="incomeForm" onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="incomeAmount" className="form-label">
              Income Amount
            </label>
            <input
              type="number"
              className="form-control"
              id="incomeAmount"
              placeholder="Enter amount"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="incomeDescription" className="form-label">
              Description
            </label>
            <input
              type="text"
              className="form-control"
              id="incomeDescription"
              placeholder="e.g. Monthly salary, Freelance project"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="incomeCategory" className="form-label">
              Category
            </label>
            <select
              className="form-select"
              id="incomeCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              {INCOME_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label htmlFor="incomeDate" className="form-label">
              Date
            </label>
            <input
              type="date"
              className="form-control"
              id="incomeDate"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="d-flex gap-2">
            <button
              type="submit"
              id="incomeSubmitBtn"
              className="btn btn-success flex-grow-1"
            >
              {isEditing ? "Update Income" : "Add Income"}
            </button>

            {isEditing && (
              <button
                type="button"
                id="incomeCancelBtn"
                className="btn btn-outline-secondary"
                onClick={closeIncomeModal}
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
