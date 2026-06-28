import React, { useState, useMemo } from 'react';
import { TrendingUp, Calendar, DollarSign, ChevronLeft, ChevronRight, CheckCircle, Clock } from 'lucide-react'; // Importa Clock para préstamos pendientes
import type { Sale, SalesStats, Product, Loan } from '../interfaces/interfaces'; // Asegúrate de importar Product y Loan
import '../estilos/EstilosVentas.css';
import type { JSX } from 'react/jsx-runtime';
import SalesLoanList from './Prestamos';
import { useNavigate } from 'react-router-dom';

interface SalesPageProps {
  sales: Sale[];
  statsData: SalesStats;
  products: Product[]; // products are received as props
  loans: Loan[]; // <-- NUEVA PROP: Lista de préstamos
  addLoan: (newLoan: Omit<Loan, 'id' | 'fechaPrestamo' | 'estado' | 'fechaPago'>) => void; // <-- NUEVA PROP: Función para añadir un préstamo (aunque no se usa directamente en SalesPage para añadir, es buena práctica mantenerla si se necesita en el futuro)
  markLoanAsPaid: (loanId: number) => void; // <-- NUEVA PROP: Función para marcar un préstamo como pagado
}

// Constant for sales per page
const SALES_PER_PAGE = 15;

// Helper function to get the start of the week (Monday) based on an offset
const getStartOfWeek = (date: Date, weekOffset: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + (weekOffset * 7)); // Adjust date by week offset
  const day = d.getDay(); // Sunday - 0, Monday - 1, ..., Saturday - 6
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Sunday (0) to be the end of the previous week
  d.setDate(diff);
  d.setHours(0, 0, 0, 0); // Set to the beginning of the day
  return d;
};

// Helper function to get the end of the week (Sunday) based on an offset
const getEndOfWeek = (date: Date, weekOffset: number): Date => {
  const startOfWeek = getStartOfWeek(date, weekOffset);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999); // Set to the end of the day
  return endOfWeek;
};

// Helper function to get the start of the month based on an offset
const getStartOfMonth = (date: Date, monthOffset: number): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + monthOffset); // Adjust month by offset
  d.setDate(1); // Set to the first day of the month
  d.setHours(0, 0, 0, 0);
  return d;
};

// Helper function to get the end of the month based on an offset
const getEndOfMonth = (date: Date, monthOffset: number): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + monthOffset + 1); // Go to the next month relative to offset
  d.setDate(0); // Set to the 0th day, which means the last day of the current month
  d.setHours(23, 59, 59, 999);
  return d;
};

