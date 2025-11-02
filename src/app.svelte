<script>
  import { cartCount } from './lib/store.js';
  import Products from './lib/Products.svelte';
  import Cart from './lib/Cart.svelte';
  
  let showCart = false;
  
  function toggleCart() {
    showCart = !showCart;
  }

  // Add keyboard event handler for accessibility
  function handleKeydown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleCart();
    }
  }
</script>

<style>
  header {
    background: linear-gradient(135deg, var(--primary), var(--secondary));
    color: white;
    padding: 1.5rem 0;
    box-shadow: var(--shadow);
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .logo {
    font-size: 1.8rem;
    font-weight: 700;
    display: flex;
    align-items: center;
  }

  .cart-icon {
    position: relative;
    cursor: pointer;
    font-size: 1.5rem;
    background: rgba(255, 255, 255, 0.2);
    padding: 10px;
    border-radius: 50%;
    width: 50px;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--transition);
  }

  .cart-icon:hover {
    background: rgba(255, 255, 255, 0.3);
  }

  .cart-icon:focus {
    outline: 2px solid white;
    outline-offset: 2px;
  }

  .cart-count {
    position: absolute;
    top: -5px;
    right: -5px;
    background-color: var(--accent);
    color: white;
    border-radius: 50%;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.8rem;
    font-weight: bold;
  }

  main {
    padding: 2rem 0;
  }

  .page-title {
    text-align: center;
    margin-bottom: 2rem;
    color: var(--secondary);
  }

  footer {
    background-color: var(--dark);
    color: white;
    text-align: center;
    padding: 2rem 0;
    margin-top: 3rem;
  }
</style>

<header>
  <div class="container">
    <div class="header-content">
      <div class="logo">
        🛒 SvelteShop
      </div>
      <div 
        class="cart-icon" 
        on:click={toggleCart}
        on:keydown={handleKeydown}
        tabindex="0"
        role="button"
        aria-label="Shopping cart, {$cartCount} items"
      >
        🛍️
        {#if $cartCount > 0}
          <div class="cart-count">{$cartCount}</div>
        {/if}
      </div>
    </div>
  </div>
</header>

<main class="container">
  <h1 class="page-title">Our Products</h1>
  <Products />
</main>

<Cart {showCart} on:closeCart={() => showCart = false} />

<footer>
  <div class="container">
    <p>&copy; 2025 SvelteShop. All rights reserved.</p>
  </div>
</footer>