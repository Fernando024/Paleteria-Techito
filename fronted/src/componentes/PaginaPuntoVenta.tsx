import React, { useState, useEffect, useRef } from 'react';
import { ShoppingCart, DollarSign, RefreshCw, XCircle, ChevronLeft, ChevronRight, HandCoins } from 'lucide-react'; // Importa HandCoins para el ícono de préstamo
import type { Product, Sale, SalesStats, NewLoan } from '../interfaces/interfaces';
import '../estilos/EstilosPuntoVenta.css';
import '../estilos/EstilosProductos.css';
import { useNavigate } from 'react-router-dom';


interface SalesTransactionPageProps {
  products: Product[];
  sales: Sale[];
  addSale: (cartItems: CartItem[]) => Promise<boolean>;
  calculateSalesStats: () => SalesStats;
  addLoan: (newLoanData: NewLoan) => Promise<void>; // <-- Asegúrate de que esta prop esté bien definida en PaleteriaApp.tsx
}

interface CartItem {
  idProducto: number;
  cantidad: number;
  precioEnVenta: number;
}

const SalesTransactionPage: React.FC<SalesTransactionPageProps> = ({
  products,
  sales,
  addSale,
  calculateSalesStats,
  addLoan, // <-- Desestructura la prop addLoan
}) => {
  const navigate = useNavigate();
  const [cart, setCart] = useState<{ productId: number; quantity: number }[]>([]);
  const [showConfirmation, setShowConfirmation] = useState<boolean>(false);
  const [isLoanTransaction, setIsLoanTransaction] = useState<boolean>(false); // <-- NUEVO ESTADO: Para saber si es préstamo
  const [loanDescription, setLoanDescription] = useState<string>(''); // <-- NUEVO ESTADO: Descripción del préstamo
  const [currentSalesStats, setCurrentSalesStats] = useState<SalesStats>(calculateSalesStats());

  useEffect(() => {
    setCurrentSalesStats(calculateSalesStats());
  }, [sales, calculateSalesStats]);

  const sliderRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (sliderRef.current) {
      sliderRef.current.scrollBy({
        left: -300,
        behavior: 'smooth'
      });
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory ? product.categoria === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  const scrollRight = () => {
    if (sliderRef.current) {
      sliderRef.current.scrollBy({
        left: 300,
        behavior: 'smooth'
      });
    }
  };

  const handleAddToCart = (productId: number) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.productId === productId);
      if (existingItem) {
        // Incrementa la cantidad solo si el stock lo permite
        const productInStock = products.find(p => p.id === productId);
        if (productInStock && existingItem.quantity < productInStock.stock) {
          return prevCart.map(item =>
            item.productId === productId
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        } else {
            return prevCart;
        }
      } else {
        // Agrega el producto si hay stock disponible (al menos 1)
        const productInStock = products.find(p => p.id === productId);
        if (productInStock && productInStock.stock > 0) {
            return [...prevCart, { productId, quantity: 1 }];
        } else {
            return prevCart;
        }
      }
    });
  };

  const updateCartQuantity = (productId: number, newQuantity: number) => {
    setCart(prevCart => {
      const productInStock = products.find(p => p.id === productId);
      
      // Si el nuevo valor es menor o igual a 0, elimina el producto del carrito
      if (newQuantity <= 0) {
        return prevCart.filter(item => item.productId !== productId);
      }
      
      // Si el producto existe y la nueva cantidad excede el stock, limita la cantidad al stock
      if (productInStock && newQuantity > productInStock.stock) {
        return prevCart.map(item =>
          item.productId === productId
            ? { ...item, quantity: productInStock.stock } // Limita la cantidad al stock máximo
            : item
        );
      }

      // Actualiza la cantidad normalmente
      return prevCart.map(item =>
        item.productId === productId
          ? { ...item, quantity: newQuantity }
          : item
      );
    });
  };

  const removeFromCart = (productId: number) => {
    setCart(prevCart => prevCart.filter(item => item.productId !== productId));
  };

  //Calcular el total del carrito
  const calculateCartTotal = () => {
    return cart.reduce((total, item) => {
      const product = products.find(p => p.id === item.productId);
      return total + (product ? product.precio * item.quantity : 0);
    }, 0);
  };

  //Calcular la ganancia del carrito
  const calculateCartProfit = () => {
    return cart.reduce((totalProfit, item) => {
      const product = products.find(p => p.id === item.productId);
      // Asegúrate de que el producto y su costo existan antes de calcular la ganancia.
      const itemCost = product ? (product.costo || 0) : 0;
      const itemPrice = product ? product.precio : 0;
  
      const lineProfit = (itemPrice - itemCost) * item.quantity;
      return totalProfit + lineProfit;
    }, 0);
  };

  const handleCheckout = () => { // Ya no es async aquí, solo abre el modal
    if (cart.length === 0) {
      alert('El carrito está vacío. Agregue productos para vender.');
      return;
    }
    setIsLoanTransaction(false); // Por defecto, es una venta
    setLoanDescription(''); // Limpia la descripción
    setShowConfirmation(true);
  };

  // <-- NUEVA FUNCIÓN: Para iniciar una transacción de préstamo
  const handleLoan = () => {
    if (cart.length === 0) {
      alert('El carrito está vacío. Agregue productos para registrar un préstamo.');
      return;
    }
    setIsLoanTransaction(true); // Marca como transacción de préstamo
    setLoanDescription(''); // Asegura que la descripción esté vacía al abrir el modal
    setShowConfirmation(true);
  };

  const confirmTransaction = async () => {
    if (cart.length === 0) {
      alert('El carrito está vacío.');
      return;
    }
  
    if (isLoanTransaction) {
      if (!loanDescription.trim()) {
        alert('Por favor, ingresa una descripción para el préstamo.');
        return;
      }
    
      try {
        const totalLoanAmount = calculateCartTotal();
    
        const productosPrestados = cart.map(item => ({
          idProducto: item.productId,
          cantidad: item.quantity
        }));
    
        const newLoan: NewLoan = {
          monto: totalLoanAmount,
          descripcion: loanDescription.trim(),
          estado: 'pendiente',
          productos: productosPrestados,
        };
    
        // ✅ Esto debería llamar a un backend que también descuente el stock
        await addLoan(newLoan);
    
        setCart([]);
        setShowConfirmation(false);
        setLoanDescription('');
        alert('Préstamo registrado con éxito!');
      } catch (error) {
        console.error('Error al registrar el préstamo:', error);
        alert('Hubo un error al registrar el préstamo. Inténtalo de nuevo.');
      }
    }
     else {
      // Lógica existente para realizar la venta
      const itemsToSell: CartItem[] = cart.map(item => {
        const product = products.find(p => p.id === item.productId);
        if (!product) {
          console.error(`Error: Producto con ID ${item.productId} no encontrado en la lista de productos disponibles.`);
          throw new Error(`Producto no encontrado en el carrito: ID ${item.productId}`);
        }
        return {
          idProducto: product.id,
          cantidad: item.quantity,
          precioEnVenta: product.precio,
        };
      });
  
      try {
        const success = await addSale(itemsToSell);
    
        if (success) {
          setCart([]);
          setShowConfirmation(false);
          alert('Venta realizada con éxito!');
        } else {
          alert('Hubo un error al procesar la venta. Inténtalo de nuevo.');
        }
      } catch (error) {
        console.error('Error al procesar la venta:', error);
        alert('Hubo un error crítico al procesar la venta: ' + (error instanceof Error ? error.message : String(error)));
        setShowConfirmation(false);
      }
    }
  };

  const stats = calculateSalesStats();

  return (
    <div className="products-page-container">
      <div className="products-page-content">
        {/* Header */}
        <div className="products-header-puntoVenta">
            <h1>Punto de Venta</h1>
            <img src="techito.png" alt="Logo"/>
        </div>
        <button
            onClick={() => navigate('/inicio')}
            className="products-back-button"
          >
            ←
          </button>
        {/* Toolbar: Botón + Búsqueda */}
        <div className="product-toolbar">
          <div className="product-category-filter">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
              }}
              className="category-select"
            >
              <option value="">Todas las categorías</option>
              <option value="paletas">Paletas</option>
              <option value="helados">Helados</option>
              <option value="congeladas">Congeladas</option>
              <option value="catedrales">Catedrales</option>
              <option value="minis">Minis</option>
            </select>
          </div>

          <div className="product-search-bar">
            <input
              type="text"
              placeholder="Buscar producto por nombre..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
              }}
              className="form-input"
            />
          </div>
        </div>

        {/* Sección de Productos */}
        <div className="sales-products-carousel-wrapper">
          <button onClick={scrollLeft} className="slider-arrow left">
            <ChevronLeft size={24} />
          </button>
          <div className="sales-products-slider-container">
            <div ref={sliderRef} className="product-list-grid sales-products-grid">
              {filteredProducts.map(product => {
                const cartItem = cart.find(item => item.productId === product.id);
                const currentQuantity = cartItem ? cartItem.quantity : 0;
                return (
                  <div key={product.id} className="product-card">
                    
                    {/* Imagen del producto */}
                    <img
                      src={
                        product.imagen.startsWith('http')
                          ? product.imagen
                          : `/imagenes/productos/${product.imagen}`
                      }
                      alt={product.nombre}
                      className="product-image"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/imagenes/productos/sinImagen.jpg';
                      }}
                    />  
                    <h3>{product.nombre}</h3>
                    <div className="contenedor-categoria">
                      <span className="product-price">
                        ${typeof product.precio === 'number' && !isNaN(product.precio)
                          ? product.precio.toFixed(2)
                          : '0.00'
                        }
                      </span>
                      <span className="category-button">
                        {product.categoria}
                      </span>
                    </div>
                    <div className="product-stock-status">
                      <span className="stock-label">Stock: {product.stock}</span>
                      <span className={`status-badge ${
                        product.stock > 20 ? 'high' :
                        product.stock > 10 ? 'medium' :
                        'low'
                      }`}>
                        {product.stock > 20 ? 'Bien' : product.stock > 10 ? 'Bajo' : 'Crítico'}
                      </span>
                    </div>

                    {/*Mostrar control de cantidad o botón Agregar */}
                    {currentQuantity > 0 ? (
                      <div className="product-card-quantity-controls">
                        <button
                          onClick={() => updateCartQuantity(product.id, currentQuantity - 1)}
                          disabled={currentQuantity === 0}
                          className="quantity-button minus"
                        >
                          -
                        </button>
                        {/*input editable*/}
                        <input
                            type="number"
                            value={currentQuantity === 0 ? '' : currentQuantity}
                            onChange={(e) => {
                                const inputValue = e.target.value;
                                if (inputValue === '') return; // Allow empty input for deletion

                                const newValue = parseInt(inputValue, 10);
                                if (!isNaN(newValue) && newValue >= 0) {
                                    updateCartQuantity(product.id, newValue);
                                }
                            }}
                            onBlur={(e) => {
                                const inputValue = e.target.value;
                                if (inputValue === '' || isNaN(parseInt(inputValue, 10))) {
                                    updateCartQuantity(product.id, 0);
                                }
                            }}
                            min="0"
                            max={product.stock}
                            className="product-quantity-input"
                        />
                        <button
                          onClick={() => updateCartQuantity(product.id, currentQuantity + 1)}
                          disabled={currentQuantity >= product.stock}
                          className="quantity-button plus"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleAddToCart(product.id)}
                        disabled={product.stock === 0}
                        className="agrega-al-carrito"
                      >
                        <ShoppingCart size={16} /> Agregar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <button onClick={scrollRight} className="slider-arrow right">
            <ChevronRight size={24} />
          </button> 
        </div>
    
          
        {/* Carrito de Compras */}
        <div className="sales-cart-section">
          <h2>Carrito de Venta</h2>
          {cart.length === 0 ? (
            <p className="empty-cart-message">El carrito está vacío. Agrega productos.</p>
          ) : (
            <>
              <ul className="cart-items-list">
                {cart.map(item => {
                  const product = products.find(p => p.id === item.productId);
                  if (!product) return null;

                  const lineTotal = product.precio * item.quantity;
                  const lineProfit = (product.precio - (product.costo || 0)) * item.quantity;

                  return (
                    <li key={item.productId} className="cart-item">
                      <div className="item-details">
                        <span>{product.nombre}</span>
                        <span className="item-price">${product.precio.toFixed(2)}</span>
                      </div>
                      <div className="item-quantity-controls">
                        <button onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}>-</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}>+</button>
                      </div>
                      <div className="item-summary">
                        <span>Total: ${lineTotal.toFixed(2)}</span>
                        <span className="item-profit">Ganancia Est.: ${lineProfit.toFixed(2)}</span>
                        <button onClick={() => removeFromCart(item.productId)} className="remove-item-button">
                          <XCircle size={16} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="cart-summary">
                <p>Total de la Transacción: <span className="cart-total-value">${calculateCartTotal().toFixed(2)}</span></p>
                <p>Ganancia Estimada: <span className="cart-total-ganancia">${calculateCartProfit().toFixed(2)}</span></p>
                <div className="transaction-buttons"> 
                <button onClick={handleLoan} className="loan-button"> 
                    <HandCoins size={20} /> Guardar como Préstamo
                  </button>
                  <button onClick={handleCheckout} className="checkout-button">
                    <DollarSign size={20} /> Realizar Venta
                  </button>
                 
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sección de Ganancias y Estadísticas Rápidas */}
        <div className="sales-summary-section">
          <h2>Resumen de Ganancias (Estimado)</h2>
          <div className="sales-summary-stats">
            <div className="sales-summary-card">
              <h3>Ventas Hoy</h3>
              <p className="stat-value">${currentSalesStats.dia.toFixed(2)}</p>
            </div>
            <div className="sales-summary-card">
              <h3>Ventas Semana</h3>
              <p className="stat-value">${currentSalesStats.semana.toFixed(2)}</p>
            </div>
            <div className="sales-summary-card">
              <h3>Ventas Mes</h3>
              <p className="stat-value">${currentSalesStats.mes.toFixed(2)}</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/ventas')}
            className="view-full-report-button"
          >
            <RefreshCw size={16} /> Ver Reporte Completo de Ventas
          </button>
        </div>

        {/* Modal de Confirmación */}
        {showConfirmation && (
          <div className="confirmation-modal-overlay">
            <div className="confirmation-modal-content">
              {isLoanTransaction ? (
                <>
                  <h3>Confirmar Préstamo</h3>
                  <p>Estás a punto de registrar un préstamo por ${calculateCartTotal().toFixed(2)}.</p>
                  <label htmlFor="loan-description-input">Descripción del Préstamo:</label>
                  <input
                    id="loan-description-input"
                    type="text"
                    value={loanDescription}
                    onChange={(e) => setLoanDescription(e.target.value)}
                    placeholder="Ej: Préstamo a Juan Pérez por paletas"
                    className="form-input"
                  />
                  <div className="modal-actions">
                    <button onClick={confirmTransaction} className="confirm-button">Confirmar Préstamo</button>
                    <button onClick={() => setShowConfirmation(false)} className="cancel-button">Cancelar</button>
                  </div>
                </>
              ) : (
                <>
                  <h3>Confirmar Venta</h3>
                  <p>¿Estás seguro de que deseas procesar esta venta por ${calculateCartTotal().toFixed(2)}?</p>
                  <div className="modal-actions">
                    <button onClick={confirmTransaction} className="confirm-button">Confirmar Venta</button>
                    <button onClick={() => setShowConfirmation(false)} className="cancel-button">Cancelar</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SalesTransactionPage;