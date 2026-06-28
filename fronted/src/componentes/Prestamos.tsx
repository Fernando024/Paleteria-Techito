// SalesLoanList.tsx
import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import type { Sale, Loan, Product } from '../interfaces/interfaces'; // Ajusta la ruta si es necesario
import '../estilos/EstilosVentas.css'; // Si usa estilos compartidos
import type { JSX } from 'react/jsx-runtime';

interface SalesLoanListProps {
  title: string;
  list: Sale[] | Loan[];
  currentPage: number;
  setCurrentPage: (page: number) => void;
  navigationControls?: JSX.Element;
  isLoanList?: boolean;
  products: Product[]; // Necesario para el cálculo de ganancias en ventas
  markLoanAsPaid: (loanId: number) => void; // Necesario para marcar préstamos
  SALES_PER_PAGE: number;
  renderPaginationControls: (totalItems: number, currentPage: number, setCurrentPage: (page: number) => void) => JSX.Element | null;
}

const SalesLoanList: React.FC<SalesLoanListProps> = ({
  title,
  list,
  currentPage,
  setCurrentPage,
  navigationControls,
  isLoanList = false,
  products,
  markLoanAsPaid,
  SALES_PER_PAGE,
  renderPaginationControls
}) => {
  const startIndex = (currentPage - 1) * SALES_PER_PAGE;
  const endIndex = startIndex + SALES_PER_PAGE;

  // *** AHORA, useMemo ESTÁ DENTRO DE UN COMPONENTE REAL, SIEMPRE SE EJECUTA SI EL COMPONENTE SE RENDERIZA ***
  const paginatedItems = useMemo(() => {
    if (!list) return [];
    // Slice, reverse, then slice for pagination
    return list.slice().reverse().slice(startIndex, endIndex);
  }, [list, startIndex, endIndex]);

  return (
    <div className="sales-recent-list-container">
      <div className="sales-list-header-with-nav">
        <h2>{title}</h2>
        {navigationControls}
      </div>
      {list.length === 0 ? (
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
                        <td className="sales-table-cell sales-table-cell-date">
                          {loan.fechaPrestamo ? new Date(loan.fechaPrestamo).toLocaleString() : 'N/A'}
                        </td>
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

export default SalesLoanList;