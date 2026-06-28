import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import type { Product, Sale, NewProduct, SalesStats, Loan, NewLoan } from '../interfaces/interfaces';
import HomePage from './Home';
import PaginaPuntoVenta from './PaginaPuntoVenta';
import PaginaProductos from './PaginaProductos';
import PaginaVenta from './PaginaVenta';

const API_BASE_URL = 'http://localhost:5000/api';

interface CartItem {
  idProducto: number;
  cantidad: number;
  precioEnVenta: number;
}

const PeleteriaApp: React.FC = () => {

  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [newProduct, setNewProduct] = useState<NewProduct>({
    nombre: '', precio: 0, categoria: 'paletas', imagen: '', stock: 0
  });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [loans, setLoans] = useState<Loan[]>([]);

  // -------------------- Funciones para interactuar con la API (Base de Datos) ------------------------------------

  // Cargar productos al iniciar la aplicación
  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/productos`);
      if (!response.ok) {
        throw new Error('Error al cargar productos');
      }
      const data: Product[] = await response.json();
      const parsedProducts = data.map(p => ({
        ...p,
        precio: parseFloat(p.precio as any)
      }));
      setProducts(parsedProducts);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  }, []);

  // Función para cargar ventas
  const fetchSales = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/ventas`);
      if (!response.ok) throw new Error('Error al cargar ventas');
      const data: Sale[] = await response.json();
      const parsedSales = data.map(sale => {
        const parsedMontoTotal = parseFloat(sale.montoTotal as any);
        return {
          ...sale,
          montoTotal: isNaN(parsedMontoTotal) ? 0 : parsedMontoTotal,
          items: sale.items || []
        };
      });
      setSales(parsedSales);
    } catch (error) {
      console.error("Error fetching sales:", error);
    }
  }, []);

  // Función: Cargar préstamos
  const fetchLoans = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/prestamos`);
      if (!response.ok) throw new Error('Error al cargar préstamos');
      const data: Loan[] = await response.json();
      const parsedLoans = data.map(loan => ({
        ...loan,
        monto: parseFloat(loan.monto as any)
      }));
      setLoans(parsedLoans);
    } catch (error) {
      console.error("Error fetching loans:", error);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchSales();
    fetchLoans();
  }, [fetchProducts, fetchSales, fetchLoans]);

  const calculateSalesStats = useCallback((): SalesStats => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const firstDayOfCurrentWeek = new Date(now);
    firstDayOfCurrentWeek.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1));
    firstDayOfCurrentWeek.setHours(0, 0, 0, 0);

    const firstDayOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    firstDayOfCurrentMonth.setHours(0, 0, 0, 0);

    let dailySales = 0;
    let weeklySales = 0;
    let monthlySales = 0;

    sales.forEach(sale => {
      const saleDate = new Date(sale.fechaVenta);
      const amount = typeof sale.montoTotal === 'number' && !isNaN(sale.montoTotal) ? sale.montoTotal : 0;

      if (saleDate >= todayStart) {
        dailySales += amount;
      }
      if (saleDate >= firstDayOfCurrentWeek) {
        weeklySales += amount;
      }
      if (saleDate >= firstDayOfCurrentMonth) {
        monthlySales += amount;
      }
    });

    return {
      dia: dailySales,
      semana: weeklySales,
      mes: monthlySales,
    };
  }, [sales]);

  // Función para agregar venta
  const addSale = async (cartItems: CartItem[]): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/ventas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ carrito: cartItems }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido del servidor.' }));
        throw new Error(errorData.message || 'Error al registrar la venta');
      }

      fetchSales();
      fetchProducts(); // Para actualizar los stocks
      return true;

    } catch (error) {
      console.error('Error adding sale:', error);
      return false;
    }
  };

  // Keep this updateProduct (the one handling FormData for image upload)
  const updateProduct = async (productToUpdate: Product, imageFile?: File | null) => {
    const formData = new FormData();

    formData.append('nombre', productToUpdate.nombre);
    formData.append('precio', productToUpdate.precio.toString());
    formData.append('costo', productToUpdate.costo.toString());
    formData.append('categoria', productToUpdate.categoria);
    formData.append('stock', productToUpdate.stock.toString());

    if (imageFile) {
      formData.append('imageFile', imageFile);
    } else if (productToUpdate.imagen) {
      formData.append('imagen', productToUpdate.imagen);
    } else {
      formData.append('imagen', '');
    }

    try {
      const response = await fetch(`http://localhost:5000/api/productos/${productToUpdate.id}`, {
        method: 'PUT',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Error al actualizar el producto: ${errorData.message || response.statusText}`);
      }

      const updatedProductFromServer: Product = await response.json();
      console.log('Producto actualizado exitosamente:', updatedProductFromServer);

      setProducts(prevProducts =>
        prevProducts.map(p => (p.id === updatedProductFromServer.id ? updatedProductFromServer : p))
      );
      setEditingProduct(null);

    } catch (error) {
      console.error('Hubo un error al actualizar el producto:', error);
      alert(`No se pudo actualizar el producto: ${(error as Error).message}`);
    }
  };


  const addProduct = useCallback(async (imageFile?: File | null): Promise<void> => {
    if (!newProduct.nombre || !newProduct.precio || !newProduct.stock) {
      console.error('Todos los campos son obligatorios');
      return;
    }

    const formData = new FormData();
    formData.append('nombre', newProduct.nombre);
    formData.append('precio', newProduct.precio.toString());
    formData.append('costo', (newProduct.costo || 0).toString());
    formData.append('categoria', newProduct.categoria);
    formData.append('stock', newProduct.stock.toString());

    if (imageFile) {
      formData.append('imageFile', imageFile);
    } else if (newProduct.imagen) {
      formData.append('imagen', newProduct.imagen);
    }

    try {
      const response = await fetch(`${API_BASE_URL}/productos`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('Error al añadir producto');
      const addedProduct: Product = await response.json();
      setProducts(prev => [...prev, addedProduct]);
      setNewProduct({ nombre: '', precio: 0, categoria: 'paletas', imagen: '', stock: 0 });
      setShowAddForm(false);
    } catch (error) {
      console.error("Error adding product:", error);
    }
  }, [newProduct]);

  const deleteProduct = useCallback(async (id: number): Promise<void> => {
    try {
      const response = await fetch(`${API_BASE_URL}/productos/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Error al eliminar producto');
      setProducts(prev => prev.filter(p => p.id !== id));
    } catch (error) {
      console.error("Error deleting product:", error);
    }
  }, []);

  // Funciones para la gestión de préstamos
  const handleAddLoan = useCallback(
    async (newLoanData: Omit<Loan, "id" | "fechaPrestamo" | "estado" | "fechaPago" | "idVentaAsociada" | "idProducto">): Promise<void> => {
      const loanToSend: NewLoan = {
        ...newLoanData,
        estado: 'pendiente',
        fechaCreacion: new Date().toISOString(),
        fechaPago: undefined,
      };

      try {
        const response = await fetch(`${API_BASE_URL}/prestamos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(loanToSend),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Error desconocido del servidor.' }));
          throw new Error(errorData.message || 'Error al registrar el préstamo');
        }

        fetchLoans();
        fetchProducts();
      } catch (error) {
        console.error('Error al registrar préstamo:', error);
        alert('Hubo un error al registrar el préstamo: ' + (error instanceof Error ? error.message : String(error)));
      }
    },
    [fetchLoans]
  );

  const handleMarkLoanAsPaid = useCallback(async (loanId: number): Promise<void> => {
    try {
      const response = await fetch(`${API_BASE_URL}/prestamos/${loanId}/pagar`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido del servidor.' }));
        throw new Error(errorData.message || 'Error al marcar el préstamo como pagado');
      }

      const loanToMarkPaid = loans.find(loan => loan.id === loanId);
      if (loanToMarkPaid) {
          try {
              const saleResponse = await fetch(`${API_BASE_URL}/ventas`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                      montoTotal: loanToMarkPaid.monto,
                      fechaVenta: new Date().toISOString(),
                      items: [],
                      descripcion: `Pago de préstamo ID ${loanToMarkPaid.id}: ${loanToMarkPaid.descripcion}`
                  }),
              });
              if (!saleResponse.ok) {
                  console.warn('Advertencia: No se pudo registrar el pago del préstamo como venta.');
              } else {
                  fetchSales();
              }
          } catch (saleError) {
              console.warn('Error al intentar registrar el pago del préstamo como venta:', saleError);
          }
      }

      fetchLoans();
    } catch (error) {
      console.error('Error marking loan as paid:', error);
      alert('Hubo un error al marcar el préstamo como pagado: ' + (error instanceof Error ? error.message : String(error)));
    }
  }, [fetchLoans, fetchSales, loans]);

  const statsData = calculateSalesStats();

  return (
    // Router
        <Router>
          <Routes>
            <Route path="/" element={<Navigate to="/inicio" replace />} />
            <Route
              path="/inicio"
              element={
                <HomePage
                  statsData={statsData}
                  products={products}
                />
              }
            />
            <Route
              path="/productos"
              element={
                <PaginaProductos
                  products={products}
                  newProduct={newProduct}
                  showAddForm={showAddForm}
                  editingProduct={editingProduct}
                  setShowAddForm={setShowAddForm}
                  setNewProduct={setNewProduct}
                  setEditingProduct={setEditingProduct}
                  addProduct={addProduct}
                  updateProduct={updateProduct}
                  deleteProduct={deleteProduct}
                />
              }
            />
            <Route
              path="/ventas"
              element={
                <PaginaVenta
                  products={products}
                  sales={sales}
                  statsData={statsData}
                  loans={loans}
                  addLoan={handleAddLoan}
                  markLoanAsPaid={handleMarkLoanAsPaid}
              
                />
              }
            />
            <Route
              path="/punto-venta"
              element={
                <PaginaPuntoVenta
                  products={products}
                  sales={sales}
                  addSale={addSale}
                  calculateSalesStats={calculateSalesStats}
                  addLoan={handleAddLoan}
                />
              }
            />
            <Route
              path="*"
              element={<div>404 - Página no encontrada</div>}
            />
          </Routes>
    </Router>
  );
};

export default PeleteriaApp;