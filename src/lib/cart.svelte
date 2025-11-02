<script>
  import { cart, cartTotal } from './store.js';
  
  export let showCart = false;
  
  const taxRate = 0.08;
  
  $: subtotal = $cartTotal;
  $: tax = subtotal * taxRate;
  $: total = subtotal + tax;
  
  function closeCart() {
    showCart = false;
  }
  
  function checkout() {
    if ($cart.length === 0) return;
    alert(`Thank you for your purchase! Total: $${total.toFixed(2)}`);
    cart.clear();
    closeCart();
  }

  // Handle keyboard events for accessibility
  function handleOverlayKeydown(event) {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
      event.preventDefault();
      closeCart();
    }
  }
</script>

<style>
  .cart-section {
    background: white;
    border-radius: var(--border-radius);
    padding: 2rem;
    box-shadow: var(--shadow);
    margin-top: 2rem;
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90%;
    max-width: 600px;
    max-height: 80vh;
    overflow-y: auto;
    z-index: 1000;
  }

  .cart-title {
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid #eee;
    color: var(--secondary);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .close-cart {
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: var(--gray);
    padding: 5px;
    border-radius: 50%;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--transition);
  }

  .close-cart:hover {
    background-color: #f0f0f0;
  }

  .cart-items {
    margin-bottom: 2rem;
  }

  .cart-item {
    display: flex;
    align-items: center;
    padding: 1rem 0;
    border-bottom: 1px solid #eee;
  }

  .cart-item:last-child {
    border-bottom: none;
  }

  .cart-item-image {
    width: 80px;
    height: 80px;
    object-fit: cover;
    border-radius: var(--border-radius);
    margin-right: 1rem;
  }

  .cart-item-details {
    flex-grow: 1;
  }

  .cart-item-title {
    font-weight: 600;
    margin-bottom: 0.3rem;
  }

  .cart-item-price {
    color: var(--primary);
    font-weight: 600;
  }

  .cart-item-quantity {
    display: flex;
    align-items: center;
    margin-top: 0.5rem;
  }

  .quantity-btn {
    background-color: #f0f0f0;
    border: none;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-weight: bold;
    transition: var(--transition);
  }

  .quantity-btn:hover {
    background-color: #e0e0e0;
  }

  .quantity-value {
    margin: 0 0.8rem;
    font-weight: 600;
    min-width: 20px;
    text-align: center;
  }

  .remove-item {
    color: var(--accent);
    background: none;
    border: none;
    cursor: pointer;
    font-size: 1.2rem;
    margin-left: 1rem;
    padding: 5px;
    border-radius: 50%;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--transition);
  }

  .remove-item:hover {
    color: #d0006f;
    background-color: #f8f8f8;
  }

  .cart-summary {
    background-color: #f8f9fa;
    padding: 1.5rem;
    border-radius: var(--border-radius);
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 1rem;
  }

  .summary-total {
    font-weight: 700;
    font-size: 1.2rem;
    border-top: 1px solid #ddd;
    padding-top: 1rem;
    margin-top: 1rem;
  }

  .checkout-btn {
    background-color: var(--accent);
    color: white;
    border: none;
    padding: 1rem 2rem;
    border-radius: var(--border-radius);
    cursor: pointer;
    font-weight: 600;
    width: 100%;
    margin-top: 1rem;
    transition: var(--transition);
  }

  .checkout-btn:hover {
    background-color: #d0006f;
  }

  .checkout-btn:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }

  .empty-cart {
    text-align: center;
    padding: 2rem;
    color: var(--gray);
  }


  .overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 999;
  }

  @media (max-width: 768px) {
    .cart-item {
      flex-direction: column;
      align-items: flex-start;
    }
    
    .cart-item-image {
      margin-bottom: 1rem;
    }
    
    .cart-item-quantity {
      margin-top: 1rem;
    }
  }
</style>

{#if showCart}
  <div 
    class="overlay" 
    on:click={closeCart}
    on:keydown={handleOverlayKeydown}
    tabindex="0"
    role="button"
    aria-label="Close cart"
  ></div>
  <div class="cart-section">
    <h2 class="cart-title">
      Your Shopping Cart
      <button 
        class="close-cart" 
        on:click={closeCart}
        aria-label="Close cart"
      >
        ×
      </button>
    </h2>
    
    {#if $cart.length === 0}
      <div class="empty-cart">
        <div>🛒</div>
        <p>Your cart is empty</p>
      </div>
    {:else}
      <div class="cart-items">
        {#each $cart as item (item.id)}
          <div class="cart-item">
            <img src={item.image} alt={item.name} class="cart-item-image">
            <div class="cart-item-details">
              <h4 class="cart-item-title">{item.name}</h4>
              <div class="cart-item-price">${item.price}</div>
              <div class="cart-item-quantity">
                <button class="quantity-btn" on:click={() => cart.updateQuantity(item.id, -1)}>
                  -
                </button>
                <span class="quantity-value">{item.quantity}</span>
                <button class="quantity-btn" on:click={() => cart.updateQuantity(item.id, 1)}>
                  +
                </button>
              </div>
            </div>
            <button 
              class="remove-item" 
              on:click={() => cart.removeItem(item.id)}
              aria-label="Remove {item.name} from cart"
            >
              🗑️
            </button>
          </div>
        {/each}
      </div>
      
      <div class="cart-summary">
        <div class="summary-row">
          <span>Subtotal:</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        <div class="summary-row">
          <span>Tax (8%):</span>
          <span>${tax.toFixed(2)}</span>
        </div>
        <div class="summary-row summary-total">
          <span>Total:</span>
          <span>${total.toFixed(2)}</span>
        </div>
        <button class="checkout-btn" on:click={checkout}>
          Checkout
        </button>
      </div>
    {/if}
  </div>
{/if}