const SalesPage: React.FC<SalesPageProps> = ({ sales, statsData, products, loans, addLoan, markLoanAsPaid }) => { 
  //Navegación
  const navigate = useNavigate(); 
  // State for controlling detailed list visibility
  const [showDailySales, setShowDailySales] = useState(false);
  const [showWeeklySales, setShowWeeklySales] = useState(false);
  const [showMonthlySales, setShowMonthlySales] = useState(false);

  // State for pagination for each list
  const [currentPageOverall, setCurrentPageOverall] = useState(1);
  const [currentPageDaily, setCurrentPageDaily] = useState(1);
  const [currentPageWeekly, setCurrentPageWeekly] = useState(1);
  const [currentPageMonthly, setCurrentPageMonthly] = useState(1);

  // State for week/month navigation
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0); // 0 for current week, -1 for last week
  const [currentMonthOffset, setCurrentMonthOffset] = useState(0); // 0 for current month, -1 for last month

  const today = new Date();
  today.setHours(0, 0, 0, 0); // Normalize today's date for comparison

  // Filter sales for "Daily"
  const dailySales = useMemo(() => sales.filter(s => {
    const saleDate = new Date(s.fechaVenta);
    saleDate.setHours(0, 0, 0, 0);
    return saleDate.getTime() === today.getTime();
  }), [sales, today]);

  // Calculate weekly sales based on currentWeekOffset
  const [startOfWeek, endOfWeek] = useMemo(() => {
    const now = new Date();
    return [getStartOfWeek(now, currentWeekOffset), getEndOfWeek(now, currentWeekOffset)];
  }, [currentWeekOffset]);
   
  // Calculate weekly sales based on currentWeekOffset
  const weeklySales = useMemo(() => sales.filter(s => {
    const saleDate = new Date(s.fechaVenta);
    return saleDate >= startOfWeek && saleDate <= endOfWeek;
  }), [sales, startOfWeek, endOfWeek]);
  const totalWeeklySales = weeklySales.reduce((sum, sale) => sum + sale.montoTotal, 0);

  // Calculate monthly sales based on currentMonthOffset
  const [startOfMonth, endOfMonth] = useMemo(() => {
    const now = new Date();
    return [getStartOfMonth(now, currentMonthOffset), getEndOfMonth(now, currentMonthOffset)];
  }, [currentMonthOffset]);

  // Calculate monthly sales based on currentMonthOffset
  const monthlySales = useMemo(() => sales.filter(s => {
    const saleDate = new Date(s.fechaVenta);
    return saleDate >= startOfMonth && saleDate <= endOfMonth;
  }), [sales, startOfMonth, endOfMonth]);
  const totalMonthlySales = monthlySales.reduce((sum, sale) => sum + sale.montoTotal, 0);

  // State for loans
  const [showLoans, setShowLoans] = useState(false);
  const [showPendingLoans, setShowPendingLoans] = useState(false);
  const [currentPageLoans, setCurrentPageLoans] = useState(1);
  const [currentPagePendingLoans, setCurrentPagePendingLoans] = useState(1);

  // --- NUEVOS FILTROS Y CÁLCULOS PARA PRÉSTAMOS ---
  const pendingLoans = useMemo(() => loans.filter(loan => loan.estado === 'pendiente'), [loans]);
  const paidLoans = useMemo(() => loans.filter(loan => loan.estado === 'pagado'), [loans]);

  const totalPendingLoans = useMemo(() => pendingLoans.reduce((sum, loan) => sum + loan.monto, 0), [pendingLoans]);
  const totalPaidLoansToday = useMemo(() => {
    const todayStr = today.toISOString().slice(0, 10); // "YYYY-MM-DD"
    return paidLoans.filter(loan => loan.fechaPago?.startsWith(todayStr))
                    .reduce((sum, loan) => sum + loan.monto, 0);
  }, [paidLoans, today]);

  

  // --- Logic for managing visibility and resetting pagination ---

  // --- MANEJADORES DE EVENTOS PARA VENTAS ---
  const handleShowDaily = () => {
    setShowDailySales(!showDailySales);
    setShowWeeklySales(false);
    setShowMonthlySales(false);
    setShowLoans(false); // Ocultar préstamos
    setShowPendingLoans(false); // Ocultar préstamos pendientes
    setCurrentPageDaily(1); // Reset page when showing/hiding
  };

  const handleShowWeekly = () => {
    setShowWeeklySales(!showWeeklySales);
    setShowDailySales(false);
    setShowMonthlySales(false);
    setShowLoans(false); // Ocultar préstamos
    setShowPendingLoans(false); // Ocultar préstamos pendientes
    setCurrentPageWeekly(1); // Reset page when showing/hiding
    setCurrentWeekOffset(0); // Reset week to current when opening
  };

  const handleShowMonthly = () => {
    setShowMonthlySales(!showMonthlySales);
    setShowDailySales(false);
    setShowWeeklySales(false);
    setShowLoans(false); // Ocultar préstamos
    setShowPendingLoans(false); // Ocultar préstamos pendientes
    setCurrentPageMonthly(1);
    setCurrentMonthOffset(0);
  };

  // --- MANEJADORES DE EVENTOS PARA PRÉSTAMOS ---
  const handleShowLoans = () => {
    setShowLoans(!showLoans);
    setShowDailySales(false);
    setShowWeeklySales(false);
    setShowMonthlySales(false);
    setShowPendingLoans(false); // Asegúrate de cerrar otras listas
    setCurrentPageLoans(1);
  };

  const handleShowPendingLoans = () => {
    setShowPendingLoans(!showPendingLoans);
    setShowDailySales(false);
    setShowWeeklySales(false);
    setShowMonthlySales(false);
    setShowLoans(false); // Asegúrate de cerrar otras listas
    setCurrentPagePendingLoans(1);
  };
  // --- End New Logic ---

  // Helper to format week range for display
  const formatWeekRange = (start: Date, end: Date) => {
    const startStr = start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const endStr = end.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
    return `${startStr} - ${endStr}`;
  };

  // Helper to format month for display
  const formatMonth = (date: Date) => {
    return date.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  };

  // Pagination component helper
  const renderPaginationControls = (totalItems: number, currentPage: number, setCurrentPage: (page: number) => void) => {
    const totalPages = Math.ceil(totalItems / SALES_PER_PAGE);

    if (totalPages <= 1) return null; // Don't show pagination if only one page

    return (
      <div className="pagination-controls">
        <button
          onClick={() => setCurrentPage(currentPage - 1)}
          disabled={currentPage === 1}
          className="pagination-button"
        >
          Anterior
        </button>
        {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentPage(i + 1)}
                className={currentPage=== i + 1 ? 'active-page' : ''}
              >
                {i + 1}
              </button>
            ))}
        <button
          onClick={() => setCurrentPage(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="pagination-button"
        >
          Siguiente
        </button>
      </div>
    );
  };

