import { useApp } from "../../context/AppContext";

export function BuyPremium() {
  const { isPremium, setCheckoutModalOpen } = useApp();

  if (isPremium) return null;

  return (
    <button
      type="button"
      className="premium-btn"
      id="buyPremiumBtn"
      onClick={() => setCheckoutModalOpen(true)}
    >
      <i className="bi bi-gem" />
      <span>Buy Premium</span>
    </button>
  );
}
