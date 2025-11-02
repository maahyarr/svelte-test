<script>
  import { products, cart } from './store.js';
  
  function addToCart(product) {
    cart.addItem(product);
  }
</script>

<style>
  .products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 2rem;
    margin-bottom: 3rem;
  }

  .product-card {
    background: white;
    border-radius: var(--border-radius);
    overflow: hidden;
    box-shadow: var(--shadow);
    transition: var(--transition);
  }

  .product-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
  }

  .product-image {
    width: 100%;
    height: 200px;
    object-fit: cover;
  }

  .product-info {
    padding: 1.5rem;
  }

  .product-title {
    font-size: 1.2rem;
    margin-bottom: 0.5rem;
    color: var(--dark);
  }

  .product-description {
    color: var(--gray);
    margin-bottom: 1rem;
    font-size: 0.9rem;
  }

  .product-price {
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--primary);
    margin-bottom: 1rem;
  }

  .add-to-cart-btn {
    background-color: var(--primary);
    color: white;
    border: none;
    padding: 0.8rem 1.5rem;
    border-radius: var(--border-radius);
    cursor: pointer;
    font-weight: 600;
    width: 100%;
    transition: var(--transition);
  }

  .add-to-cart-btn:hover {
    background-color: var(--secondary);
  }

  @media (max-width: 768px) {
    .products-grid {
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 1.5rem;
    }
  }
</style>

<div class="products-grid">
  {#each products as product (product.id)}
    <div class="product-card">
      <img src={product.image} alt={product.name} class="product-image">
      <div class="product-info">
        <h3 class="product-title">{product.name}</h3>
        <p class="product-description">{product.description}</p>
        <div class="product-price">${product.price}</div>
        <button class="add-to-cart-btn" on:click={() => addToCart(product)}>
          Add to Cart
        </button>
      </div>
    </div>
  {/each}
</div>