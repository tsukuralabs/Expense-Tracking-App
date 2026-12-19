import { useEffect, useMemo, useRef, useState } from "react";
import Modal from "react-bootstrap/Modal";
import {
  useSaveExpense,
  useSuggestCategory,
} from "../../customHooks/useExpensesApi";
import { useApp } from "../../context/AppContext";

export function ExpenseModal() {
  const {
    userId,
    expenses,
    expenseModalOpen,
    editingExpense,
    closeExpenseModal,
    loadExpenses,
  } = useApp();

  const { createExpense, editExpense, loading: isSubmitting } = useSaveExpense();
  const { suggestCategory, loading: isSuggesting } = useSuggestCategory();

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [categoryManuallyEdited, setCategoryManuallyEdited] = useState(false);
  const [suggestedLabel, setSuggestedLabel] = useState(null);

  const lastSuggestedDescriptionRef = useRef("");

  const isEditing = Boolean(editingExpense);

  const recentCategories = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const item of expenses || []) {
      const name = String(item?.category || "").trim();
      const key = name.toLowerCase();
      if (name && !seen.has(key)) {
        seen.add(key);
        list.push(name);
      }
    }
    return list;
  }, [expenses]);

  useEffect(() => {
    if (expenseModalOpen && editingExpense) {
      setAmount(String(editingExpense.amount ?? ""));
      setDescription(editingExpense.description ?? "");
      setCategory(String(editingExpense.category || "").trim());
      setNote(editingExpense.note ?? "");
      setCategoryManuallyEdited(true);
      setSuggestedLabel(null);
      lastSuggestedDescriptionRef.current = "";
    } else if (expenseModalOpen) {
      setAmount("");
      setDescription("");
      setCategory("");
      setNote("");
      setCategoryManuallyEdited(false);
      setSuggestedLabel(null);
      lastSuggestedDescriptionRef.current = "";
    }
  }, [expenseModalOpen, editingExpense]);

  useEffect(() => {
    if (!expenseModalOpen || isEditing || categoryManuallyEdited) {
      return undefined;
    }

    const trimmed = description.trim();
    if (trimmed.length < 3) {
      setSuggestedLabel(null);
      lastSuggestedDescriptionRef.current = "";
      return undefined;
    }

    if (trimmed === lastSuggestedDescriptionRef.current) {
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const predicted = await suggestCategory(trimmed, controller.signal);
        if (controller.signal.aborted) return;

        const cleanCategory = String(predicted || "").trim();
        if (cleanCategory) {
          setCategory(cleanCategory);
          setSuggestedLabel(cleanCategory);
          lastSuggestedDescriptionRef.current = trimmed;
        }
      } catch (err) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        console.error("Category suggestion failed:", err);
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    expenseModalOpen,
    isEditing,
    categoryManuallyEdited,
    description,
    suggestCategory,
  ]);

  const handleClose = () => {
    if (isSubmitting) return;
    closeExpenseModal();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedDescription = description.trim();
    const trimmedCategory = category.trim();
    const trimmedNote = note.trim();
    if (!trimmedDescription || !trimmedCategory || !trimmedNote) {
      alert("Please fill in description, category, and note.");
      return;
    }

    const expenseData = {
      amount,
      description: trimmedDescription,
      category: trimmedCategory,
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
              placeholder="e.g. Go for gokarting, Lunch at Domino's"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label htmlFor="expenseCategory" className="form-label mb-0">
                Category
              </label>
              {isSuggesting && (
                <span className="text-muted small">
                  <i className="bi bi-stars me-1" />
                  Generating...
                </span>
              )}
              {!isSuggesting && suggestedLabel && (
                <span className="badge bg-light text-primary border">
                  <i className="bi bi-stars me-1" />
                  AI: {suggestedLabel}
                </span>
              )}
            </div>
            <input
              type="text"
              className="form-control"
              id="expenseCategory"
              list="expenseCategoryHistory"
              placeholder="Auto-generated from description, or type category"
              value={category}
              onChange={(e) => {
                const nextValue = e.target.value;
                setCategory(nextValue);
                setCategoryManuallyEdited(Boolean(nextValue.trim()));
                setSuggestedLabel(null);
              }}
              required
            />
            {recentCategories.length > 0 && (
              <datalist id="expenseCategoryHistory">
                {recentCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            )}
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
