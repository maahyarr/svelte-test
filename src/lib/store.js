import { writable, derived } from 'svelte/store';

// Product data
export const products = [
  {
    id: 1,
    name: "Wireless Headphones",
    description: "High-quality wireless headphones with noise cancellation",
    price: 129.99,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60"
  },
  {
    id: 2,
    name: "Smart Watch",
    description: "Feature-rich smartwatch with health monitoring",
    price: 199.99,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60"
  },
  {
    id: 3,
    name: "Laptop Backpack",
    description: "Durable laptop backpack with multiple compartments",
    price: 49.99,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60"
  },
  {
    id: 4,
    name: "Bluetooth Speaker",
    description: "Portable Bluetooth speaker with excellent sound quality",
    price: 79.99,
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60"
  },
  {
    id: 5,
    name: "Fitness Tracker",
    description: "Advanced fitness tracker with heart rate monitor",
    price: 89.99,
    image: "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60"
  },
  {
    id: 6,
    name: "Phone Case",
    description: "Protective phone case with stylish design",
    price: 24.99,
    image: "https://images.unsplash.com/photo-1601593346740-925612772716?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60"
  }
];

// Cart store
function createCart() {
  const { subscribe, set, update } = writable([]);
  
  return {
    subscribe,
    addItem: (product) => update(items => {
      const existing = items.find(item => item.id === product.id);
      if (existing) {
        return items.map(item => 
          item.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...items, { ...product, quantity: 1 }];
    }),
    removeItem: (id) => update(items => items.filter(item => item.id !== id)),
    updateQuantity: (id, change) => update(items => 
      items.map(item => 
        item.id === id 
          ? { ...item, quantity: Math.max(0, item.quantity + change) }
          : item
      ).filter(item => item.quantity > 0)
    ),
    clear: () => set([])
  };
}

export const cart = createCart();

// Derived stores
export const cartCount = derived(cart, $cart => 
  $cart.reduce((total, item) => total + item.quantity, 0)
);

export const cartTotal = derived(cart, $cart => 
  $cart.reduce((total, item) => total + (item.price * item.quantity), 0)
);