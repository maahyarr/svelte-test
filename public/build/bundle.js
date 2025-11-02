
(function(l, r) { if (!l || l.getElementById('livereloadscript')) return; r = l.createElement('script'); r.async = 1; r.src = '//' + (self.location.host || 'localhost').split(':')[0] + ':35729/livereload.js?snipver=1'; r.id = 'livereloadscript'; l.getElementsByTagName('head')[0].appendChild(r) })(self.document);
var app = (function () {
    'use strict';

    function noop() { }
    function add_location(element, file, line, column, char) {
        element.__svelte_meta = {
            loc: { file, line, column, char }
        };
    }
    function run(fn) {
        return fn();
    }
    function blank_object() {
        return Object.create(null);
    }
    function run_all(fns) {
        fns.forEach(run);
    }
    function is_function(thing) {
        return typeof thing === 'function';
    }
    function safe_not_equal(a, b) {
        return a != a ? b == b : a !== b || ((a && typeof a === 'object') || typeof a === 'function');
    }
    let src_url_equal_anchor;
    function src_url_equal(element_src, url) {
        if (!src_url_equal_anchor) {
            src_url_equal_anchor = document.createElement('a');
        }
        src_url_equal_anchor.href = url;
        return element_src === src_url_equal_anchor.href;
    }
    function is_empty(obj) {
        return Object.keys(obj).length === 0;
    }
    function validate_store(store, name) {
        if (store != null && typeof store.subscribe !== 'function') {
            throw new Error(`'${name}' is not a store with a 'subscribe' method`);
        }
    }
    function subscribe(store, ...callbacks) {
        if (store == null) {
            return noop;
        }
        const unsub = store.subscribe(...callbacks);
        return unsub.unsubscribe ? () => unsub.unsubscribe() : unsub;
    }
    function component_subscribe(component, store, callback) {
        component.$$.on_destroy.push(subscribe(store, callback));
    }
    function append(target, node) {
        target.appendChild(node);
    }
    function insert(target, node, anchor) {
        target.insertBefore(node, anchor || null);
    }
    function detach(node) {
        if (node.parentNode) {
            node.parentNode.removeChild(node);
        }
    }
    function element(name) {
        return document.createElement(name);
    }
    function text(data) {
        return document.createTextNode(data);
    }
    function space() {
        return text(' ');
    }
    function empty() {
        return text('');
    }
    function listen(node, event, handler, options) {
        node.addEventListener(event, handler, options);
        return () => node.removeEventListener(event, handler, options);
    }
    function attr(node, attribute, value) {
        if (value == null)
            node.removeAttribute(attribute);
        else if (node.getAttribute(attribute) !== value)
            node.setAttribute(attribute, value);
    }
    function children(element) {
        return Array.from(element.childNodes);
    }
    function custom_event(type, detail, { bubbles = false, cancelable = false } = {}) {
        const e = document.createEvent('CustomEvent');
        e.initCustomEvent(type, bubbles, cancelable, detail);
        return e;
    }

    let current_component;
    function set_current_component(component) {
        current_component = component;
    }

    const dirty_components = [];
    const binding_callbacks = [];
    let render_callbacks = [];
    const flush_callbacks = [];
    const resolved_promise = /* @__PURE__ */ Promise.resolve();
    let update_scheduled = false;
    function schedule_update() {
        if (!update_scheduled) {
            update_scheduled = true;
            resolved_promise.then(flush);
        }
    }
    function add_render_callback(fn) {
        render_callbacks.push(fn);
    }
    // flush() calls callbacks in this order:
    // 1. All beforeUpdate callbacks, in order: parents before children
    // 2. All bind:this callbacks, in reverse order: children before parents.
    // 3. All afterUpdate callbacks, in order: parents before children. EXCEPT
    //    for afterUpdates called during the initial onMount, which are called in
    //    reverse order: children before parents.
    // Since callbacks might update component values, which could trigger another
    // call to flush(), the following steps guard against this:
    // 1. During beforeUpdate, any updated components will be added to the
    //    dirty_components array and will cause a reentrant call to flush(). Because
    //    the flush index is kept outside the function, the reentrant call will pick
    //    up where the earlier call left off and go through all dirty components. The
    //    current_component value is saved and restored so that the reentrant call will
    //    not interfere with the "parent" flush() call.
    // 2. bind:this callbacks cannot trigger new flush() calls.
    // 3. During afterUpdate, any updated components will NOT have their afterUpdate
    //    callback called a second time; the seen_callbacks set, outside the flush()
    //    function, guarantees this behavior.
    const seen_callbacks = new Set();
    let flushidx = 0; // Do *not* move this inside the flush() function
    function flush() {
        // Do not reenter flush while dirty components are updated, as this can
        // result in an infinite loop. Instead, let the inner flush handle it.
        // Reentrancy is ok afterwards for bindings etc.
        if (flushidx !== 0) {
            return;
        }
        const saved_component = current_component;
        do {
            // first, call beforeUpdate functions
            // and update components
            try {
                while (flushidx < dirty_components.length) {
                    const component = dirty_components[flushidx];
                    flushidx++;
                    set_current_component(component);
                    update(component.$$);
                }
            }
            catch (e) {
                // reset dirty state to not end up in a deadlocked state and then rethrow
                dirty_components.length = 0;
                flushidx = 0;
                throw e;
            }
            set_current_component(null);
            dirty_components.length = 0;
            flushidx = 0;
            while (binding_callbacks.length)
                binding_callbacks.pop()();
            // then, once components are updated, call
            // afterUpdate functions. This may cause
            // subsequent updates...
            for (let i = 0; i < render_callbacks.length; i += 1) {
                const callback = render_callbacks[i];
                if (!seen_callbacks.has(callback)) {
                    // ...so guard against infinite loops
                    seen_callbacks.add(callback);
                    callback();
                }
            }
            render_callbacks.length = 0;
        } while (dirty_components.length);
        while (flush_callbacks.length) {
            flush_callbacks.pop()();
        }
        update_scheduled = false;
        seen_callbacks.clear();
        set_current_component(saved_component);
    }
    function update($$) {
        if ($$.fragment !== null) {
            $$.update();
            run_all($$.before_update);
            const dirty = $$.dirty;
            $$.dirty = [-1];
            $$.fragment && $$.fragment.p($$.ctx, dirty);
            $$.after_update.forEach(add_render_callback);
        }
    }
    /**
     * Useful for example to execute remaining `afterUpdate` callbacks before executing `destroy`.
     */
    function flush_render_callbacks(fns) {
        const filtered = [];
        const targets = [];
        render_callbacks.forEach((c) => fns.indexOf(c) === -1 ? filtered.push(c) : targets.push(c));
        targets.forEach((c) => c());
        render_callbacks = filtered;
    }
    const outroing = new Set();
    let outros;
    function transition_in(block, local) {
        if (block && block.i) {
            outroing.delete(block);
            block.i(local);
        }
    }
    function transition_out(block, local, detach, callback) {
        if (block && block.o) {
            if (outroing.has(block))
                return;
            outroing.add(block);
            outros.c.push(() => {
                outroing.delete(block);
                if (callback) {
                    if (detach)
                        block.d(1);
                    callback();
                }
            });
            block.o(local);
        }
        else if (callback) {
            callback();
        }
    }

    function destroy_block(block, lookup) {
        block.d(1);
        lookup.delete(block.key);
    }
    function update_keyed_each(old_blocks, dirty, get_key, dynamic, ctx, list, lookup, node, destroy, create_each_block, next, get_context) {
        let o = old_blocks.length;
        let n = list.length;
        let i = o;
        const old_indexes = {};
        while (i--)
            old_indexes[old_blocks[i].key] = i;
        const new_blocks = [];
        const new_lookup = new Map();
        const deltas = new Map();
        const updates = [];
        i = n;
        while (i--) {
            const child_ctx = get_context(ctx, list, i);
            const key = get_key(child_ctx);
            let block = lookup.get(key);
            if (!block) {
                block = create_each_block(key, child_ctx);
                block.c();
            }
            else if (dynamic) {
                // defer updates until all the DOM shuffling is done
                updates.push(() => block.p(child_ctx, dirty));
            }
            new_lookup.set(key, new_blocks[i] = block);
            if (key in old_indexes)
                deltas.set(key, Math.abs(i - old_indexes[key]));
        }
        const will_move = new Set();
        const did_move = new Set();
        function insert(block) {
            transition_in(block, 1);
            block.m(node, next);
            lookup.set(block.key, block);
            next = block.first;
            n--;
        }
        while (o && n) {
            const new_block = new_blocks[n - 1];
            const old_block = old_blocks[o - 1];
            const new_key = new_block.key;
            const old_key = old_block.key;
            if (new_block === old_block) {
                // do nothing
                next = new_block.first;
                o--;
                n--;
            }
            else if (!new_lookup.has(old_key)) {
                // remove old block
                destroy(old_block, lookup);
                o--;
            }
            else if (!lookup.has(new_key) || will_move.has(new_key)) {
                insert(new_block);
            }
            else if (did_move.has(old_key)) {
                o--;
            }
            else if (deltas.get(new_key) > deltas.get(old_key)) {
                did_move.add(new_key);
                insert(new_block);
            }
            else {
                will_move.add(old_key);
                o--;
            }
        }
        while (o--) {
            const old_block = old_blocks[o];
            if (!new_lookup.has(old_block.key))
                destroy(old_block, lookup);
        }
        while (n)
            insert(new_blocks[n - 1]);
        run_all(updates);
        return new_blocks;
    }
    function validate_each_keys(ctx, list, get_context, get_key) {
        const keys = new Set();
        for (let i = 0; i < list.length; i++) {
            const key = get_key(get_context(ctx, list, i));
            if (keys.has(key)) {
                throw new Error('Cannot have duplicate keys in a keyed each');
            }
            keys.add(key);
        }
    }
    function create_component(block) {
        block && block.c();
    }
    function mount_component(component, target, anchor, customElement) {
        const { fragment, after_update } = component.$$;
        fragment && fragment.m(target, anchor);
        if (!customElement) {
            // onMount happens before the initial afterUpdate
            add_render_callback(() => {
                const new_on_destroy = component.$$.on_mount.map(run).filter(is_function);
                // if the component was destroyed immediately
                // it will update the `$$.on_destroy` reference to `null`.
                // the destructured on_destroy may still reference to the old array
                if (component.$$.on_destroy) {
                    component.$$.on_destroy.push(...new_on_destroy);
                }
                else {
                    // Edge case - component was destroyed immediately,
                    // most likely as a result of a binding initialising
                    run_all(new_on_destroy);
                }
                component.$$.on_mount = [];
            });
        }
        after_update.forEach(add_render_callback);
    }
    function destroy_component(component, detaching) {
        const $$ = component.$$;
        if ($$.fragment !== null) {
            flush_render_callbacks($$.after_update);
            run_all($$.on_destroy);
            $$.fragment && $$.fragment.d(detaching);
            // TODO null out other refs, including component.$$ (but need to
            // preserve final state?)
            $$.on_destroy = $$.fragment = null;
            $$.ctx = [];
        }
    }
    function make_dirty(component, i) {
        if (component.$$.dirty[0] === -1) {
            dirty_components.push(component);
            schedule_update();
            component.$$.dirty.fill(0);
        }
        component.$$.dirty[(i / 31) | 0] |= (1 << (i % 31));
    }
    function init(component, options, instance, create_fragment, not_equal, props, append_styles, dirty = [-1]) {
        const parent_component = current_component;
        set_current_component(component);
        const $$ = component.$$ = {
            fragment: null,
            ctx: [],
            // state
            props,
            update: noop,
            not_equal,
            bound: blank_object(),
            // lifecycle
            on_mount: [],
            on_destroy: [],
            on_disconnect: [],
            before_update: [],
            after_update: [],
            context: new Map(options.context || (parent_component ? parent_component.$$.context : [])),
            // everything else
            callbacks: blank_object(),
            dirty,
            skip_bound: false,
            root: options.target || parent_component.$$.root
        };
        append_styles && append_styles($$.root);
        let ready = false;
        $$.ctx = instance
            ? instance(component, options.props || {}, (i, ret, ...rest) => {
                const value = rest.length ? rest[0] : ret;
                if ($$.ctx && not_equal($$.ctx[i], $$.ctx[i] = value)) {
                    if (!$$.skip_bound && $$.bound[i])
                        $$.bound[i](value);
                    if (ready)
                        make_dirty(component, i);
                }
                return ret;
            })
            : [];
        $$.update();
        ready = true;
        run_all($$.before_update);
        // `false` as a special case of no DOM component
        $$.fragment = create_fragment ? create_fragment($$.ctx) : false;
        if (options.target) {
            if (options.hydrate) {
                const nodes = children(options.target);
                // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                $$.fragment && $$.fragment.l(nodes);
                nodes.forEach(detach);
            }
            else {
                // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                $$.fragment && $$.fragment.c();
            }
            if (options.intro)
                transition_in(component.$$.fragment);
            mount_component(component, options.target, options.anchor, options.customElement);
            flush();
        }
        set_current_component(parent_component);
    }
    /**
     * Base class for Svelte components. Used when dev=false.
     */
    class SvelteComponent {
        $destroy() {
            destroy_component(this, 1);
            this.$destroy = noop;
        }
        $on(type, callback) {
            if (!is_function(callback)) {
                return noop;
            }
            const callbacks = (this.$$.callbacks[type] || (this.$$.callbacks[type] = []));
            callbacks.push(callback);
            return () => {
                const index = callbacks.indexOf(callback);
                if (index !== -1)
                    callbacks.splice(index, 1);
            };
        }
        $set($$props) {
            if (this.$$set && !is_empty($$props)) {
                this.$$.skip_bound = true;
                this.$$set($$props);
                this.$$.skip_bound = false;
            }
        }
    }

    function dispatch_dev(type, detail) {
        document.dispatchEvent(custom_event(type, Object.assign({ version: '3.59.2' }, detail), { bubbles: true }));
    }
    function append_dev(target, node) {
        dispatch_dev('SvelteDOMInsert', { target, node });
        append(target, node);
    }
    function insert_dev(target, node, anchor) {
        dispatch_dev('SvelteDOMInsert', { target, node, anchor });
        insert(target, node, anchor);
    }
    function detach_dev(node) {
        dispatch_dev('SvelteDOMRemove', { node });
        detach(node);
    }
    function listen_dev(node, event, handler, options, has_prevent_default, has_stop_propagation, has_stop_immediate_propagation) {
        const modifiers = options === true ? ['capture'] : options ? Array.from(Object.keys(options)) : [];
        if (has_prevent_default)
            modifiers.push('preventDefault');
        if (has_stop_propagation)
            modifiers.push('stopPropagation');
        if (has_stop_immediate_propagation)
            modifiers.push('stopImmediatePropagation');
        dispatch_dev('SvelteDOMAddEventListener', { node, event, handler, modifiers });
        const dispose = listen(node, event, handler, options);
        return () => {
            dispatch_dev('SvelteDOMRemoveEventListener', { node, event, handler, modifiers });
            dispose();
        };
    }
    function attr_dev(node, attribute, value) {
        attr(node, attribute, value);
        if (value == null)
            dispatch_dev('SvelteDOMRemoveAttribute', { node, attribute });
        else
            dispatch_dev('SvelteDOMSetAttribute', { node, attribute, value });
    }
    function set_data_dev(text, data) {
        data = '' + data;
        if (text.data === data)
            return;
        dispatch_dev('SvelteDOMSetData', { node: text, data });
        text.data = data;
    }
    function validate_each_argument(arg) {
        if (typeof arg !== 'string' && !(arg && typeof arg === 'object' && 'length' in arg)) {
            let msg = '{#each} only iterates over array-like objects.';
            if (typeof Symbol === 'function' && arg && Symbol.iterator in arg) {
                msg += ' You can use a spread to convert this iterable into an array.';
            }
            throw new Error(msg);
        }
    }
    function validate_slots(name, slot, keys) {
        for (const slot_key of Object.keys(slot)) {
            if (!~keys.indexOf(slot_key)) {
                console.warn(`<${name}> received an unexpected slot "${slot_key}".`);
            }
        }
    }
    /**
     * Base class for Svelte components with some minor dev-enhancements. Used when dev=true.
     */
    class SvelteComponentDev extends SvelteComponent {
        constructor(options) {
            if (!options || (!options.target && !options.$$inline)) {
                throw new Error("'target' is a required option");
            }
            super();
        }
        $destroy() {
            super.$destroy();
            this.$destroy = () => {
                console.warn('Component was already destroyed'); // eslint-disable-line no-console
            };
        }
        $capture_state() { }
        $inject_state() { }
    }

    const subscriber_queue = [];
    /**
     * Creates a `Readable` store that allows reading by subscription.
     * @param value initial value
     * @param {StartStopNotifier} [start]
     */
    function readable(value, start) {
        return {
            subscribe: writable(value, start).subscribe
        };
    }
    /**
     * Create a `Writable` store that allows both updating and reading by subscription.
     * @param {*=}value initial value
     * @param {StartStopNotifier=} start
     */
    function writable(value, start = noop) {
        let stop;
        const subscribers = new Set();
        function set(new_value) {
            if (safe_not_equal(value, new_value)) {
                value = new_value;
                if (stop) { // store is ready
                    const run_queue = !subscriber_queue.length;
                    for (const subscriber of subscribers) {
                        subscriber[1]();
                        subscriber_queue.push(subscriber, value);
                    }
                    if (run_queue) {
                        for (let i = 0; i < subscriber_queue.length; i += 2) {
                            subscriber_queue[i][0](subscriber_queue[i + 1]);
                        }
                        subscriber_queue.length = 0;
                    }
                }
            }
        }
        function update(fn) {
            set(fn(value));
        }
        function subscribe(run, invalidate = noop) {
            const subscriber = [run, invalidate];
            subscribers.add(subscriber);
            if (subscribers.size === 1) {
                stop = start(set) || noop;
            }
            run(value);
            return () => {
                subscribers.delete(subscriber);
                if (subscribers.size === 0 && stop) {
                    stop();
                    stop = null;
                }
            };
        }
        return { set, update, subscribe };
    }
    function derived(stores, fn, initial_value) {
        const single = !Array.isArray(stores);
        const stores_array = single
            ? [stores]
            : stores;
        const auto = fn.length < 2;
        return readable(initial_value, (set) => {
            let started = false;
            const values = [];
            let pending = 0;
            let cleanup = noop;
            const sync = () => {
                if (pending) {
                    return;
                }
                cleanup();
                const result = fn(single ? values[0] : values, set);
                if (auto) {
                    set(result);
                }
                else {
                    cleanup = is_function(result) ? result : noop;
                }
            };
            const unsubscribers = stores_array.map((store, i) => subscribe(store, (value) => {
                values[i] = value;
                pending &= ~(1 << i);
                if (started) {
                    sync();
                }
            }, () => {
                pending |= (1 << i);
            }));
            started = true;
            sync();
            return function stop() {
                run_all(unsubscribers);
                cleanup();
                // We need to set this to false because callbacks can still happen despite having unsubscribed:
                // Callbacks might already be placed in the queue which doesn't know it should no longer
                // invoke this derived store.
                started = false;
            };
        });
    }

    // Product data
    const products = [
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

    const cart = createCart();

    // Derived stores
    const cartCount = derived(cart, $cart => 
      $cart.reduce((total, item) => total + item.quantity, 0)
    );

    const cartTotal = derived(cart, $cart => 
      $cart.reduce((total, item) => total + (item.price * item.quantity), 0)
    );

    /* src\lib\Products.svelte generated by Svelte v3.59.2 */
    const file$2 = "src\\lib\\Products.svelte";

    function get_each_context$1(ctx, list, i) {
    	const child_ctx = ctx.slice();
    	child_ctx[2] = list[i];
    	return child_ctx;
    }

    // (84:2) {#each products as product (product.id)}
    function create_each_block$1(key_1, ctx) {
    	let div2;
    	let img;
    	let img_src_value;
    	let t0;
    	let div1;
    	let h3;
    	let t1_value = /*product*/ ctx[2].name + "";
    	let t1;
    	let t2;
    	let p;
    	let t3_value = /*product*/ ctx[2].description + "";
    	let t3;
    	let t4;
    	let div0;
    	let t5;
    	let t6_value = /*product*/ ctx[2].price + "";
    	let t6;
    	let t7;
    	let button;
    	let t9;
    	let mounted;
    	let dispose;

    	function click_handler() {
    		return /*click_handler*/ ctx[1](/*product*/ ctx[2]);
    	}

    	const block = {
    		key: key_1,
    		first: null,
    		c: function create() {
    			div2 = element("div");
    			img = element("img");
    			t0 = space();
    			div1 = element("div");
    			h3 = element("h3");
    			t1 = text(t1_value);
    			t2 = space();
    			p = element("p");
    			t3 = text(t3_value);
    			t4 = space();
    			div0 = element("div");
    			t5 = text("$");
    			t6 = text(t6_value);
    			t7 = space();
    			button = element("button");
    			button.textContent = "Add to Cart";
    			t9 = space();
    			if (!src_url_equal(img.src, img_src_value = /*product*/ ctx[2].image)) attr_dev(img, "src", img_src_value);
    			attr_dev(img, "alt", /*product*/ ctx[2].name);
    			attr_dev(img, "class", "product-image svelte-ptfnot");
    			add_location(img, file$2, 85, 6, 1711);
    			attr_dev(h3, "class", "product-title svelte-ptfnot");
    			add_location(h3, file$2, 87, 8, 1821);
    			attr_dev(p, "class", "product-description svelte-ptfnot");
    			add_location(p, file$2, 88, 8, 1876);
    			attr_dev(div0, "class", "product-price svelte-ptfnot");
    			add_location(div0, file$2, 89, 8, 1942);
    			attr_dev(button, "class", "add-to-cart-btn svelte-ptfnot");
    			add_location(button, file$2, 90, 8, 2001);
    			attr_dev(div1, "class", "product-info svelte-ptfnot");
    			add_location(div1, file$2, 86, 6, 1785);
    			attr_dev(div2, "class", "product-card svelte-ptfnot");
    			add_location(div2, file$2, 84, 4, 1677);
    			this.first = div2;
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, div2, anchor);
    			append_dev(div2, img);
    			append_dev(div2, t0);
    			append_dev(div2, div1);
    			append_dev(div1, h3);
    			append_dev(h3, t1);
    			append_dev(div1, t2);
    			append_dev(div1, p);
    			append_dev(p, t3);
    			append_dev(div1, t4);
    			append_dev(div1, div0);
    			append_dev(div0, t5);
    			append_dev(div0, t6);
    			append_dev(div1, t7);
    			append_dev(div1, button);
    			append_dev(div2, t9);

    			if (!mounted) {
    				dispose = listen_dev(button, "click", click_handler, false, false, false, false);
    				mounted = true;
    			}
    		},
    		p: function update(new_ctx, dirty) {
    			ctx = new_ctx;
    		},
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(div2);
    			mounted = false;
    			dispose();
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_each_block$1.name,
    		type: "each",
    		source: "(84:2) {#each products as product (product.id)}",
    		ctx
    	});

    	return block;
    }

    function create_fragment$2(ctx) {
    	let div;
    	let each_blocks = [];
    	let each_1_lookup = new Map();
    	let each_value = products;
    	validate_each_argument(each_value);
    	const get_key = ctx => /*product*/ ctx[2].id;
    	validate_each_keys(ctx, each_value, get_each_context$1, get_key);

    	for (let i = 0; i < each_value.length; i += 1) {
    		let child_ctx = get_each_context$1(ctx, each_value, i);
    		let key = get_key(child_ctx);
    		each_1_lookup.set(key, each_blocks[i] = create_each_block$1(key, child_ctx));
    	}

    	const block = {
    		c: function create() {
    			div = element("div");

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].c();
    			}

    			attr_dev(div, "class", "products-grid svelte-ptfnot");
    			add_location(div, file$2, 82, 0, 1600);
    		},
    		l: function claim(nodes) {
    			throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, div, anchor);

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				if (each_blocks[i]) {
    					each_blocks[i].m(div, null);
    				}
    			}
    		},
    		p: function update(ctx, [dirty]) {
    			if (dirty & /*addToCart, products*/ 1) {
    				each_value = products;
    				validate_each_argument(each_value);
    				validate_each_keys(ctx, each_value, get_each_context$1, get_key);
    				each_blocks = update_keyed_each(each_blocks, dirty, get_key, 1, ctx, each_value, each_1_lookup, div, destroy_block, create_each_block$1, null, get_each_context$1);
    			}
    		},
    		i: noop,
    		o: noop,
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(div);

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].d();
    			}
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_fragment$2.name,
    		type: "component",
    		source: "",
    		ctx
    	});

    	return block;
    }

    function instance$2($$self, $$props, $$invalidate) {
    	let { $$slots: slots = {}, $$scope } = $$props;
    	validate_slots('Products', slots, []);

    	function addToCart(product) {
    		cart.addItem(product);
    	}

    	const writable_props = [];

    	Object.keys($$props).forEach(key => {
    		if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<Products> was created with unknown prop '${key}'`);
    	});

    	const click_handler = product => addToCart(product);
    	$$self.$capture_state = () => ({ products, cart, addToCart });
    	return [addToCart, click_handler];
    }

    class Products extends SvelteComponentDev {
    	constructor(options) {
    		super(options);
    		init(this, options, instance$2, create_fragment$2, safe_not_equal, {});

    		dispatch_dev("SvelteRegisterComponent", {
    			component: this,
    			tagName: "Products",
    			options,
    			id: create_fragment$2.name
    		});
    	}
    }

    /* src\lib\Cart.svelte generated by Svelte v3.59.2 */
    const file$1 = "src\\lib\\Cart.svelte";

    function get_each_context(ctx, list, i) {
    	const child_ctx = ctx.slice();
    	child_ctx[12] = list[i];
    	return child_ctx;
    }

    // (245:0) {#if showCart}
    function create_if_block$1(ctx) {
    	let div0;
    	let t0;
    	let div1;
    	let h2;
    	let t1;
    	let button;
    	let t3;
    	let mounted;
    	let dispose;

    	function select_block_type(ctx, dirty) {
    		if (/*$cart*/ ctx[4].length === 0) return create_if_block_1;
    		return create_else_block;
    	}

    	let current_block_type = select_block_type(ctx);
    	let if_block = current_block_type(ctx);

    	const block = {
    		c: function create() {
    			div0 = element("div");
    			t0 = space();
    			div1 = element("div");
    			h2 = element("h2");
    			t1 = text("Your Shopping Cart\r\n      ");
    			button = element("button");
    			button.textContent = "×";
    			t3 = space();
    			if_block.c();
    			attr_dev(div0, "class", "overlay svelte-qrhu03");
    			attr_dev(div0, "tabindex", "0");
    			attr_dev(div0, "role", "button");
    			attr_dev(div0, "aria-label", "Close cart");
    			add_location(div0, file$1, 245, 2, 4695);
    			attr_dev(button, "class", "close-cart svelte-qrhu03");
    			attr_dev(button, "aria-label", "Close cart");
    			add_location(button, file$1, 256, 6, 4957);
    			attr_dev(h2, "class", "cart-title svelte-qrhu03");
    			add_location(h2, file$1, 254, 4, 4900);
    			attr_dev(div1, "class", "cart-section svelte-qrhu03");
    			add_location(div1, file$1, 253, 2, 4868);
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, div0, anchor);
    			insert_dev(target, t0, anchor);
    			insert_dev(target, div1, anchor);
    			append_dev(div1, h2);
    			append_dev(h2, t1);
    			append_dev(h2, button);
    			append_dev(div1, t3);
    			if_block.m(div1, null);

    			if (!mounted) {
    				dispose = [
    					listen_dev(div0, "click", /*closeCart*/ ctx[5], false, false, false, false),
    					listen_dev(div0, "keydown", /*handleOverlayKeydown*/ ctx[7], false, false, false, false),
    					listen_dev(button, "click", /*closeCart*/ ctx[5], false, false, false, false)
    				];

    				mounted = true;
    			}
    		},
    		p: function update(ctx, dirty) {
    			if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block) {
    				if_block.p(ctx, dirty);
    			} else {
    				if_block.d(1);
    				if_block = current_block_type(ctx);

    				if (if_block) {
    					if_block.c();
    					if_block.m(div1, null);
    				}
    			}
    		},
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(div0);
    			if (detaching) detach_dev(t0);
    			if (detaching) detach_dev(div1);
    			if_block.d();
    			mounted = false;
    			run_all(dispose);
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_if_block$1.name,
    		type: "if",
    		source: "(245:0) {#if showCart}",
    		ctx
    	});

    	return block;
    }

    // (271:4) {:else}
    function create_else_block(ctx) {
    	let div0;
    	let each_blocks = [];
    	let each_1_lookup = new Map();
    	let t0;
    	let div4;
    	let div1;
    	let span0;
    	let t2;
    	let span1;
    	let t3;
    	let t4_value = /*subtotal*/ ctx[2].toFixed(2) + "";
    	let t4;
    	let t5;
    	let div2;
    	let span2;
    	let t7;
    	let span3;
    	let t8;
    	let t9_value = /*tax*/ ctx[1].toFixed(2) + "";
    	let t9;
    	let t10;
    	let div3;
    	let span4;
    	let t12;
    	let span5;
    	let t13;
    	let t14_value = /*total*/ ctx[3].toFixed(2) + "";
    	let t14;
    	let t15;
    	let button;
    	let mounted;
    	let dispose;
    	let each_value = /*$cart*/ ctx[4];
    	validate_each_argument(each_value);
    	const get_key = ctx => /*item*/ ctx[12].id;
    	validate_each_keys(ctx, each_value, get_each_context, get_key);

    	for (let i = 0; i < each_value.length; i += 1) {
    		let child_ctx = get_each_context(ctx, each_value, i);
    		let key = get_key(child_ctx);
    		each_1_lookup.set(key, each_blocks[i] = create_each_block(key, child_ctx));
    	}

    	const block = {
    		c: function create() {
    			div0 = element("div");

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].c();
    			}

    			t0 = space();
    			div4 = element("div");
    			div1 = element("div");
    			span0 = element("span");
    			span0.textContent = "Subtotal:";
    			t2 = space();
    			span1 = element("span");
    			t3 = text("$");
    			t4 = text(t4_value);
    			t5 = space();
    			div2 = element("div");
    			span2 = element("span");
    			span2.textContent = "Tax (8%):";
    			t7 = space();
    			span3 = element("span");
    			t8 = text("$");
    			t9 = text(t9_value);
    			t10 = space();
    			div3 = element("div");
    			span4 = element("span");
    			span4.textContent = "Total:";
    			t12 = space();
    			span5 = element("span");
    			t13 = text("$");
    			t14 = text(t14_value);
    			t15 = space();
    			button = element("button");
    			button.textContent = "Checkout";
    			attr_dev(div0, "class", "cart-items svelte-qrhu03");
    			add_location(div0, file$1, 271, 6, 5266);
    			add_location(span0, file$1, 301, 10, 6426);
    			add_location(span1, file$1, 302, 10, 6460);
    			attr_dev(div1, "class", "summary-row svelte-qrhu03");
    			add_location(div1, file$1, 300, 8, 6389);
    			add_location(span2, file$1, 305, 10, 6558);
    			add_location(span3, file$1, 306, 10, 6592);
    			attr_dev(div2, "class", "summary-row svelte-qrhu03");
    			add_location(div2, file$1, 304, 8, 6521);
    			add_location(span4, file$1, 309, 10, 6699);
    			add_location(span5, file$1, 310, 10, 6730);
    			attr_dev(div3, "class", "summary-row summary-total svelte-qrhu03");
    			add_location(div3, file$1, 308, 8, 6648);
    			attr_dev(button, "class", "checkout-btn svelte-qrhu03");
    			add_location(button, file$1, 312, 8, 6788);
    			attr_dev(div4, "class", "cart-summary svelte-qrhu03");
    			add_location(div4, file$1, 299, 6, 6353);
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, div0, anchor);

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				if (each_blocks[i]) {
    					each_blocks[i].m(div0, null);
    				}
    			}

    			insert_dev(target, t0, anchor);
    			insert_dev(target, div4, anchor);
    			append_dev(div4, div1);
    			append_dev(div1, span0);
    			append_dev(div1, t2);
    			append_dev(div1, span1);
    			append_dev(span1, t3);
    			append_dev(span1, t4);
    			append_dev(div4, t5);
    			append_dev(div4, div2);
    			append_dev(div2, span2);
    			append_dev(div2, t7);
    			append_dev(div2, span3);
    			append_dev(span3, t8);
    			append_dev(span3, t9);
    			append_dev(div4, t10);
    			append_dev(div4, div3);
    			append_dev(div3, span4);
    			append_dev(div3, t12);
    			append_dev(div3, span5);
    			append_dev(span5, t13);
    			append_dev(span5, t14);
    			append_dev(div4, t15);
    			append_dev(div4, button);

    			if (!mounted) {
    				dispose = listen_dev(button, "click", /*checkout*/ ctx[6], false, false, false, false);
    				mounted = true;
    			}
    		},
    		p: function update(ctx, dirty) {
    			if (dirty & /*$cart, cart*/ 16) {
    				each_value = /*$cart*/ ctx[4];
    				validate_each_argument(each_value);
    				validate_each_keys(ctx, each_value, get_each_context, get_key);
    				each_blocks = update_keyed_each(each_blocks, dirty, get_key, 1, ctx, each_value, each_1_lookup, div0, destroy_block, create_each_block, null, get_each_context);
    			}

    			if (dirty & /*subtotal*/ 4 && t4_value !== (t4_value = /*subtotal*/ ctx[2].toFixed(2) + "")) set_data_dev(t4, t4_value);
    			if (dirty & /*tax*/ 2 && t9_value !== (t9_value = /*tax*/ ctx[1].toFixed(2) + "")) set_data_dev(t9, t9_value);
    			if (dirty & /*total*/ 8 && t14_value !== (t14_value = /*total*/ ctx[3].toFixed(2) + "")) set_data_dev(t14, t14_value);
    		},
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(div0);

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].d();
    			}

    			if (detaching) detach_dev(t0);
    			if (detaching) detach_dev(div4);
    			mounted = false;
    			dispose();
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_else_block.name,
    		type: "else",
    		source: "(271:4) {:else}",
    		ctx
    	});

    	return block;
    }

    // (266:4) {#if $cart.length === 0}
    function create_if_block_1(ctx) {
    	let div1;
    	let div0;
    	let t1;
    	let p;

    	const block = {
    		c: function create() {
    			div1 = element("div");
    			div0 = element("div");
    			div0.textContent = "🛒";
    			t1 = space();
    			p = element("p");
    			p.textContent = "Your cart is empty";
    			add_location(div0, file$1, 267, 8, 5183);
    			add_location(p, file$1, 268, 8, 5206);
    			attr_dev(div1, "class", "empty-cart svelte-qrhu03");
    			add_location(div1, file$1, 266, 6, 5149);
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, div1, anchor);
    			append_dev(div1, div0);
    			append_dev(div1, t1);
    			append_dev(div1, p);
    		},
    		p: noop,
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(div1);
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_if_block_1.name,
    		type: "if",
    		source: "(266:4) {#if $cart.length === 0}",
    		ctx
    	});

    	return block;
    }

    // (273:8) {#each $cart as item (item.id)}
    function create_each_block(key_1, ctx) {
    	let div3;
    	let img;
    	let img_src_value;
    	let img_alt_value;
    	let t0;
    	let div2;
    	let h4;
    	let t1_value = /*item*/ ctx[12].name + "";
    	let t1;
    	let t2;
    	let div0;
    	let t3;
    	let t4_value = /*item*/ ctx[12].price + "";
    	let t4;
    	let t5;
    	let div1;
    	let button0;
    	let t7;
    	let span;
    	let t8_value = /*item*/ ctx[12].quantity + "";
    	let t8;
    	let t9;
    	let button1;
    	let t11;
    	let button2;
    	let t12;
    	let button2_aria_label_value;
    	let t13;
    	let mounted;
    	let dispose;

    	function click_handler() {
    		return /*click_handler*/ ctx[9](/*item*/ ctx[12]);
    	}

    	function click_handler_1() {
    		return /*click_handler_1*/ ctx[10](/*item*/ ctx[12]);
    	}

    	function click_handler_2() {
    		return /*click_handler_2*/ ctx[11](/*item*/ ctx[12]);
    	}

    	const block = {
    		key: key_1,
    		first: null,
    		c: function create() {
    			div3 = element("div");
    			img = element("img");
    			t0 = space();
    			div2 = element("div");
    			h4 = element("h4");
    			t1 = text(t1_value);
    			t2 = space();
    			div0 = element("div");
    			t3 = text("$");
    			t4 = text(t4_value);
    			t5 = space();
    			div1 = element("div");
    			button0 = element("button");
    			button0.textContent = "-";
    			t7 = space();
    			span = element("span");
    			t8 = text(t8_value);
    			t9 = space();
    			button1 = element("button");
    			button1.textContent = "+";
    			t11 = space();
    			button2 = element("button");
    			t12 = text("🗑️");
    			t13 = space();
    			if (!src_url_equal(img.src, img_src_value = /*item*/ ctx[12].image)) attr_dev(img, "src", img_src_value);
    			attr_dev(img, "alt", img_alt_value = /*item*/ ctx[12].name);
    			attr_dev(img, "class", "cart-item-image svelte-qrhu03");
    			add_location(img, file$1, 274, 12, 5380);
    			attr_dev(h4, "class", "cart-item-title svelte-qrhu03");
    			add_location(h4, file$1, 276, 14, 5503);
    			attr_dev(div0, "class", "cart-item-price svelte-qrhu03");
    			add_location(div0, file$1, 277, 14, 5563);
    			attr_dev(button0, "class", "quantity-btn svelte-qrhu03");
    			add_location(button0, file$1, 279, 16, 5677);
    			attr_dev(span, "class", "quantity-value svelte-qrhu03");
    			add_location(span, file$1, 282, 16, 5822);
    			attr_dev(button1, "class", "quantity-btn svelte-qrhu03");
    			add_location(button1, file$1, 283, 16, 5891);
    			attr_dev(div1, "class", "cart-item-quantity svelte-qrhu03");
    			add_location(div1, file$1, 278, 14, 5627);
    			attr_dev(div2, "class", "cart-item-details svelte-qrhu03");
    			add_location(div2, file$1, 275, 12, 5456);
    			attr_dev(button2, "class", "remove-item svelte-qrhu03");
    			attr_dev(button2, "aria-label", button2_aria_label_value = "Remove " + /*item*/ ctx[12].name + " from cart");
    			add_location(button2, file$1, 288, 12, 6073);
    			attr_dev(div3, "class", "cart-item svelte-qrhu03");
    			add_location(div3, file$1, 273, 10, 5343);
    			this.first = div3;
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, div3, anchor);
    			append_dev(div3, img);
    			append_dev(div3, t0);
    			append_dev(div3, div2);
    			append_dev(div2, h4);
    			append_dev(h4, t1);
    			append_dev(div2, t2);
    			append_dev(div2, div0);
    			append_dev(div0, t3);
    			append_dev(div0, t4);
    			append_dev(div2, t5);
    			append_dev(div2, div1);
    			append_dev(div1, button0);
    			append_dev(div1, t7);
    			append_dev(div1, span);
    			append_dev(span, t8);
    			append_dev(div1, t9);
    			append_dev(div1, button1);
    			append_dev(div3, t11);
    			append_dev(div3, button2);
    			append_dev(button2, t12);
    			append_dev(div3, t13);

    			if (!mounted) {
    				dispose = [
    					listen_dev(button0, "click", click_handler, false, false, false, false),
    					listen_dev(button1, "click", click_handler_1, false, false, false, false),
    					listen_dev(button2, "click", click_handler_2, false, false, false, false)
    				];

    				mounted = true;
    			}
    		},
    		p: function update(new_ctx, dirty) {
    			ctx = new_ctx;

    			if (dirty & /*$cart*/ 16 && !src_url_equal(img.src, img_src_value = /*item*/ ctx[12].image)) {
    				attr_dev(img, "src", img_src_value);
    			}

    			if (dirty & /*$cart*/ 16 && img_alt_value !== (img_alt_value = /*item*/ ctx[12].name)) {
    				attr_dev(img, "alt", img_alt_value);
    			}

    			if (dirty & /*$cart*/ 16 && t1_value !== (t1_value = /*item*/ ctx[12].name + "")) set_data_dev(t1, t1_value);
    			if (dirty & /*$cart*/ 16 && t4_value !== (t4_value = /*item*/ ctx[12].price + "")) set_data_dev(t4, t4_value);
    			if (dirty & /*$cart*/ 16 && t8_value !== (t8_value = /*item*/ ctx[12].quantity + "")) set_data_dev(t8, t8_value);

    			if (dirty & /*$cart*/ 16 && button2_aria_label_value !== (button2_aria_label_value = "Remove " + /*item*/ ctx[12].name + " from cart")) {
    				attr_dev(button2, "aria-label", button2_aria_label_value);
    			}
    		},
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(div3);
    			mounted = false;
    			run_all(dispose);
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_each_block.name,
    		type: "each",
    		source: "(273:8) {#each $cart as item (item.id)}",
    		ctx
    	});

    	return block;
    }

    function create_fragment$1(ctx) {
    	let if_block_anchor;
    	let if_block = /*showCart*/ ctx[0] && create_if_block$1(ctx);

    	const block = {
    		c: function create() {
    			if (if_block) if_block.c();
    			if_block_anchor = empty();
    		},
    		l: function claim(nodes) {
    			throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
    		},
    		m: function mount(target, anchor) {
    			if (if_block) if_block.m(target, anchor);
    			insert_dev(target, if_block_anchor, anchor);
    		},
    		p: function update(ctx, [dirty]) {
    			if (/*showCart*/ ctx[0]) {
    				if (if_block) {
    					if_block.p(ctx, dirty);
    				} else {
    					if_block = create_if_block$1(ctx);
    					if_block.c();
    					if_block.m(if_block_anchor.parentNode, if_block_anchor);
    				}
    			} else if (if_block) {
    				if_block.d(1);
    				if_block = null;
    			}
    		},
    		i: noop,
    		o: noop,
    		d: function destroy(detaching) {
    			if (if_block) if_block.d(detaching);
    			if (detaching) detach_dev(if_block_anchor);
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_fragment$1.name,
    		type: "component",
    		source: "",
    		ctx
    	});

    	return block;
    }

    const taxRate = 0.08;

    function instance$1($$self, $$props, $$invalidate) {
    	let subtotal;
    	let tax;
    	let total;
    	let $cart;
    	let $cartTotal;
    	validate_store(cart, 'cart');
    	component_subscribe($$self, cart, $$value => $$invalidate(4, $cart = $$value));
    	validate_store(cartTotal, 'cartTotal');
    	component_subscribe($$self, cartTotal, $$value => $$invalidate(8, $cartTotal = $$value));
    	let { $$slots: slots = {}, $$scope } = $$props;
    	validate_slots('Cart', slots, []);
    	let { showCart = false } = $$props;

    	function closeCart() {
    		$$invalidate(0, showCart = false);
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

    	const writable_props = ['showCart'];

    	Object.keys($$props).forEach(key => {
    		if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<Cart> was created with unknown prop '${key}'`);
    	});

    	const click_handler = item => cart.updateQuantity(item.id, -1);
    	const click_handler_1 = item => cart.updateQuantity(item.id, 1);
    	const click_handler_2 = item => cart.removeItem(item.id);

    	$$self.$$set = $$props => {
    		if ('showCart' in $$props) $$invalidate(0, showCart = $$props.showCart);
    	};

    	$$self.$capture_state = () => ({
    		cart,
    		cartTotal,
    		showCart,
    		taxRate,
    		closeCart,
    		checkout,
    		handleOverlayKeydown,
    		total,
    		tax,
    		subtotal,
    		$cart,
    		$cartTotal
    	});

    	$$self.$inject_state = $$props => {
    		if ('showCart' in $$props) $$invalidate(0, showCart = $$props.showCart);
    		if ('total' in $$props) $$invalidate(3, total = $$props.total);
    		if ('tax' in $$props) $$invalidate(1, tax = $$props.tax);
    		if ('subtotal' in $$props) $$invalidate(2, subtotal = $$props.subtotal);
    	};

    	if ($$props && "$$inject" in $$props) {
    		$$self.$inject_state($$props.$$inject);
    	}

    	$$self.$$.update = () => {
    		if ($$self.$$.dirty & /*$cartTotal*/ 256) {
    			$$invalidate(2, subtotal = $cartTotal);
    		}

    		if ($$self.$$.dirty & /*subtotal*/ 4) {
    			$$invalidate(1, tax = subtotal * taxRate);
    		}

    		if ($$self.$$.dirty & /*subtotal, tax*/ 6) {
    			$$invalidate(3, total = subtotal + tax);
    		}
    	};

    	return [
    		showCart,
    		tax,
    		subtotal,
    		total,
    		$cart,
    		closeCart,
    		checkout,
    		handleOverlayKeydown,
    		$cartTotal,
    		click_handler,
    		click_handler_1,
    		click_handler_2
    	];
    }

    class Cart extends SvelteComponentDev {
    	constructor(options) {
    		super(options);
    		init(this, options, instance$1, create_fragment$1, safe_not_equal, { showCart: 0 });

    		dispatch_dev("SvelteRegisterComponent", {
    			component: this,
    			tagName: "Cart",
    			options,
    			id: create_fragment$1.name
    		});
    	}

    	get showCart() {
    		throw new Error("<Cart>: Props cannot be read directly from the component instance unless compiling with 'accessors: true' or '<svelte:options accessors/>'");
    	}

    	set showCart(value) {
    		throw new Error("<Cart>: Props cannot be set directly on the component instance unless compiling with 'accessors: true' or '<svelte:options accessors/>'");
    	}
    }

    /* src\App.svelte generated by Svelte v3.59.2 */
    const file = "src\\App.svelte";

    // (119:8) {#if $cartCount > 0}
    function create_if_block(ctx) {
    	let div;
    	let t;

    	const block = {
    		c: function create() {
    			div = element("div");
    			t = text(/*$cartCount*/ ctx[1]);
    			attr_dev(div, "class", "cart-count svelte-1l3wfx2");
    			add_location(div, file, 119, 10, 2433);
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, div, anchor);
    			append_dev(div, t);
    		},
    		p: function update(ctx, dirty) {
    			if (dirty & /*$cartCount*/ 2) set_data_dev(t, /*$cartCount*/ ctx[1]);
    		},
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(div);
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_if_block.name,
    		type: "if",
    		source: "(119:8) {#if $cartCount > 0}",
    		ctx
    	});

    	return block;
    }

    function create_fragment(ctx) {
    	let header;
    	let div3;
    	let div2;
    	let div0;
    	let t1;
    	let div1;
    	let t2;
    	let div1_aria_label_value;
    	let t3;
    	let main;
    	let h1;
    	let t5;
    	let products;
    	let t6;
    	let cart;
    	let t7;
    	let footer;
    	let div4;
    	let p;
    	let current;
    	let mounted;
    	let dispose;
    	let if_block = /*$cartCount*/ ctx[1] > 0 && create_if_block(ctx);
    	products = new Products({ $$inline: true });

    	cart = new Cart({
    			props: { showCart: /*showCart*/ ctx[0] },
    			$$inline: true
    		});

    	cart.$on("closeCart", /*closeCart_handler*/ ctx[4]);

    	const block = {
    		c: function create() {
    			header = element("header");
    			div3 = element("div");
    			div2 = element("div");
    			div0 = element("div");
    			div0.textContent = "🛒 SvelteShop";
    			t1 = space();
    			div1 = element("div");
    			t2 = text("🛍️\r\n        ");
    			if (if_block) if_block.c();
    			t3 = space();
    			main = element("main");
    			h1 = element("h1");
    			h1.textContent = "Our Products";
    			t5 = space();
    			create_component(products.$$.fragment);
    			t6 = space();
    			create_component(cart.$$.fragment);
    			t7 = space();
    			footer = element("footer");
    			div4 = element("div");
    			p = element("p");
    			p.textContent = "© 2025 SvelteShop. All rights reserved.";
    			attr_dev(div0, "class", "logo svelte-1l3wfx2");
    			add_location(div0, file, 106, 6, 2105);
    			attr_dev(div1, "class", "cart-icon svelte-1l3wfx2");
    			attr_dev(div1, "tabindex", "0");
    			attr_dev(div1, "role", "button");
    			attr_dev(div1, "aria-label", div1_aria_label_value = "Shopping cart, " + /*$cartCount*/ ctx[1] + " items");
    			add_location(div1, file, 109, 6, 2168);
    			attr_dev(div2, "class", "header-content svelte-1l3wfx2");
    			add_location(div2, file, 105, 4, 2069);
    			attr_dev(div3, "class", "container");
    			add_location(div3, file, 104, 2, 2040);
    			attr_dev(header, "class", "svelte-1l3wfx2");
    			add_location(header, file, 103, 0, 2028);
    			attr_dev(h1, "class", "page-title svelte-1l3wfx2");
    			add_location(h1, file, 127, 2, 2569);
    			attr_dev(main, "class", "container svelte-1l3wfx2");
    			add_location(main, file, 126, 0, 2541);
    			add_location(p, file, 135, 4, 2740);
    			attr_dev(div4, "class", "container");
    			add_location(div4, file, 134, 2, 2711);
    			attr_dev(footer, "class", "svelte-1l3wfx2");
    			add_location(footer, file, 133, 0, 2699);
    		},
    		l: function claim(nodes) {
    			throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
    		},
    		m: function mount(target, anchor) {
    			insert_dev(target, header, anchor);
    			append_dev(header, div3);
    			append_dev(div3, div2);
    			append_dev(div2, div0);
    			append_dev(div2, t1);
    			append_dev(div2, div1);
    			append_dev(div1, t2);
    			if (if_block) if_block.m(div1, null);
    			insert_dev(target, t3, anchor);
    			insert_dev(target, main, anchor);
    			append_dev(main, h1);
    			append_dev(main, t5);
    			mount_component(products, main, null);
    			insert_dev(target, t6, anchor);
    			mount_component(cart, target, anchor);
    			insert_dev(target, t7, anchor);
    			insert_dev(target, footer, anchor);
    			append_dev(footer, div4);
    			append_dev(div4, p);
    			current = true;

    			if (!mounted) {
    				dispose = [
    					listen_dev(div1, "click", /*toggleCart*/ ctx[2], false, false, false, false),
    					listen_dev(div1, "keydown", /*handleKeydown*/ ctx[3], false, false, false, false)
    				];

    				mounted = true;
    			}
    		},
    		p: function update(ctx, [dirty]) {
    			if (/*$cartCount*/ ctx[1] > 0) {
    				if (if_block) {
    					if_block.p(ctx, dirty);
    				} else {
    					if_block = create_if_block(ctx);
    					if_block.c();
    					if_block.m(div1, null);
    				}
    			} else if (if_block) {
    				if_block.d(1);
    				if_block = null;
    			}

    			if (!current || dirty & /*$cartCount*/ 2 && div1_aria_label_value !== (div1_aria_label_value = "Shopping cart, " + /*$cartCount*/ ctx[1] + " items")) {
    				attr_dev(div1, "aria-label", div1_aria_label_value);
    			}

    			const cart_changes = {};
    			if (dirty & /*showCart*/ 1) cart_changes.showCart = /*showCart*/ ctx[0];
    			cart.$set(cart_changes);
    		},
    		i: function intro(local) {
    			if (current) return;
    			transition_in(products.$$.fragment, local);
    			transition_in(cart.$$.fragment, local);
    			current = true;
    		},
    		o: function outro(local) {
    			transition_out(products.$$.fragment, local);
    			transition_out(cart.$$.fragment, local);
    			current = false;
    		},
    		d: function destroy(detaching) {
    			if (detaching) detach_dev(header);
    			if (if_block) if_block.d();
    			if (detaching) detach_dev(t3);
    			if (detaching) detach_dev(main);
    			destroy_component(products);
    			if (detaching) detach_dev(t6);
    			destroy_component(cart, detaching);
    			if (detaching) detach_dev(t7);
    			if (detaching) detach_dev(footer);
    			mounted = false;
    			run_all(dispose);
    		}
    	};

    	dispatch_dev("SvelteRegisterBlock", {
    		block,
    		id: create_fragment.name,
    		type: "component",
    		source: "",
    		ctx
    	});

    	return block;
    }

    function instance($$self, $$props, $$invalidate) {
    	let $cartCount;
    	validate_store(cartCount, 'cartCount');
    	component_subscribe($$self, cartCount, $$value => $$invalidate(1, $cartCount = $$value));
    	let { $$slots: slots = {}, $$scope } = $$props;
    	validate_slots('App', slots, []);
    	let showCart = false;

    	function toggleCart() {
    		$$invalidate(0, showCart = !showCart);
    	}

    	// Add keyboard event handler for accessibility
    	function handleKeydown(event) {
    		if (event.key === 'Enter' || event.key === ' ') {
    			event.preventDefault();
    			toggleCart();
    		}
    	}

    	const writable_props = [];

    	Object.keys($$props).forEach(key => {
    		if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<App> was created with unknown prop '${key}'`);
    	});

    	const closeCart_handler = () => $$invalidate(0, showCart = false);

    	$$self.$capture_state = () => ({
    		cartCount,
    		Products,
    		Cart,
    		showCart,
    		toggleCart,
    		handleKeydown,
    		$cartCount
    	});

    	$$self.$inject_state = $$props => {
    		if ('showCart' in $$props) $$invalidate(0, showCart = $$props.showCart);
    	};

    	if ($$props && "$$inject" in $$props) {
    		$$self.$inject_state($$props.$$inject);
    	}

    	return [showCart, $cartCount, toggleCart, handleKeydown, closeCart_handler];
    }

    class App extends SvelteComponentDev {
    	constructor(options) {
    		super(options);
    		init(this, options, instance, create_fragment, safe_not_equal, {});

    		dispatch_dev("SvelteRegisterComponent", {
    			component: this,
    			tagName: "App",
    			options,
    			id: create_fragment.name
    		});
    	}
    }

    const app = new App({
      target: document.body,
    });

    return app;

})();
//# sourceMappingURL=bundle.js.map