// Función para renderizar la lista (utilizada para ventas y préstamos)
const renderList = (
  title: string,
  list: Sale[] | Loan[], // Acepta tanto ventas como préstamos
  currentPage: number,
  setCurrentPage: (page: number) => void,
  navigationControls?: JSX.Element,
  isLoanList: boolean = false // Nuevo prop para diferenciar listas de préstamos
) => {
  const startIndex = (currentPage - 1) * SALES_PER_PAGE;
  const endIndex = startIndex + SALES_PER_PAGE;
  // Asegúrate de que la lista se invierte una vez y luego se pagina para consistencia
  const paginatedItems = useMemo(() => list.slice().reverse().slice(startIndex, endIndex), [list, startIndex, endIndex]);
  return (
    <div className="sales-recent-list-container">
      <div className="sales-list-header-with-nav">
        <h2>{title}</h2>
        {navigationControls}
      </div>
      {list.length === 0 ? ( // Usamos list.length para el mensaje inicial
        <p className="sales-no-data-message">No hay {isLoanList ? 'préstamos' : 'ventas'} registradas para este período.</p>
      ) : (
        <>
          <div className="sales-table-wrapper">
            <table className="sales-table">
              <thead>
                <tr className="sales-table-header-row">
                  <th>ID</th>
                  <th>{isLoanList ? 'Monto Préstamo' : 'Monto Total'}</th>
                  {isLoanList && <th>Descripción</th>}
                  {isLoanList && <th>Estado</th>}
                  {!isLoanList && <th>Ganancia Estimada</th>}
                  <th>Fecha {isLoanList ? 'Préstamo' : 'y Hora'}</th>
                  {isLoanList && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map(item => {
                  if (isLoanList) {
                    const loan = item as Loan;
                    return (
                      <tr key={loan.id} className="sales-table-row">
                        <td>{loan.id}</td>
                        <td className="sales-table-cell sales-table-cell-total">${loan.monto.toFixed(2)}</td>
                        <td>{loan.descripcion}</td>
                        <td>
                          <span className={`loan-status ${loan.estado === 'pendiente' ? 'pending' : 'paid'}`}>
                            {loan.estado === 'pendiente' ? 'Pendiente' : 'Pagado'}
                          </span>
                        </td>
                        <td className="sales-table-cell sales-table-cell-date">{new Date(loan.fechaPrestamo).toLocaleString()}</td>
                        <td>
                          {loan.estado === 'pendiente' && (
                            <button
                              onClick={() => markLoanAsPaid(loan.id)}
                              className="confirm-payment-button"
                            >
                              <CheckCircle size={16} /> Pagar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  } else {
                    const sale = item as Sale;
                    const saleItems = sale.items || [];
                    const saleEstimatedProfit = saleItems.reduce((itemSum, saleItem) => {
                      const product = products.find(p => p.id === saleItem.idProducto);
                      const itemProfit = (saleItem.precioEnVenta - (product ? product.costo || 0 : 0)) * saleItem.cantidad;
                      return itemSum + itemProfit;
                    }, 0);
                    return (
                      <tr key={sale.id} className="sales-table-row">
                        <td>{sale.id}</td>
                        <td className="sales-table-cell sales-table-cell-total">
                          ${typeof sale.montoTotal === 'number' && !isNaN(sale.montoTotal)
                            ? sale.montoTotal.toFixed(2)
                            : '0.00'
                          }
                        </td>
                        <td className="sales-table-cell sales-table-cell-earnings">
                          ${saleEstimatedProfit.toFixed(2)}
                        </td>
                        <td className="sales-table-cell sales-table-cell-date">
                          {new Date(sale.fechaVenta).toLocaleString()}
                        </td>
                      </tr>
                    );
                  }
                })}
              </tbody>
            </table>
          </div>
          {renderPaginationControls(list.length, currentPage, setCurrentPage)}
        </>
      )}
    </div>
  );
};


  // Prepare the overall sales list for pagination
  // Ordenar las ventas por fecha de venta (descendente)
  const overallSales = useMemo(() => 
    sales.slice().sort((a, b) => new Date(b.fechaVenta).getTime() - new Date(a.fechaVenta).getTime()),
  [sales]);
  const startIndexOverall = (currentPageOverall - 1) * SALES_PER_PAGE;
  const endIndexOverall = startIndexOverall + SALES_PER_PAGE;
  const paginatedOverallSales = overallSales.slice(startIndexOverall, endIndexOverall);

  return (
    <div className="products-page-container">
      <div className="products-page-content">
        {/* Header */}
        <div className="products-header">
            <h1>Gestión de Ventas y Préstamos</h1>
            <img src="techito.png" alt="Logo"/>  
        </div>
        <button
            onClick={() => navigate('/inicio')}
            className="products-back-button"
          >
            ←
          </button>

        {/* Estadísticas Detalladas */}
        <div className="sales-stats-grid">
          {/* Tarjetas de Ventas (se mantienen) */}
          <div className="sales-stat-card sales-stat-card-diario" onClick={handleShowDaily}>
            <div className="sales-stat-header">
              <h3>Ventas Diarias</h3>
              <Calendar size={24} />
            </div>
            <p className="sales-stat-value">${statsData.dia.toFixed(2)}</p>
            <p className="sales-stat-description">
              {dailySales.length} transacciones
            </p>
          </div>
          <div className="sales-stat-card sales-stat-card-semanal" onClick={handleShowWeekly}>
            <div className="sales-stat-header">
              <h3>Esta Semana</h3>
              <TrendingUp size={24} />
            </div>
            <p className="sales-stat-value">${totalWeeklySales.toFixed(2)}</p>
            <p className="sales-stat-description">Semana actual (Lunes-Domingo)</p>
          </div>
          <div className="sales-stat-card sales-stat-card-mensual" onClick={handleShowMonthly}>
            <div className="sales-stat-header">
              <h3>Este Mes</h3>
              <DollarSign size={24} />
            </div>
            <p className="sales-stat-value">${totalMonthlySales.toFixed(2)}</p>
            <p className="sales-stat-description">Ventas del mes actual</p>
          </div>

          {/* --- NUEVAS TARJETAS PARA PRÉSTAMOS --- */}
          {/* CORRECCIÓN: Usar handleShowLoans y totalPaidLoansToday */}
          <div className="sales-stat-card sales-stat-card-prestamos" onClick={handleShowLoans}>
            <div className="sales-stat-header">
              <h3>Préstamos Pagados Hoy</h3>
              <DollarSign size={24} />
            </div>
            <p className="sales-stat-value">${totalPaidLoansToday.toFixed(2)}</p>
            <p className="sales-stat-description">{paidLoans.filter(loan => loan.fechaPago?.startsWith(today.toISOString().slice(0, 10))).length} pagos hoy</p>
          </div>

          {/* CORRECCIÓN: Usar handleShowPendingLoans y totalPendingLoans */}
          <div className="sales-stat-card sales-stat-card-prestamos-pendientes" onClick={handleShowPendingLoans}>
            <div className="sales-stat-header">
              <h3>Préstamos Pendientes</h3>
              <Clock size={24} />
            </div>
            <p className="sales-stat-value">${totalPendingLoans.toFixed(2)}</p>
            <p className="sales-stat-description">{pendingLoans.length} préstamos pendientes</p>
          </div>

          {/* Esta tarjeta parece duplicar la funcionalidad o ser un placeholder. 
              Si quieres que muestre las últimas transacciones generales (ventas + préstamos), 
              necesitarías una lógica combinada. Por ahora, si solo quieres mostrar las últimas ventas, 
              la lista principal ya lo hace. Considera si la necesitas.
              Por la forma en que está definida y su onClick, se comporta como "Ventas Semanales".
              La eliminaré si no es necesaria para evitar confusión o la ajustaría.
              Para este ejemplo, la eliminaré para no introducir complejidad innecesaria.
          */}
          {/*
          <div className="sales-stat-card sales-stat-card-ultimas-transacciones" onClick={handleShowWeekly}>
            <div className="sales-stat-header">
              <h3>Ultimas Transacciones</h3>
              <TrendingUp size={24} />
            </div>
            <p className="sales-stat-value">${totalWeeklySales.toFixed(2)}</p>
            <p className="sales-stat-description">Semana actual (Lunes-Domingo)</p>
          </div>
          */}
        </div>

       {/* Conditional Rendering for detailed lists */}
{showDailySales && (
  <SalesLoanList
    title="Ventas Diarias Detalladas"
    list={dailySales}
    currentPage={currentPageDaily}
    setCurrentPage={setCurrentPageDaily}
    products={products} // Passed from SalesPage props
    markLoanAsPaid={markLoanAsPaid} // Passed from SalesPage props
    SALES_PER_PAGE={SALES_PER_PAGE} // Passed as a prop
    renderPaginationControls={renderPaginationControls} // Passed as a prop
    isLoanList={false} // Explicitly false for sales
  />
)}
{showWeeklySales && (
  <SalesLoanList
    title="Ventas Semanales Detalladas"
    list={weeklySales}
    currentPage={currentPageWeekly}
    setCurrentPage={setCurrentPageWeekly}
    navigationControls={
      <div className="sales-navigation-controls">
        <button onClick={() => { setCurrentWeekOffset(prev => prev - 1); setCurrentPageWeekly(1); }} className="nav-button">
          <ChevronLeft size={20} />
        </button>
        <span className="nav-display">{formatWeekRange(startOfWeek, endOfWeek)}</span>
        <button
          onClick={() => { setCurrentWeekOffset(prev => prev + 1); setCurrentPageWeekly(1); }}
          disabled={currentWeekOffset >= 0}
          className="nav-button"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    }
    products={products}
    markLoanAsPaid={markLoanAsPaid}
    SALES_PER_PAGE={SALES_PER_PAGE}
    renderPaginationControls={renderPaginationControls}
    isLoanList={false} // Explicitly false for sales
  />
)}
{showMonthlySales && (
  <SalesLoanList
    title="Ventas Mensuales Detalladas"
    list={monthlySales}
    currentPage={currentPageMonthly}
    setCurrentPage={setCurrentPageMonthly}
    navigationControls={
      <div className="sales-navigation-controls">
        <button onClick={() => { setCurrentMonthOffset(prev => prev - 1); setCurrentPageMonthly(1); }} className="nav-button">
          <ChevronLeft size={20} />
        </button>
        <span className="nav-display">{formatMonth(startOfMonth)}</span>
        <button
          onClick={() => { setCurrentMonthOffset(prev => prev + 1); setCurrentPageMonthly(1); }}
          disabled={currentMonthOffset >= 0}
          className="nav-button"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    }
    products={products}
    markLoanAsPaid={markLoanAsPaid}
    SALES_PER_PAGE={SALES_PER_PAGE}
    renderPaginationControls={renderPaginationControls}
    isLoanList={false} // Explicitly false for sales
  />
)}

{/* --- NUEVAS LISTAS DETALLADAS PARA PRÉSTAMOS --- */}
{showLoans && (
  <SalesLoanList
    title="Préstamos Pagados"
    list={paidLoans}
    currentPage={currentPageLoans}
    setCurrentPage={setCurrentPageLoans}
    products={products} // Still needed for type consistency, even if not used for loans profit
    markLoanAsPaid={markLoanAsPaid}
    SALES_PER_PAGE={SALES_PER_PAGE}
    renderPaginationControls={renderPaginationControls}
    isLoanList={true} // Explicitly true for loans
  />
)}
{showPendingLoans && (
  <SalesLoanList
    title="Préstamos Pendientes"
    list={pendingLoans}
    currentPage={currentPagePendingLoans}
    setCurrentPage={setCurrentPagePendingLoans}
    products={products} // Still needed for type consistency
    markLoanAsPaid={markLoanAsPaid}
    SALES_PER_PAGE={SALES_PER_PAGE}
    renderPaginationControls={renderPaginationControls}
    isLoanList={true} // Explicitly true for loans
  />
)}
      </div>
    </div>
  );
};

export default SalesPage;