import { useCallback, useEffect, useState } from 'react';
import { api, clearSession, loadStoredUser, saveSession } from './api';
import Toast from './components/Toast';
import { isFirebaseAuthReady, sendFirebaseOtp, verifyFirebaseOtp } from './firebase';
import { formatQty, minQty, productName, qtyStep, t, translations } from './translations';

const PAGES = {
  LOGIN: 'login',
  OTP: 'otp',
  SHOP: 'shop',
  CART: 'cart',
  CHECKOUT: 'checkout',
  ORDERS: 'orders',
  ME: 'me',
  ORDER_STATUS: 'order-status',
};

export default function App() {
  const [lang, setLang] = useState('en');
  const [page, setPage] = useState(PAGES.LOGIN);
  const [loggedIn, setLoggedIn] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orderProducts, setOrderProducts] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('morning');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentDetails, setPaymentDetails] = useState({ upiId: '', cardNumber: '', cardExpiry: '', cardCvv: '' });
  const [toast, setToast] = useState({ msg: '', visible: false, error: false, action: null });
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressForm, setAddressForm] = useState({ name: '', address: '', city: '', pin: '' });
  const [liveLocationName, setLiveLocationName] = useState('');
  const [liveLocationText, setLiveLocationText] = useState('No live location shared yet.');
  const [deliveryCharge, setDeliveryCharge] = useState(15);
  const [quantities, setQuantities] = useState({});
  const [editingOrder, setEditingOrder] = useState(null);
  const [orderProductId, setOrderProductId] = useState('');
  const [isAdminLogin, setIsAdminLogin] = useState(
    () => sessionStorage.getItem('farmfura_admin_login') === '1'
  );
  const [adminOtpHint, setAdminOtpHint] = useState('');

  const showToastMsg = useCallback((msg, isError = false, action = null) => {
    setToast({ msg, visible: true, error: isError, action });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3000);
  }, []);

  const loadProducts = useCallback(async (cat, term) => {
    try {
      const list = await api.getProducts(cat, term);
      setProducts(list);
    } catch (e) {
      showToastMsg(e.message, true);
    }
  }, [showToastMsg]);

  const loadDeliveryCharge = useCallback(async () => {
    try {
      const data = await api.getDeliveryCharge();
      setDeliveryCharge(Number(data.deliveryCharge) || 0);
    } catch {
      // If the admin endpoint is unavailable, keep default charge
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.getMe();
      setUser(me);
      setAddresses(me.addresses || []);
      if (me.addresses?.length && !selectedAddressId) {
        setSelectedAddressId(String(me.addresses[0].id));
      }
    } catch {
      /* not logged in */
    }
  }, [selectedAddressId]);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
    loadDeliveryCharge();
    const stored = loadStoredUser();
    if (stored?.phone && localStorage.getItem('farmfura_token')) {
      setLoggedIn(true);
      setUser(stored);
      setAddresses(stored.addresses || []);
      setPage(PAGES.SHOP);
      refreshUser();
    }
  }, [refreshUser, loadDeliveryCharge]);

  useEffect(() => {
    if (loggedIn) loadProducts(category, search);
  }, [loggedIn, page, category, search, loadProducts]);

  useEffect(() => {
    const refreshPrices = () => {
      if (loggedIn) loadProducts(category, search);
    };
    window.addEventListener('focus', refreshPrices);
    return () => window.removeEventListener('focus', refreshPrices);
  }, [loggedIn, category, search, loadProducts]);

  useEffect(() => {
    if (!products.length) return;
    const prices = new Map(products.map((product) => [product.id, product.price]));
    setCart((current) =>
      current.map((item) => prices.has(item.id) ? { ...item, price: prices.get(item.id) } : item)
    );
  }, [products]);

  useEffect(() => {
    if (!loggedIn || (page !== PAGES.CART && page !== PAGES.CHECKOUT)) return;
    api.getProducts().then((latestProducts) => {
      const latestById = new Map(latestProducts.map((product) => [product.id, product]));
      setCart((current) =>
        current
          .filter((item) => latestById.has(item.id))
          .map((item) => ({ ...item, price: latestById.get(item.id).price }))
      );
    }).catch((error) => showToastMsg(error.message, true));
  }, [loggedIn, page, showToastMsg]);

  useEffect(() => {
    if (page === PAGES.CHECKOUT && !deliveryDate) {
      setDeliveryDate(new Date().toISOString().slice(0, 10));
    }
  }, [page, deliveryDate]);

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const today = new Date().toISOString().slice(0, 10);

  function addToCart(product, quantity) {
    if (!product.inStock) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: parseFloat((i.quantity + quantity).toFixed(2)) } : i
        );
      }
      return [...prev, { ...product, quantity, price: product.price }];
    });
    showToastMsg(t(lang, 'added_to_cart_toast', { productName: productName(product, lang) }));
  }

  function changeCartQty(id, amount) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const product = products.find((p) => p.id === id) || item;
          const min = minQty(product);
          let q = parseFloat((item.quantity + amount).toFixed(2));
          if (amount < 0) q = Math.max(0, q);
          else q = Math.max(min, q);
          return { ...item, quantity: q };
        })
        .filter((i) => i.quantity > 0)
    );
  }

  async function handleSendOtp() {
    const cred = phone.trim();
    if (!/^\d{10}$/.test(cred)) {
      showToastMsg(t(lang, 'invalid_login_toast'), true);
      return;
    }
    try {
      const data = await api.sendOtp(cred);
      const adminFlow = Boolean(data.adminLogin);
      setIsAdminLogin(adminFlow);
      if (adminFlow) {
        sessionStorage.setItem('farmfura_admin_login', '1');
        setAdminOtpHint(data.otp ? `Admin OTP: ${data.otp}` : (data.message || 'Check the backend console for your admin OTP.'));
      } else {
        sessionStorage.removeItem('farmfura_admin_login');
        setAdminOtpHint('');
        if (isFirebaseAuthReady()) {
          await sendFirebaseOtp(cred);
        }
      }
      setPage(PAGES.OTP);
      setOtp('');
      showToastMsg(
        data.message || (adminFlow
          ? 'Admin OTP generated. Enter the code shown below.'
          : t(lang, 'otp_sent_toast', { credential: cred }))
      );
    } catch (e) {
      showToastMsg(e.message, true);
    }
  }

  async function handleVerifyOtp() {
    try {
      const adminFlow = isAdminLogin || sessionStorage.getItem('farmfura_admin_login') === '1';
      const data = adminFlow || !isFirebaseAuthReady()
        ? await api.verifyOtp(phone.trim(), otp.trim())
        : await api.firebaseLogin(await verifyFirebaseOtp(otp.trim()));
      if (data.admin) {
        sessionStorage.removeItem('farmfura_admin_login');
        sessionStorage.setItem('farmfura_admin_token', data.token);
        window.location.assign(data.redirectTo || '/admin');
        return;
      }
      saveSession(data.token, data.user);
      setUser(data.user);
      setAddresses(data.user.addresses || []);
      setLoggedIn(true);
      setPage(PAGES.SHOP);
      showToastMsg('Welcome to Farmfura!');
    } catch (e) {
      showToastMsg(e.message || t(lang, 'invalid_otp_toast'), true);
    }
  }

  function logout() {
    clearSession();
    sessionStorage.removeItem('farmfura_admin_login');
    setLoggedIn(false);
    setIsAdminLogin(false);
    setAdminOtpHint('');
    setCart([]);
    setPage(PAGES.LOGIN);
    setPhone('');
    setOtp('');
  }

  async function handleSaveAddress(e) {
    e.preventDefault();
    const { name, address, city, pin } = addressForm;
    if (!name.trim() || !address.trim() || !city.trim() || !pin.trim()) {
      showToastMsg('Please fill all address fields.', true);
      return;
    }
    try {
      const created = await api.addAddress({ name, address, city, pin });
      setAddresses((a) => [...a, created]);
      setSelectedAddressId(String(created.id));
      setUser((u) => ({ ...u, name: u?.name === 'Valued Customer' ? name : u?.name, addresses: [...addresses, created] }));
      setShowAddressModal(false);
      setAddressForm({ name: '', address: '', city: '', pin: '' });
      showToastMsg(t(lang, 'address_saved_toast'));
    } catch (err) {
      showToastMsg(err.message, true);
    }
  }

  function pinLiveLocation() {
    const name = liveLocationName.trim();
    if (!name) {
      showToastMsg('Please enter a name to save this location.', true);
      return;
    }
    if (!navigator.geolocation) {
      showToastMsg('Geolocation is not supported.', true);
      return;
    }
    const consent = window.confirm(
      'Farmfura uses your current location only to create the delivery address for this order. Allow location access?'
    );
    if (!consent) {
      setLiveLocationText('Location was not shared. You can select or add an address instead.');
      return;
    }
    setLiveLocationText('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setLiveLocationText(`Latitude: ${lat.toFixed(4)}, Longitude: ${lon.toFixed(4)}`);
        try {
          const created = await api.addAddress({
            name,
            address: `Current location: ${lat.toFixed(6)}, ${lon.toFixed(6)}`,
            city: 'Location shared by customer',
            pin: 'GPS',
            lat,
            lon,
          });
          setAddresses((a) => [...a, created]);
          setSelectedAddressId(String(created.id));
          setLiveLocationName('');
          showToastMsg('Live location shared and selected.');
        } catch (err) {
          showToastMsg(err.message, true);
        }
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? 'Location permission was denied. Please add or select an address.'
          : error.code === error.TIMEOUT
            ? 'Location request timed out. Please try again or add an address.'
            : 'Your location could not be determined. Please add or select an address.';
        setLiveLocationText(message);
        showToastMsg(message, true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  async function placeOrder() {
    if (!selectedAddressId) {
      showToastMsg(t(lang, 'checkout_no_address_toast'), true);
      return;
    }
    if (!deliveryDate) {
      showToastMsg('Please select a delivery date.', true);
      return;
    }
    const safePaymentDetails = paymentMethod === 'upi'
      ? { upiId: paymentDetails.upiId.trim() }
      : paymentMethod === 'card'
        ? {
            cardLast4: paymentDetails.cardNumber.replace(/\D/g, '').slice(-4),
            cardExpiry: paymentDetails.cardExpiry.trim(),
          }
        : {};
    try {
      await api.placeOrder({
        items: cart.map(({ id, name, names, price, quantity, unit, image }) => ({
          id, name, names, price, quantity, unit, image,
        })),
        addressId: Number(selectedAddressId),
        deliveryDate,
        deliverySlot,
        paymentMethod,
        paymentDetails: safePaymentDetails,
      });
      setCart([]);
      setPage(PAGES.ORDER_STATUS);
      const ords = await api.getOrders();
      setOrders(ords);
    } catch (e) {
      showToastMsg(e.message, true);
    }
  }

  async function loadOrders() {
    try {
      const [orderList, availableProducts] = await Promise.all([
        api.getOrders(),
        api.getProducts(),
      ]);
      setOrders(orderList);
      setOrderProducts(availableProducts);
    } catch (e) {
      showToastMsg(e.message, true);
    }
  }

  function startEditingOrder(order) {
    setEditingOrder({
      ...order,
      items: order.items.map((item) => ({ ...item })),
    });
    setOrderProductId('');
  }

  function changeOrderItemQuantity(itemId, amount) {
    setEditingOrder((current) => ({
      ...current,
      items: current.items.map((item) => {
        if (item.id !== itemId) return item;
        const product = orderProducts.find((entry) => entry.id === itemId) || item;
        const nextQuantity = Math.max(
          minQty(product),
          Number((item.quantity + amount).toFixed(2))
        );
        return { ...item, quantity: nextQuantity };
      }),
    }));
  }

  function removeOrderItem(itemId) {
    setEditingOrder((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== itemId),
    }));
  }

  function addProductToOrder() {
    const product = orderProducts.find((entry) => entry.id === Number(orderProductId));
    if (!product) return;
    setEditingOrder((current) => {
      const existing = current.items.find((item) => item.id === product.id);
      if (existing) {
        return {
          ...current,
          items: current.items.map((item) =>
            item.id === product.id
              ? { ...item, quantity: Number((item.quantity + qtyStep(product)).toFixed(2)), price: product.price }
              : item
          ),
        };
      }
      return {
        ...current,
        items: [...current.items, { ...product, quantity: minQty(product) }],
      };
    });
    setOrderProductId('');
  }

  async function saveOrderChanges() {
    if (!editingOrder.items.length) {
      showToastMsg(t(lang, 'order_must_have_item'), true);
      return;
    }
    try {
      const updated = await api.updateOrder(editingOrder.id, {
        items: editingOrder.items.map(({ id, quantity }) => ({ id, quantity })),
      });
      setOrders((current) =>
        current.map((order) => order.id === updated.id ? updated : order)
      );
      setEditingOrder(null);
      showToastMsg(t(lang, 'order_updated_toast'));
    } catch (error) {
      showToastMsg(error.message, true);
      loadOrders();
    }
  }

  function buyAgain(order) {
    const availableById = new Map(orderProducts.map((product) => [product.id, product]));
    const availableItems = order.items
      .filter((item) => availableById.has(item.id))
      .map((item) => ({
        ...availableById.get(item.id),
        quantity: item.quantity,
      }));
    if (!availableItems.length) {
      showToastMsg(t(lang, 'reorder_unavailable'), true);
      return;
    }
    setCart((current) => {
      const next = current.map((item) => ({ ...item }));
      availableItems.forEach((item) => {
        const existing = next.find((entry) => entry.id === item.id);
        if (existing) {
          existing.quantity = Number((existing.quantity + item.quantity).toFixed(2));
          existing.price = item.price;
        } else {
          next.push(item);
        }
      });
      return next;
    });
    setPage(PAGES.CART);
    showToastMsg(t(lang, 'reorder_added_to_cart'));
  }

  function startVoiceSearch() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = lang === 'kn' ? 'kn-IN' : lang === 'hi' ? 'hi-IN' : 'en-US';
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setSearch(transcript);
    };
    rec.onerror = () => showToastMsg('Voice recognition error.', true);
    rec.start();
  }

  return (
    <>
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div
              className="text-3xl font-bold text-green-700 italic cursor-pointer"
              onClick={() => loggedIn && setPage(PAGES.SHOP)}
            >
              🌱 Farmfura
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="block appearance-none bg-white border border-gray-300 px-4 py-2 pr-8 rounded-md shadow-sm text-sm focus:ring-green-500 focus:border-green-500"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ</option>
                <option value="hi">हिन्दी</option>
              </select>
              {loggedIn && (
                <>
                  <button
                    type="button"
                    onClick={() => setPage(page === PAGES.CART ? PAGES.SHOP : PAGES.CART)}
                    className="relative text-gray-600 hover:text-green-600"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                      {cart.length}
                    </span>
                  </button>
                  <button type="button" onClick={logout} className="font-semibold text-red-600 hover:text-red-800">
                    {t(lang, 'nav_logout')}
                  </button>
                </>
              )}
              {!loggedIn && page !== PAGES.LOGIN && (
                <button type="button" onClick={() => setPage(PAGES.LOGIN)} className="font-semibold text-gray-600">
                  {t(lang, 'nav_back')}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>
      <div id="firebase-recaptcha" />

      {!loggedIn && (
        <div className="flex items-center justify-center py-12 px-4">
          <div className="max-w-md w-full">
            {page === PAGES.LOGIN && (
              <div className="bg-white p-8 rounded-2xl shadow-lg text-center space-y-4">
                <h2 className="text-2xl font-bold">{t(lang, 'login_welcome_title')}</h2>
                <p className="text-gray-600">{t(lang, 'login_welcome_subtitle')}</p>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t(lang, 'login_credential_placeholder')}
                  className="w-full p-3 border rounded-md text-center focus:ring-2 focus:ring-green-500"
                />
                <button type="button" onClick={handleSendOtp} className="w-full bg-green-600 text-white font-bold py-3 rounded-md hover:bg-green-700">
                  {t(lang, 'login_continue_btn')}
                </button>
              </div>
            )}
            {page === PAGES.OTP && (
              <div className="bg-white p-8 rounded-2xl shadow-lg text-center space-y-4">
                <h2 className="text-2xl font-bold">{t(lang, 'login_otp_title')}</h2>
                <p className="text-gray-600">
                  {isAdminLogin
                    ? 'Enter the admin OTP shown below. It changes every time you tap Continue.'
                    : t(lang, 'login_otp_subtitle')}
                </p>
                {isAdminLogin && adminOtpHint && (
                  <p className="text-sm font-semibold text-green-700 bg-green-50 border border-green-200 rounded-md p-3">
                    {adminOtpHint}
                  </p>
                )}
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="w-full p-3 border rounded-md text-center"
                />
                <button type="button" onClick={handleVerifyOtp} className="w-full bg-green-600 text-white font-bold py-3 rounded-md hover:bg-green-700">
                  {t(lang, 'login_verify_btn')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {loggedIn && (
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {page === PAGES.SHOP && (
            <>
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-800">{t(lang, 'buyer_page_title')}</h1>
                <p className="text-gray-600">{t(lang, 'buyer_page_subtitle')}</p>
              </div>
              <div className="mb-6 flex items-center">
                <div className="relative w-full">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t(lang, 'buyer_search_placeholder')}
                    className="w-full p-3 pl-10 border rounded-md focus:ring-2 focus:ring-green-500"
                  />
                  <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <button type="button" onClick={startVoiceSearch} title={t(lang, 'buyer_voice_search_title')} className="ml-2 p-3 bg-white border rounded-md hover:border-green-500">
                  🎤
                </button>
              </div>
              <div className="flex overflow-x-auto space-x-2 pb-4 mb-6">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`category-btn flex-shrink-0 font-semibold py-2 px-4 rounded-full transition ${
                      category === cat.id ? 'bg-green-600 text-white shadow-md' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {cat.names[lang] || cat.names.en}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                {products.map((product) => {
                  const mq = minQty(product);
                  const qs = qtyStep(product);
                  const q = quantities[product.id] ?? mq;
                  const unitText = translations[lang]?.[`unit_${product.unit}`] || product.unit;
                  return (
                    <div key={product.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:-translate-y-1 transition-transform relative">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-32 object-cover bg-green-50"
                        onError={(e) => {
                          const label = String(product.name || 'Veg').replace(/[<>&"']/g, '').slice(0, 22);
                          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e8f5e9"/><circle cx="200" cy="108" r="42" fill="#bbf7d0"/><text x="200" y="210" fill="#166534" font-family="Arial,sans-serif" font-size="20" font-weight="700" text-anchor="middle">${label}</text></svg>`;
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
                        }}
                      />
                      <div className="p-4">
                        <h3 className="text-lg font-semibold text-gray-800 h-12">{productName(product, lang)}</h3>
                        <p className="text-xl font-bold text-green-700 mt-2">₹{product.price}/{unitText}</p>
                        <div className="flex items-center border border-gray-300 rounded-md mt-3">
                          <input
                            type="number"
                            min={mq}
                            step={qs}
                            value={q}
                            onChange={(e) => setQuantities((prev) => ({ ...prev, [product.id]: parseFloat(e.target.value) }))}
                            className="w-16 text-center p-1 border-r"
                          />
                          <button
                            type="button"
                            onClick={() => addToCart(product, parseFloat(q) || mq)}
                            className="flex-grow bg-green-100 text-green-800 text-sm font-bold py-1 hover:bg-green-200"
                          >
                            {t(lang, 'add_to_cart_btn')}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {cart.length > 0 && (
                <div className="fixed bottom-16 left-0 right-0 bg-white border-t p-4 shadow-lg z-40 md:max-w-2xl md:mx-auto md:rounded-t-2xl">
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-semibold text-gray-600">{t(lang, 'cart_subtotal')}</span>
                    <span className="text-lg font-bold text-green-700">₹{subtotal.toFixed(2)}</span>
                  </div>
                  <button type="button" onClick={() => setPage(PAGES.CHECKOUT)} className="w-full bg-green-600 text-white font-bold py-2.5 rounded-lg">
                    {t(lang, 'checkout_btn')} →
                  </button>
                </div>
              )}
            </>
          )}

          {page === PAGES.CART && (
            <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow-md">
              <div className="flex justify-between items-center mb-6 pb-4 border-b">
                <h1 className="text-3xl font-bold">{t(lang, 'cart_title')}</h1>
                <button type="button" onClick={() => setPage(PAGES.SHOP)} className="text-green-600 font-bold">
                  ← Back to Shop
                </button>
              </div>
              {cart.length === 0 ? (
                <p className="text-center text-gray-500 py-12">{t(lang, 'cart_empty')}</p>
              ) : (
                <>
                  {cart.map((item) => {
                    const step = qtyStep(item);
                    const min = minQty(item);
                    const disableMinus = item.quantity <= min;
                    return (
                      <div key={`${item.id}-${item.price}`} className="flex justify-between items-center mb-4 p-4 border rounded-lg bg-gray-50">
                        <div className="w-1/2">
                          <h4 className="font-semibold">{productName(item, lang)}</h4>
                          <p className="text-sm text-gray-600">₹{item.price.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button type="button" disabled={disableMinus} onClick={() => changeCartQty(item.id, -step)} className="h-8 w-8 rounded-full border font-bold disabled:opacity-50">-</button>
                          <span className="w-20 text-center text-sm">{formatQty(item, lang)}</span>
                          <button type="button" onClick={() => changeCartQty(item.id, step)} className="h-8 w-8 rounded-full border font-bold">+</button>
                        </div>
                        <button type="button" onClick={() => setCart((c) => c.filter((i) => i.id !== item.id))} className="text-red-500 text-2xl font-bold">×</button>
                      </div>
                    );
                  })}
                  <div className="border-t pt-6 flex justify-between items-center">
                    <span className="text-xl font-semibold">{t(lang, 'cart_subtotal')}</span>
                    <span className="text-2xl font-bold">₹{subtotal.toFixed(2)}</span>
                  </div>
                  <button type="button" onClick={() => setPage(PAGES.CHECKOUT)} className="w-full mt-4 bg-green-600 text-white font-bold py-4 rounded-lg text-lg">
                    {t(lang, 'checkout_btn')}
                  </button>
                </>
              )}
            </div>
          )}

          {page === PAGES.CHECKOUT && (
            <>
              <h1 className="text-3xl font-bold mb-6">{t(lang, 'checkout_title')}</h1>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md space-y-6">
                  <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 space-y-3">
                    <h3 className="font-semibold text-indigo-900">Live Location Delivery</h3>
                    <p className="text-xs text-indigo-800">
                      Your browser will ask permission before sharing your current coordinates with Farmfura admin.
                    </p>
                    <input
                      type="text"
                      value={liveLocationName}
                      onChange={(e) => setLiveLocationName(e.target.value)}
                      placeholder="Your Name for Address"
                      className="w-full p-2 border border-indigo-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button type="button" onClick={pinLiveLocation} className="bg-indigo-600 text-white font-bold py-2 px-4 rounded-md text-sm">
                      Pin My Live Location
                    </button>
                    <p className="text-xs text-indigo-800 italic">{liveLocationText}</p>
                  </div>
                  <div>
                    <div className="flex justify-between mb-4">
                      <h2 className="text-xl font-semibold">{t(lang, 'shipping_address')}</h2>
                      <button type="button" onClick={() => setShowAddressModal(true)} className="text-sm text-green-600 hover:underline">
                        {t(lang, 'checkout_add_address_btn')}
                      </button>
                    </div>
                    <select
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="w-full p-3 border rounded-md"
                      disabled={!addresses.length}
                    >
                      {!addresses.length ? (
                        <option value="">{t(lang, 'checkout_no_address')}</option>
                      ) : (
                        addresses.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} - {a.address.slice(0, 30)}, {a.city}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold mb-4">{t(lang, 'delivery_slot')}</h2>
                    <div className="mb-4">
                      <label htmlFor="delivery-date" className="block text-sm font-medium text-gray-700 mb-1">
                        {t(lang, 'delivery_date_label')}
                      </label>
                      <input
                        id="delivery-date"
                        type="date"
                        value={deliveryDate}
                        min={today}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        required
                      />
                    </div>
                    <div className="flex flex-wrap gap-4">
                      {['morning', 'afternoon', 'evening'].map((slot) => (
                        <label key={slot} className="flex items-center p-3 border rounded-md cursor-pointer has-[:checked]:bg-green-100">
                          <input type="radio" name="slot" value={slot} checked={deliverySlot === slot} onChange={() => setDeliverySlot(slot)} className="mr-2" />
                          {t(lang, `slot_${slot}`)}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold mb-4">{t(lang, 'payment_method')}</h2>
                    {['cod', 'upi', 'card'].map((pm) => (
                      <label key={pm} className="flex items-center p-3 border rounded-md cursor-pointer mb-2 has-[:checked]:bg-green-100">
                        <input type="radio" name="payment" value={pm} checked={paymentMethod === pm} onChange={() => setPaymentMethod(pm)} className="mr-2" />
                        {t(lang, `payment_${pm}`)}
                      </label>
                    ))}
                    {paymentMethod === 'upi' && (
                      <input
                        type="text"
                        value={paymentDetails.upiId}
                        onChange={(e) => setPaymentDetails((details) => ({ ...details, upiId: e.target.value }))}
                        placeholder={t(lang, 'payment_upi_placeholder')}
                        className="w-full p-3 border rounded-md"
                      />
                    )}
                    {paymentMethod === 'card' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={paymentDetails.cardNumber}
                          onChange={(e) => setPaymentDetails((details) => ({ ...details, cardNumber: e.target.value }))}
                          placeholder={t(lang, 'payment_card_number_placeholder')}
                          className="w-full p-3 border rounded-md"
                        />
                        <div className="grid grid-cols-2 gap-4">
                          <input
                            type="text"
                            value={paymentDetails.cardExpiry}
                            onChange={(e) => setPaymentDetails((details) => ({ ...details, cardExpiry: e.target.value }))}
                            placeholder={t(lang, 'payment_card_expiry_placeholder')}
                            className="w-full p-3 border rounded-md"
                          />
                          <input
                            type="text"
                            value={paymentDetails.cardCvv}
                            onChange={(e) => setPaymentDetails((details) => ({ ...details, cardCvv: e.target.value }))}
                            placeholder={t(lang, 'payment_card_cvv_placeholder')}
                            className="w-full p-3 border rounded-md"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <h2 className="text-xl font-semibold mb-4">{t(lang, 'order_summary')}</h2>
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm mb-2">
                      <span>{productName(item, lang)} ({formatQty(item, lang)})</span>
                      <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="border-t pt-4 space-y-2 mt-4">
                    <div className="flex justify-between font-semibold">
                      <span>{t(lang, 'summary_subtotal')}</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>{t(lang, 'summary_delivery')}</span>
                      <span>₹{deliveryCharge.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xl font-bold">
                      <span>{t(lang, 'summary_total')}</span>
                      <span>₹{(subtotal + deliveryCharge).toFixed(2)}</span>
                    </div>
                  </div>
                  <button type="button" onClick={placeOrder} className="w-full mt-6 bg-green-600 text-white font-bold py-3 rounded-md hover:bg-green-700">
                    {t(lang, 'place_order_btn')}
                  </button>
                </div>
              </div>
            </>
          )}

          {page === PAGES.ORDERS && (
            <div className="max-w-4xl mx-auto">
              <h1 className="text-3xl font-bold mb-6">{t(lang, 'my_orders_title')}</h1>
              {orders.length === 0 ? (
                <p className="text-center text-gray-500 py-12">{t(lang, 'no_orders')}</p>
              ) : (
                orders.map((order) => {
                  const isPending = order.status?.toLowerCase() === 'pending';
                  const isEditing = editingOrder?.id === order.id;
                  const displayedOrder = isEditing ? editingOrder : order;
                  const itemsSubtotal = displayedOrder.items.reduce(
                    (sum, item) => sum + item.price * item.quantity,
                    0
                  );
                  const displayedTotal = itemsSubtotal + Number(displayedOrder.deliveryFee || 0);

                  return (
                    <div key={order.id} className="bg-white p-5 rounded-xl shadow-sm mb-5 border border-gray-100">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                        <div>
                          <p className="font-bold text-lg">{t(lang, 'order_id')}: {order.id}</p>
                          <p className="text-sm text-gray-600">
                            {t(lang, 'order_date')}: {new Date(order.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xl font-bold text-green-700">₹{displayedTotal.toFixed(2)}</span>
                          <span className={`text-sm px-3 py-1 rounded-full ${
                            isPending ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {displayedOrder.items.map((item) => {
                          const product = orderProducts.find((entry) => entry.id === item.id) || item;
                          const step = qtyStep(product);
                          const minimum = minQty(product);
                          return (
                            <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-gray-50 rounded-lg">
                              <div className="min-w-0">
                                <p className="font-semibold">{productName(item, lang)}</p>
                                <p className="text-sm text-gray-600">
                                  ₹{item.price.toFixed(2)} × {formatQty(item, lang)}
                                </p>
                              </div>
                              {isEditing ? (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={item.quantity <= minimum}
                                    onClick={() => changeOrderItemQuantity(item.id, -step)}
                                    className="h-9 w-9 rounded-full border bg-white font-bold disabled:opacity-40"
                                  >
                                    -
                                  </button>
                                  <span className="w-20 text-center text-sm font-semibold">{formatQty(item, lang)}</span>
                                  <button
                                    type="button"
                                    onClick={() => changeOrderItemQuantity(item.id, step)}
                                    className="h-9 w-9 rounded-full border bg-white font-bold"
                                  >
                                    +
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeOrderItem(item.id)}
                                    className="ml-2 text-sm font-semibold text-red-600 hover:text-red-800"
                                  >
                                    {t(lang, 'remove_item')}
                                  </button>
                                </div>
                              ) : (
                                <span className="font-semibold">₹{(item.price * item.quantity).toFixed(2)}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {isEditing && (
                        <div className="mt-4 p-4 border border-green-200 bg-green-50 rounded-lg">
                          <label className="block text-sm font-semibold text-green-900 mb-2">
                            {t(lang, 'add_vegetable')}
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <select
                              value={orderProductId}
                              onChange={(event) => setOrderProductId(event.target.value)}
                              className="flex-1 p-2.5 border rounded-md bg-white"
                            >
                              <option value="">{t(lang, 'select_vegetable')}</option>
                              {orderProducts
                                .filter((product) => !displayedOrder.items.some((item) => item.id === product.id))
                                .map((product) => (
                                  <option key={product.id} value={product.id}>
                                    {productName(product, lang)} - ₹{product.price}/{product.unit}
                                  </option>
                                ))}
                            </select>
                            <button
                              type="button"
                              disabled={!orderProductId}
                              onClick={addProductToOrder}
                              className="bg-green-600 text-white font-semibold px-5 py-2.5 rounded-md disabled:opacity-40"
                            >
                              {t(lang, 'add_vegetable')}
                            </button>
                          </div>
                        </div>
                      )}

                      {isPending && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-xs text-gray-500 mb-3">{t(lang, 'order_edit_pending_only')}</p>
                          {isEditing ? (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={saveOrderChanges}
                                disabled={!displayedOrder.items.length}
                                className="bg-green-600 text-white font-bold px-5 py-2 rounded-md disabled:opacity-40"
                              >
                                {t(lang, 'save_order')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingOrder(null)}
                                className="bg-gray-200 text-gray-800 font-semibold px-5 py-2 rounded-md"
                              >
                                {t(lang, 'cancel_edit')}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditingOrder(order)}
                              className="bg-blue-600 text-white font-bold px-5 py-2 rounded-md hover:bg-blue-700"
                            >
                              {t(lang, 'edit_order')}
                            </button>
                          )}
                        </div>
                      )}
                      {!isPending && (
                        <div className="mt-4 pt-4 border-t">
                          <button
                            type="button"
                            onClick={() => buyAgain(order)}
                            className="bg-green-600 text-white font-bold px-5 py-2 rounded-md hover:bg-green-700"
                          >
                            {t(lang, 'buy_again')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {page === PAGES.ME && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md">
              <h1 className="text-3xl font-bold mb-6 text-center">{t(lang, 'me_page_title')}</h1>
              <div className="space-y-4">
                <div className="flex items-center p-4 border rounded-lg">
                  <span className="text-xl mr-4">👤</span>
                  <div>
                    <p className="text-sm text-gray-500">{t(lang, 'me_name_label')}</p>
                    <p className="font-semibold">{user?.name || 'Valued Customer'}</p>
                  </div>
                </div>
                <div className="flex items-center p-4 border rounded-lg">
                  <span className="text-xl mr-4">📞</span>
                  <div>
                    <p className="text-sm text-gray-500">{t(lang, 'me_phone_label')}</p>
                    <p className="font-semibold">{user?.phone}</p>
                  </div>
                </div>
                <h2 className="text-xl font-semibold mt-6">{t(lang, 'me_saved_addresses_title')}</h2>
                {addresses.length === 0 ? (
                  <p className="text-gray-500 text-center">{t(lang, 'me_no_saved_addresses')}</p>
                ) : (
                  addresses.map((a) => (
                    <div key={a.id} className="p-4 border rounded-lg bg-gray-50">
                      <p className="font-semibold">{a.name}</p>
                      <p className="text-sm text-gray-600">{a.address}</p>
                      <p className="text-sm text-gray-600">{a.city}, {a.pin}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {page === PAGES.ORDER_STATUS && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md text-center">
              <h1 className="text-3xl font-bold mb-2">{t(lang, 'delivery_status_title')}</h1>
              <p className="text-gray-600 mb-6">{t(lang, 'delivery_status_waiting')}</p>
              <div className="bg-gray-100 p-6 rounded-lg text-left text-sm text-gray-700">
                <p>Your order has been sent directly to the Farmfura admin for processing.</p>
                <p className="mt-2">The admin will review the items, delivery address, payment method, and delivery slot.</p>
              </div>
              <button
                type="button"
                onClick={() => setPage(PAGES.SHOP)}
                className="mt-8 bg-green-600 text-white font-bold py-3 px-8 rounded-md"
              >
                {t(lang, 'continue_shopping_btn')}
              </button>
            </div>
          )}
        </main>
      )}

      {loggedIn && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t shadow z-50">
          <div className="flex justify-around h-16">
            {[
              { id: PAGES.SHOP, label: 'bottom_nav_shop', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
              { id: PAGES.ORDERS, label: 'bottom_nav_orders', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
              { id: PAGES.ME, label: 'bottom_nav_me', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
            ].map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => {
                  setPage(nav.id);
                  if (nav.id === PAGES.ORDERS) loadOrders();
                }}
                className={`flex flex-col items-center justify-center w-1/3 pt-1 ${page === nav.id ? 'text-green-600' : 'text-gray-600'}`}
              >
                <svg className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={nav.icon} />
                </svg>
                <span className="text-xs font-medium">{t(lang, nav.label)}</span>
              </button>
            ))}
          </div>
        </nav>
      )}

      {showAddressModal && (
        <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center p-4 z-[70]">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-md p-4">
            <div className="flex justify-between mb-4">
              <h2 className="font-bold">{t(lang, 'address_modal_title')}</h2>
              <button type="button" onClick={() => setShowAddressModal(false)} className="text-2xl">×</button>
            </div>
            <form onSubmit={handleSaveAddress} className="space-y-4">
              {['name', 'address', 'city', 'pin'].map((field) => (
                <input
                  key={field}
                  name={field}
                  value={addressForm[field]}
                  onChange={(e) => setAddressForm((f) => ({ ...f, [field]: e.target.value }))}
                  placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                  className="w-full p-3 border rounded-md"
                  required
                />
              ))}
              <button type="submit" className="w-full bg-green-600 text-white font-bold py-3 rounded-md">
                {t(lang, 'address_modal_save_btn')}
              </button>
            </form>
          </div>
        </div>
      )}

      <Toast visible={toast.visible} isError={toast.error} message={toast.msg} />
    </>
  );
}
